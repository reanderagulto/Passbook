"use client";
import { useActionState, useEffect, useRef } from "react";
import { addTransaction } from "@/app/actions";

type Opt = { id: string; name: string };
export function SpendForm({ groups, accounts, today }: { groups: { name: string; items: Opt[] }[]; accounts: Opt[]; today: string }) {
  const [state, action, pending] = useActionState(addTransaction, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok) ref.current?.querySelector<HTMLInputElement>("[name=amount]")?.form?.reset(); }, [state]);
  const label = "flex flex-col gap-1 text-sm font-medium";
  return (
    <form ref={ref} action={action} className="grid gap-3 sm:grid-cols-[9rem_1fr_8rem_10rem] sm:items-end">
      <label className={label}>Date<input name="date" type="date" required defaultValue={today} className="field" /></label>
      <label className={label}><span id="item-l">Subcategory</span>
        <select aria-labelledby="item-l" name="itemId" required className="field" defaultValue="">
          <option value="" disabled>Choose a subcategory</option>
          {groups.map((g) => <optgroup key={g.name} label={g.name}>{g.items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</optgroup>)}
        </select>
      </label>
      <label className={label}>Amount<input name="amount" inputMode="decimal" required placeholder="0.00" className="field text-right" /></label>
      <label className={label}><span id="acct-l">Paid from</span>
        <select aria-labelledby="acct-l" name="accountId" className="field" defaultValue="">
          <option value="">No account</option>
          {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </label>
      <label className={`${label} sm:col-span-3`}>Note<input name="note" maxLength={200} placeholder="Optional" className="field" /></label>
      <button className="btn" disabled={pending}>Log it</button>
      <p role="status" className={`text-sm sm:col-span-4 ${state?.error ? "text-stamp" : "text-income"}`}>{state?.error ?? state?.ok}</p>
    </form>
  );
}
