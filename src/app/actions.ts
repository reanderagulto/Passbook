"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { currentMember, requireHousehold } from "@/lib/auth";
import { db } from "@/lib/db";
import { supabase } from "@/lib/supabase/server";
import { readSheet } from "read-excel-file/node";
import { parseCategorySheet } from "@/lib/category-sheet";

export type FormState = { error?: string; ok?: string } | undefined;

const str = (max = 120) => z.string().trim().min(1).max(max);
const money = z.coerce.number().finite().min(-1e11).max(1e11);
const uuid = z.uuid();
const year = z.coerce.number().int().min(2000).max(2100);
const month = z.coerce.number().int().min(1).max(12);
const get = (f: FormData, k: string) => f.get(k) ?? undefined;
const done = () => revalidatePath("/", "layout");

// ---- Sign in ----
const creds = z.object({ email: z.email().trim().toLowerCase(), password: z.string().min(8, "Use at least 8 characters for the password.").max(72) });

export async function signIn(_: FormState, f: FormData): Promise<FormState> {
  const c = creds.safeParse({ email: get(f, "email"), password: get(f, "password") });
  if (!c.success) return { error: c.error.issues[0].message };
  const sb = await supabase();
  const { error } =
    get(f, "mode") === "signup" ? await sb.auth.signUp(c.data) : await sb.auth.signInWithPassword(c.data);
  if (error) return { error: error.message };
  redirect("/");
}

export async function signOut() {
  await (await supabase()).auth.signOut();
  redirect("/login");
}

// ---- Household ----
export async function createHousehold(f: FormData) {
  const { user, member } = await currentMember();
  if (member) redirect("/");
  const name = str(80).parse(get(f, "name"));
  await db.household.create({ data: { name, members: { create: { email: user.email, userId: user.id, role: "OWNER" } } } });
  redirect("/categories");
}

export async function renameHousehold(f: FormData) {
  const { householdId } = await requireHousehold();
  await db.household.update({ where: { id: householdId }, data: { name: str(80).parse(get(f, "name")) } });
  done();
}

async function requireOwner() {
  const ctx = await requireHousehold();
  if (ctx.member.role !== "OWNER") throw new Error("Only the household owner can do this.");
  return ctx;
}

export async function inviteMember(_: FormState, f: FormData): Promise<FormState> {
  const { householdId } = await requireOwner();
  const email = z.email().trim().toLowerCase().safeParse(get(f, "email"));
  if (!email.success) return { error: "Enter a valid email address." };
  const taken = await db.member.findFirst({ where: { email: email.data } });
  if (taken) return { error: taken.householdId === householdId ? "That person is already in this household." : "That email already belongs to another household." };
  await db.member.create({ data: { householdId, email: email.data } });
  done();
  return { ok: `Added ${email.data}. They see this household after they sign up with that email.` };
}

export async function removeMember(f: FormData) {
  const { householdId, member } = await requireOwner();
  const id = uuid.parse(get(f, "id"));
  if (id === member.id) throw new Error("The owner cannot remove themselves.");
  await db.member.deleteMany({ where: { id, householdId } });
  done();
}

// ---- Accounts ----
export async function saveAccount(f: FormData) {
  const { householdId } = await requireHousehold();
  const data = { name: str().parse(get(f, "name")), openingBalance: money.parse(get(f, "openingBalance")) };
  const id = get(f, "id");
  if (id) await db.account.updateMany({ where: { id: uuid.parse(id), householdId }, data });
  else await db.account.create({ data: { ...data, householdId } });
  done();
}

export async function deleteAccount(f: FormData) {
  const { householdId } = await requireHousehold();
  await db.account.deleteMany({ where: { id: uuid.parse(get(f, "id")), householdId } });
  done();
}

// ---- Categories and subcategories (Item in the database) ----
const kindOf = () => z.enum(["INCOME", "EXPENSE"]);
const dueDayOf = (v: FormDataEntryValue | undefined) => (v ? z.coerce.number().int().min(1).max(31).parse(v) : null);
const findCategory = (id: string, householdId: string) => db.category.findFirst({ where: { id: uuid.parse(id), householdId } });

export async function saveCategory(f: FormData) {
  const { householdId } = await requireHousehold();
  const data = { name: str().parse(get(f, "name")), kind: kindOf().parse(get(f, "kind")) };
  const id = get(f, "id");
  if (id) await db.category.updateMany({ where: { id: uuid.parse(id), householdId }, data });
  else await db.category.create({ data: { ...data, householdId, sortOrder: await db.category.count({ where: { householdId, kind: data.kind } }) } });
  done();
}

// Deleting would cascade to logged spending, so refuse while any is logged against it.
export async function deleteCategory(f: FormData) {
  const { householdId } = await requireHousehold();
  const id = uuid.parse(get(f, "id"));
  if (await db.transaction.count({ where: { householdId, item: { categoryId: id } } })) throw new Error("This category has logged entries. Delete them in Spending first.");
  await db.category.deleteMany({ where: { id, householdId } });
  done();
}

