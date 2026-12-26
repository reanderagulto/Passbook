import type { NextRequest } from "next/server";
import { requireHousehold } from "@/lib/auth";
import { db } from "@/lib/db";
import { yearFrom } from "@/lib/data";
import { bold, MONEY, xlsxResponse } from "@/lib/xlsx";

// Logged spending and income for ?month=YYYY-MM, or for the whole ?year=YYYY.
export async function GET(req: NextRequest) {
  const { householdId } = await requireHousehold();
  const q = req.nextUrl.searchParams;
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(q.get("month") ?? "");
  const y = m ? Number(m[1]) : yearFrom(q.get("year") ?? undefined);
  const [start, end, label] = m
    ? [new Date(Date.UTC(y, Number(m[2]) - 1, 1)), new Date(Date.UTC(y, Number(m[2]), 1)), `${m[1]}-${m[2]}`]
    : [new Date(Date.UTC(y, 0, 1)), new Date(Date.UTC(y + 1, 0, 1)), String(y)];
  const [tx, members] = await Promise.all([
    db.transaction.findMany({ where: { householdId, date: { gte: start, lt: end } }, include: { item: { include: { category: true } }, account: true }, orderBy: [{ date: "asc" }, { createdAt: "asc" }] }),
    db.member.findMany({ where: { householdId } }),
  ]);
  const who = new Map(members.map((x) => [x.userId, x.email]));

  const rows = [
    ["Date", "Type", "Category", "Subcategory", "Amount", "Account", "Note", "Logged by"].map(bold),
    ...tx.map((t) => [
      { value: t.date, type: Date, format: "yyyy-mm-dd" },
      t.item.category.kind === "INCOME" ? "Income" : "Expense",
      t.item.category.name,
      t.item.name,
      { value: Number(t.amount), type: Number, format: MONEY },
      t.account?.name ?? "",
      t.note ?? "",
      who.get(t.createdById) ?? "former member",
    ]),
  ];
  return xlsxResponse(rows as never, `Spending ${label}`, `spending-${label}.xlsx`, [12, 10, 24, 28, 14, 18, 32, 28]);
}
