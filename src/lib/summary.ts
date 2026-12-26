// Pure year math, shared by the dashboard and tests. Amounts are pesos as numbers.
export type Kind = "INCOME" | "EXPENSE";
export type Cell = { itemId: string; month: number; amount: number }; // month 1-12

export type MonthRow = { budget: number; actual: number; forecast: number };
export type YearSummary = {
  income: MonthRow[];
  expense: MonthRow[];
  net: number[]; // forecast income - forecast expense
  ending: number[]; // running balance from the starting balance
  totals: { income: number; expense: number; net: number };
  averageNet: number; // over all 12 months, negative months included
  byItem: Record<string, MonthRow>; // year totals per subcategory
};

const r2 = (n: number) => Math.round(n * 100) / 100;

export function summarize(startingBalance: number, items: { id: string; kind: Kind }[], budgets: Cell[], actuals: Cell[]): YearSummary {
  const kind = new Map(items.map((i) => [i.id, i.kind]));
  const key = (c: Cell) => `${c.itemId}:${c.month}`;
  const bud = new Map<string, number>();
  const act = new Map<string, number>();
  for (const b of budgets) bud.set(key(b), (bud.get(key(b)) ?? 0) + b.amount);
  for (const a of actuals) act.set(key(a), (act.get(key(a)) ?? 0) + a.amount);

  const blank = () => Array.from({ length: 12 }, () => ({ budget: 0, actual: 0, forecast: 0 }));
  const rows = { INCOME: blank(), EXPENSE: blank() };
  const byItem: Record<string, MonthRow> = {};
  for (const [id, k] of kind) {
    const t = (byItem[id] = { budget: 0, actual: 0, forecast: 0 });
    for (let m = 1; m <= 12; m++) {
      const b = bud.get(`${id}:${m}`) ?? 0;
      const a = act.get(`${id}:${m}`);
      const row = rows[k][m - 1];
      row.budget += b;
      row.actual += a ?? 0;
      // Like the spreadsheet: once an item has actual spending in a month, that replaces its budget.
      row.forecast += a ?? b;
      t.budget += b;
      t.actual += a ?? 0;
      t.forecast += a ?? b;
    }
  }
  for (const r of [...rows.INCOME, ...rows.EXPENSE, ...Object.values(byItem)]) Object.assign(r, { budget: r2(r.budget), actual: r2(r.actual), forecast: r2(r.forecast) });

  const net = rows.INCOME.map((r, i) => r2(r.forecast - rows.EXPENSE[i].forecast));
  let bal = startingBalance;
  const ending = net.map((n) => (bal = r2(bal + n)));
  const sum = (xs: number[]) => r2(xs.reduce((a, b) => a + b, 0));
  const totals = { income: sum(rows.INCOME.map((r) => r.forecast)), expense: sum(rows.EXPENSE.map((r) => r.forecast)), net: sum(net) };
  return { income: rows.INCOME, expense: rows.EXPENSE, net, ending, totals, averageNet: r2(totals.net / 12), byItem };
}
