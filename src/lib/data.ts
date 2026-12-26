import "server-only";
import { db } from "./db";
import { summarize } from "./summary";

export const thisYear = () => new Date().getFullYear();
export const yearFrom = (v: string | string[] | undefined) => {
  const y = Number(v);
  return Number.isInteger(y) && y >= 2000 && y <= 2100 ? y : thisYear();
};

export async function categoriesWithItems(householdId: string) {
  return db.category.findMany({
    where: { householdId },
    orderBy: [{ kind: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
    include: { items: { orderBy: [{ sortOrder: "asc" }, { name: "asc" }] } },
  });
}

export async function yearSummary(householdId: string, year: number) {
  const [accounts, cats, budgets, tx] = await Promise.all([
    db.account.findMany({ where: { householdId } }),
    categoriesWithItems(householdId),
    db.budget.findMany({ where: { year, item: { category: { householdId } } } }),
    db.transaction.findMany({ where: { householdId, date: { gte: new Date(Date.UTC(year, 0, 1)), lt: new Date(Date.UTC(year + 1, 0, 1)) } } }),
  ]);
  // shortcut: opening balances are treated as the balance on Jan 1 of every year shown; add per-year rollover when a second year matters.
  const starting = accounts.reduce((s, a) => s + Number(a.openingBalance), 0);
  const items = cats.flatMap((c) => c.items.map((i) => ({ id: i.id, kind: c.kind })));
  const summary = summarize(
    starting,
    items,
    budgets.map((b) => ({ itemId: b.itemId, month: b.month, amount: Number(b.amount) })),
    tx.map((t) => ({ itemId: t.itemId, month: t.date.getUTCMonth() + 1, amount: Number(t.amount) })),
  );
  return { starting, summary, cats, budgets, tx };
}
