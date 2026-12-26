import Link from "next/link";
import { deleteTransaction } from "@/app/actions";
import { requireHousehold } from "@/lib/auth";
import { categoriesWithItems } from "@/lib/data";
import { db } from "@/lib/db";
import { MONTHS, php2 } from "@/lib/format";
import { SpendForm } from "./form";

export default async function SpendingPage({ searchParams }: PageProps<"/spending">) {
  const { householdId } = await requireHousehold();
  const sp = await searchParams;
  const now = new Date();
  const m = /^(\d{4})-(\d{2})$/.exec(String(sp.month ?? ""));
  const [y, mo] = m ? [Number(m[1]), Number(m[2])] : [now.getFullYear(), now.getMonth() + 1];
  const start = new Date(Date.UTC(y, mo - 1, 1)), end = new Date(Date.UTC(y, mo, 1));
  const [cats, accounts, tx, members] = await Promise.all([
    categoriesWithItems(householdId),
    db.account.findMany({ where: { householdId }, orderBy: { name: "asc" } }),
    db.transaction.findMany({ where: { householdId, date: { gte: start, lt: end } }, include: { item: { include: { category: true } }, account: true }, orderBy: [{ date: "desc" }, { createdAt: "desc" }] }),
    db.member.findMany({ where: { householdId } }),
  ]);
  const who = new Map(members.map((x) => [x.userId, x.email.split("@")[0]]));
  const key = (yy: number, mm: number) => { const d = new Date(Date.UTC(yy, mm - 1, 1)); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`; };
  const out = tx.filter((t) => t.item.category.kind === "EXPENSE").reduce((s, t) => s + Number(t.amount), 0);
  const inc = tx.filter((t) => t.item.category.kind === "INCOME").reduce((s, t) => s + Number(t.amount), 0);
  const groups = cats.map((c) => ({ name: c.kind === "INCOME" ? `${c.name} (income)` : c.name, items: c.items.map(({ id, name }) => ({ id, name })) }));

  return (
    <div className="flex flex-col gap-10">
      <section>
        <h1 className="mb-4 text-3xl font-semibold">Log spending or income</h1>
        {groups.some((g) => g.items.length) ? (
          <SpendForm groups={groups} accounts={accounts.map(({ id, name }) => ({ id, name }))} today={now.toISOString().slice(0, 10)} />
        ) : <p className="text-ink-soft">Add subcategories in <Link className="underline" href="/categories">Categories</Link> first.</p>}
      </section>
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1">
            <Link className="rounded px-2 py-1 text-ink-soft hover:bg-rule/50" href={`/spending?month=${key(y, mo - 1)}`} aria-label="Previous month">‹</Link>
            <h2 className="text-xl font-semibold">{MONTHS[mo - 1]} {y}</h2>
            <Link className="rounded px-2 py-1 text-ink-soft hover:bg-rule/50" href={`/spending?month=${key(y, mo + 1)}`} aria-label="Next month">›</Link>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <p className="text-ink-soft">Spent <strong className="text-ink">{php2(out)}</strong>, received <strong className="text-ink">{php2(inc)}</strong></p>
            <a href={`/spending/export?month=${key(y, mo)}`} download className="underline underline-offset-4 hover:text-accent">Download {MONTHS[mo - 1]} (.xlsx)</a>
            <a href={`/spending/export?year=${y}`} download className="underline underline-offset-4 hover:text-accent">Download {y} (.xlsx)</a>
          </div>
        </div>
        {tx.length ? (
          <div className="overflow-x-auto">
            <table className="ledger" data-testid="tx">
              <thead><tr><th>Date</th><th>Item</th><th>Account</th><th>Note</th><th>By</th><th className="num">Amount</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {tx.map((t) => (
                  <tr key={t.id}>
                    <td className="whitespace-nowrap">{t.date.getUTCDate()} {MONTHS[t.date.getUTCMonth()]}</td>
                    <td>{t.item.name} <span className="text-ink-soft">in {t.item.category.name}</span></td>
                    <td className="text-ink-soft">{t.account?.name ?? "–"}</td>
                    <td className="text-ink-soft">{t.note}</td>
                    <td className="text-ink-soft">{who.get(t.createdById) ?? "former member"}</td>
                    <td className={`num font-semibold ${t.item.category.kind === "INCOME" ? "text-income" : ""}`}>{php2(Number(t.amount))}</td>
                    <td className="text-right">
                      <form action={deleteTransaction}><input type="hidden" name="id" value={t.id} /><button className="btn-quiet" aria-label={`Delete ${t.item.name} ${php2(Number(t.amount))}`}>Delete</button></form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="text-ink-soft">Nothing logged for this month yet.</p>}
      </section>
    </div>
  );
}
