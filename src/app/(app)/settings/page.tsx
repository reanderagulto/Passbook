import { deleteAccount, removeMember, renameHousehold, saveAccount } from "@/app/actions";
import { requireHousehold } from "@/lib/auth";
import { db } from "@/lib/db";
import { php } from "@/lib/format";
import { InviteForm } from "./forms";

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 border-t border-rule pt-6 lg:grid-cols-[16rem_1fr]">
      <div><h2 className="text-lg font-semibold">{title}</h2>{hint && <p className="mt-1 text-sm text-ink-soft">{hint}</p>}</div>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}
const Del = ({ action, id, label }: { action: (f: FormData) => Promise<void>; id: string; label: string }) => (
  <form action={action}><input type="hidden" name="id" value={id} /><button className="btn-quiet" aria-label={label}>Delete</button></form>
);

export default async function SettingsPage() {
  const { householdId, member } = await requireHousehold();
  const owner = member.role === "OWNER";
  const [accounts, members] = await Promise.all([
    db.account.findMany({ where: { householdId }, orderBy: { name: "asc" } }),
    db.member.findMany({ where: { householdId }, orderBy: [{ role: "asc" }, { email: "asc" }] }),
  ]);
  const total = accounts.reduce((s, a) => s + Number(a.openingBalance), 0);

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-semibold">Settings</h1>

      <Section title="Household">
        <form action={renameHousehold} className="flex max-w-md gap-2">
          <label className="sr-only" htmlFor="hname">Household name</label>
          <input id="hname" name="name" defaultValue={member.household.name} required maxLength={80} className="field flex-1" />
          <button className="btn">Rename</button>
        </form>
      </Section>

      <Section title="Members" hint="Everyone here sees and edits the same budget. Only the owner adds or removes people.">
        <ul className="divide-y divide-rule border-y border-rule text-sm" data-testid="members">
          {members.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-2 py-2">
              <span>{m.email} <span className="text-ink-soft">{m.role === "OWNER" ? "owner" : m.userId ? "member" : "invited, not signed up yet"}</span></span>
              {owner && m.role !== "OWNER" && <Del action={removeMember} id={m.id} label={`Remove ${m.email}`} />}
            </li>
          ))}
        </ul>
        {owner && <InviteForm />}
      </Section>

      <Section title="Accounts" hint={`Opening balances add up to the starting balance: ${php(total)}.`}>
        <div className="flex flex-col gap-2">
          {accounts.map((a) => (
            <div key={a.id} className="flex items-center gap-2">
              <form action={saveAccount} className="flex flex-1 flex-wrap gap-2">
                <input type="hidden" name="id" value={a.id} />
                <input name="name" defaultValue={a.name} aria-label="Account name" required className="field min-w-0 flex-1" />
                <input name="openingBalance" defaultValue={Number(a.openingBalance)} aria-label={`${a.name} opening balance`} inputMode="decimal" className="field w-36 text-right" />
                <button className="btn-quiet">Save</button>
              </form>
              <Del action={deleteAccount} id={a.id} label={`Delete account ${a.name}`} />
            </div>
          ))}
          <form action={saveAccount} className="flex flex-wrap gap-2">
            <input name="name" placeholder="New account, such as Cash on hand" aria-label="New account name" required className="field min-w-0 flex-1" />
            <input name="openingBalance" placeholder="0" aria-label="New account opening balance" inputMode="decimal" defaultValue="0" className="field w-36 text-right" />
            <button className="btn">Add account</button>
          </form>
        </div>
      </Section>

    </div>
  );
}
