import Link from "next/link";
import { BalanceChart, IncomeExpenseChart } from "@/components/charts";
import { YearSwitch } from "@/components/year-switch";
import { requireHousehold } from "@/lib/auth";
import { thisYear, yearFrom, yearSummary } from "@/lib/data";
import { MONTHS, php } from "@/lib/format";

const tone = (n: number) => (n < 0 ? "text-stamp" : "");

export default async function Overview({ searchParams }: PageProps<"/">) {
  const { householdId } = await requireHousehold();
  const year = yearFrom((await searchParams).year);
  const { starting, summary: s, cats, budgets, tx } = await yearSummary(householdId, year);

  if (!cats.length) {
    return (
      <div className="max-w-xl">
        <h1 className="text-3xl font-semibold">Nothing planned yet</h1>
        <p className="mt-2 text-ink-soft">Add your income and expense categories, then plan each month in Budget.</p>
        <Link href="/categories" className="btn mt-6">Add categories</Link>
      </div>
    );
  }

  const now = new Date();
  const month = now.getFullYear() === year ? now.getMonth() + 1 : 1;
  const bills = cats.filter((c) => c.kind === "EXPENSE").flatMap((c) => c.items).filter((i) => i.dueDay)
    .map((i) => ({
      ...i,
      planned: Number(budgets.find((b) => b.itemId === i.id && b.month === month)?.amount ?? 0),
      paid: tx.some((t) => t.itemId === i.id && t.date.getUTCMonth() + 1 === month),
    }))
    .sort((a, b) => a.dueDay! - b.dueDay!);
  const yearEnd = s.ending[11];

  return (
    <div className="flex flex-col gap-12">
      <section className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <YearSwitch year={year} path="/" />
          <p className="mt-6 text-ink-soft">Balance carried to December 31</p>
          <p className={`display text-6xl font-semibold tracking-tight sm:text-7xl ${tone(yearEnd)}`} data-testid="year-end">{php(yearEnd)}</p>
        </div>
        <dl className="grid grid-cols-3 gap-x-8 gap-y-1 text-sm">
          <dt className="text-ink-soft">Starting balance</dt><dt className="text-ink-soft">Net for the year</dt><dt className="text-ink-soft">Average a month</dt>
          <dd className="text-lg font-semibold">{php(starting)}</dd>
          <dd className={`text-lg font-semibold ${tone(s.totals.net)}`}>{php(s.totals.net)}</dd>
          <dd className={`text-lg font-semibold ${tone(s.averageNet)}`}>{php(s.averageNet)}</dd>
        </dl>
      </section>
      <p className="-mt-8 max-w-2xl text-sm text-ink-soft">
        Each subcategory counts its budget until someone logs spending for it that month; from then on the logged amount counts instead.
      </p>

      <section className="grid gap-10 lg:grid-cols-2">
        <IncomeExpenseChart income={s.income.map((r) => r.forecast)} expense={s.expense.map((r) => r.forecast)} />
        <BalanceChart ending={s.ending} starting={starting} />
      </section>

      <section className="grid gap-10 lg:grid-cols-[2fr_1fr]">
        <div className="overflow-x-auto">
          <h2 className="mb-2 text-xl font-semibold">Month by month</h2>
          <table className="ledger" data-testid="months">
            <thead>
              <tr><th>Month</th><th className="num">Income</th><th className="num">Expenses</th><th className="num">Spent so far</th><th className="num">Net</th><th className="num">Balance</th></tr>
            </thead>
            <tbody>
              {MONTHS.map((m, i) => (
                <tr key={m}>
                  <td>{m}</td>
                  <td className="num">{php(s.income[i].forecast)}</td>
                  <td className="num">{php(s.expense[i].forecast)}</td>
                  <td className="num text-ink-soft">{s.expense[i].actual ? php(s.expense[i].actual) : "–"}</td>
                  <td className={`num ${tone(s.net[i])}`}>{php(s.net[i])}</td>
                  <td className={`num font-semibold ${tone(s.ending[i])}`}>{php(s.ending[i])}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="font-semibold"><td className="pt-2">Year</td><td className="num">{php(s.totals.income)}</td><td className="num">{php(s.totals.expense)}</td><td /><td className={`num ${tone(s.totals.net)}`}>{php(s.totals.net)}</td><td /></tr>
            </tfoot>
          </table>
        </div>
        <div>
          <h2 className="mb-2 text-xl font-semibold">Bills due in {MONTHS[month - 1]}</h2>
          {bills.length ? (
            <ul className="divide-y divide-rule border-y border-rule">
              {bills.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <span><span className="inline-block w-9 text-ink-soft">{b.dueDay}</span>{b.name}</span>
                  <span className="flex items-center gap-2">{php(b.planned)}
                    <span className={`rounded px-1.5 text-xs font-semibold ${b.paid ? "bg-income/15 text-income" : "bg-rule/60 text-ink-soft"}`}>{b.paid ? "Paid" : "Due"}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-ink-soft">No bills yet. Give a subcategory a due day in Categories.</p>}
        </div>
      </section>
      <section className="grid gap-10 lg:grid-cols-2">
        {(["EXPENSE", "INCOME"] as const).map((kind) => {
          const list = cats.filter((c) => c.kind === kind).map((c) => {
            const rows = c.items.map((i) => ({ id: i.id, name: i.name, ...s.byItem[i.id] }));
            const sum = (k: "budget" | "actual" | "forecast") => rows.reduce((n, r) => n + r[k], 0);
            return { ...c, rows, budget: sum("budget"), actual: sum("actual"), forecast: sum("forecast") };
          });
          const total = list.reduce((n, c) => n + c.forecast, 0) || 1;
          return (
            <div key={kind} className="overflow-x-auto">
              <h2 className="mb-2 text-xl font-semibold">{kind === "EXPENSE" ? "Expenses" : "Income"} by category</h2>
              <table className="ledger" data-testid={`by-category-${kind.toLowerCase()}`}>
                <thead><tr><th>Category</th><th className="num">Planned</th><th className="num">Logged</th><th className="num">Forecast</th></tr></thead>
                {list.map((c) => (
                  <tbody key={c.id}>
                    <tr className="font-semibold">
                      <td>
                        {c.name}
                        <span className="mt-1 block h-1.5 rounded-full bg-rule/60" aria-hidden>
                          <span className="block h-full rounded-full" style={{ width: `${(Math.max(0, c.forecast) / total) * 100}%`, background: kind === "EXPENSE" ? "var(--expense)" : "var(--income)" }} />
                        </span>
                      </td>
                      <td className="num">{php(c.budget)}</td><td className="num">{c.actual ? php(c.actual) : "–"}</td><td className="num">{php(c.forecast)}</td>
                    </tr>
                    {c.rows.map((r) => (
                      <tr key={r.id} className="text-ink-soft">
                        <td className="pl-6">{r.name}</td><td className="num">{php(r.budget)}</td><td className="num">{r.actual ? php(r.actual) : "–"}</td><td className="num">{php(r.forecast)}</td>
                      </tr>
                    ))}
                  </tbody>
                ))}
              </table>
              {!list.length && <p className="mt-2 text-sm text-ink-soft">No {kind === "EXPENSE" ? "expense" : "income"} categories yet.</p>}
            </div>
          );
        })}
      </section>
      {year !== thisYear() && <p className="text-sm text-ink-soft">You are looking at {year}.</p>}
    </div>
  );
}
