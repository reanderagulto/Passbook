import { YearSwitch } from "@/components/year-switch";
import { requireHousehold } from "@/lib/auth";
import { yearFrom, yearSummary } from "@/lib/data";
import { MONTHS, php } from "@/lib/format";
import { BudgetCell } from "./cell";

export default async function BudgetPage({ searchParams }: PageProps<"/budget">) {
  const { householdId } = await requireHousehold();
  const year = yearFrom((await searchParams).year);
  const { cats, budgets } = await yearSummary(householdId, year);
  const amount = (itemId: string, m: number) => Number(budgets.find((b) => b.itemId === itemId && b.month === m)?.amount ?? 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <YearSwitch year={year} path="/budget" />
          <p className="mt-2 max-w-xl text-ink-soft">Type the amount you plan for each month. Changes save when you leave a cell.</p>
        </div>
        <a href={`/budget/export?year=${year}`} download className="btn">Download {year} budget (.xlsx)</a>
      </div>
      {!cats.length && <p className="text-ink-soft">Add categories and subcategories in <a className="underline" href="/categories">Categories</a> first.</p>}
      <div className="overflow-x-auto">
        <table className="ledger">
          <thead>
            <tr>
              <th className="sticky left-0 min-w-52 bg-leaf">Category</th>
              {MONTHS.map((m) => <th key={m} className="num">{m}</th>)}
              <th className="num">Year</th>
            </tr>
          </thead>
          {cats.map((c) => {
            const catMonths = MONTHS.map((_, i) => c.items.reduce((s, it) => s + amount(it.id, i + 1), 0));
            return (
              <tbody key={c.id}>
                <tr className={c.kind === "INCOME" ? "text-income" : ""}>
                  <td className="sticky left-0 bg-leaf pt-5 font-semibold">{c.name}{c.kind === "INCOME" && " (income)"}</td>
                  {catMonths.map((v, i) => <td key={i} className="num pt-5 font-semibold">{v ? php(v) : ""}</td>)}
                  <td className="num pt-5 font-semibold">{php(catMonths.reduce((a, b) => a + b, 0))}</td>
                </tr>
                {c.items.map((it) => {
                  const row = MONTHS.map((_, i) => amount(it.id, i + 1));
                  return (
                    <tr key={it.id}>
                      <td className="sticky left-0 bg-leaf pl-4 text-ink-soft">{it.name}</td>
                      {row.map((v, i) => (
                        <td key={i} className="px-0 py-0.5">
                          <BudgetCell itemId={it.id} year={year} month={i + 1} value={v ? String(v) : ""} label={`${it.name}, ${MONTHS[i]} ${year}`} />
                        </td>
                      ))}
                      <td className="num">{php(row.reduce((a, b) => a + b, 0))}</td>
                    </tr>
                  );
                })}
              </tbody>
            );
          })}
        </table>
      </div>
    </div>
  );
}