export async function saveItem(f: FormData) {
  const { householdId } = await requireHousehold();
  const data = { name: str().parse(get(f, "name")), dueDay: dueDayOf(get(f, "dueDay")) };
  const id = get(f, "id");
  if (id) await db.item.updateMany({ where: { id: uuid.parse(id), category: { householdId } }, data });
  else {
    const cat = await findCategory(String(get(f, "categoryId")), householdId);
    if (!cat) throw new Error("Category not found.");
    await db.item.create({ data: { ...data, categoryId: cat.id, sortOrder: await db.item.count({ where: { categoryId: cat.id } }) } });
  }
  done();
}

export async function deleteItem(f: FormData) {
  const { householdId } = await requireHousehold();
  const id = uuid.parse(get(f, "id"));
  if (await db.transaction.count({ where: { householdId, itemId: id } })) throw new Error("This subcategory has logged entries. Delete them in Spending first.");
  await db.item.deleteMany({ where: { id, category: { householdId } } });
  done();
}

// ---- Budget grid ----
export async function setBudget(itemId: string, y: number, m: number, raw: string) {
  const { householdId } = await requireHousehold();
  const id = uuid.parse(itemId);
  const key = { itemId: id, year: year.parse(y), month: month.parse(m) };
  if (!(await db.item.findFirst({ where: { id, category: { householdId } } }))) throw new Error("Item not found.");
  if (raw.trim() === "") await db.budget.deleteMany({ where: key });
  else {
    const amount = money.parse(raw.replace(/[,₱\s]/g, ""));
    await db.budget.upsert({ where: { itemId_year_month: key }, create: { ...key, amount }, update: { amount } });
  }
  done();
}

// ---- Transactions ----
export async function addTransaction(_: FormState, f: FormData): Promise<FormState> {
  const { householdId, user } = await requireHousehold();
  const t = z
    .object({ itemId: uuid, accountId: uuid.optional(), date: z.iso.date(), amount: money.refine((n) => n !== 0, "Enter an amount."), note: z.string().trim().max(200).optional() })
    .safeParse({ itemId: get(f, "itemId"), accountId: get(f, "accountId") || undefined, date: get(f, "date"), amount: get(f, "amount"), note: get(f, "note") || undefined });
  if (!t.success) return { error: "Pick a subcategory, a date and an amount." };
  const [item, account] = await Promise.all([
    db.item.findFirst({ where: { id: t.data.itemId, category: { householdId } } }),
    t.data.accountId ? db.account.findFirst({ where: { id: t.data.accountId, householdId } }) : true,
  ]);
  if (!item || !account) return { error: "That subcategory or account is not in this household." };
  await db.transaction.create({ data: { ...t.data, date: new Date(t.data.date), householdId, createdById: user.id } });
  done();
  return { ok: "Saved." };
}

export async function deleteTransaction(f: FormData) {
  const { householdId } = await requireHousehold();
  await db.transaction.deleteMany({ where: { id: uuid.parse(get(f, "id")), householdId } });
  done();
}

// ---- Category order (drag and drop) ----
export async function reorderCategories(ids: string[]) {
  const { householdId } = await requireHousehold();
  const list = z.array(uuid).max(500).parse(ids);
  const owned = await db.category.count({ where: { householdId, id: { in: list } } });
  if (owned !== new Set(list).size) throw new Error("Category not found.");
  await db.$transaction(list.map((id, sortOrder) => db.category.update({ where: { id }, data: { sortOrder } })));
  done();
}

// ---- Categories from a spreadsheet ----
// Adds what the sheet has and updates due days; never deletes, so logged spending is safe.
export async function importCategories(_: FormState, f: FormData): Promise<FormState> {
  const { householdId } = await requireHousehold();
  const kind = kindOf().parse(get(f, "kind"));
  const file = f.get("file");
  if (!(file instanceof File) || !file.size) return { error: "Choose a spreadsheet to upload." };
  if (file.size > 1_000_000) return { error: "That file is over 1 MB." };
  let rows;
  try {
    rows = await readSheet(Buffer.from(await file.arrayBuffer()));
  } catch {
    return { error: "That file isn't an .xlsx spreadsheet." };
  }
  const parsed = parseCategorySheet(rows);
  if ("error" in parsed) return parsed;

  const existing = await db.category.findMany({ where: { householdId, kind }, include: { items: true } });
  let order = existing.length;
  let added = 0;
  await db.$transaction(async (tx) => {
    for (const c of parsed.cats) {
      const found = existing.find((e) => e.name.toLowerCase() === c.name.toLowerCase());
      const cat = found ?? (await tx.category.create({ data: { householdId, kind, name: c.name, sortOrder: order++ }, include: { items: true } }));
      if (!found) added++;
      let itemOrder = cat.items.length;
      for (const i of c.items) {
        const item = cat.items.find((x) => x.name.toLowerCase() === i.name.toLowerCase());
        if (item) await tx.item.update({ where: { id: item.id }, data: { dueDay: i.dueDay } });
        else { await tx.item.create({ data: { categoryId: cat.id, name: i.name, dueDay: i.dueDay, sortOrder: itemOrder++ } }); added++; }
      }
    }
  });
  done();
  return { ok: added ? `Added ${added} ${added === 1 ? "category or subcategory" : "categories and subcategories"}.` : "Everything in the spreadsheet was already here; due days are updated." };
}
