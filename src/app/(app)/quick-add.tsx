"use client";
import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import { addTransaction } from "@/app/actions";

type Opt = { id: string; name: string };
type Cat = Opt & { kind: "INCOME" | "EXPENSE"; items: Opt[] };
type Kind = Cat["kind"];

// The browser's own date, so "today" is the user's day, not the server's UTC day.
const localToday = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10);

export function QuickAdd({ cats, accounts }: { cats: Cat[]; accounts: Opt[] }) {
  const [menu, setMenu] = useState(false);
  const [kind, setKind] = useState<Kind | null>(null);
  const [saved, setSaved] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);

  function open(k: Kind) {
    setMenu(false);
    setSaved("");
    setKind(k);
  }
  useEffect(() => { if (kind) dialog.current?.showModal(); }, [kind]);

  return (
    <div className="relative" onKeyDown={(e) => e.key === "Escape" && setMenu(false)}>
      <button className="btn" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>+ Quick add</button>
      {menu && (
        <div role="menu" className="absolute left-0 z-20 sm:left-auto sm:right-0 mt-2 flex w-40 flex-col rounded-md border border-rule bg-leaf p-1 shadow-lg">
          {(["INCOME", "EXPENSE"] as const).map((k) => (
            <button key={k} role="menuitem" autoFocus={k === "INCOME"} onClick={() => open(k)} className="rounded px-3 py-2 text-left text-ink hover:bg-paper">
              {k === "INCOME" ? "Income" : "Expense"}
            </button>
          ))}
        </div>
      )}
      <p aria-live="polite" className="absolute left-0 mt-1 sm:left-auto sm:right-0 whitespace-nowrap text-xs text-income">{saved}</p>
      <dialog ref={dialog} onClose={() => setKind(null)} aria-labelledby="qa-title"
        className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-lg border border-rule bg-leaf p-6 text-ink shadow-xl backdrop:bg-black/40">
        {kind && (
          <QuickForm key={kind} kind={kind} cats={cats.filter((c) => c.kind === kind)} accounts={accounts}
            onDone={(msg) => { setSaved(msg); dialog.current?.close(); }} onCancel={() => dialog.current?.close()} />
        )}
      </dialog>
    </div>
  );
}

function QuickForm({ kind, cats, accounts, onDone, onCancel }: { kind: Kind; cats: Cat[]; accounts: Opt[]; onDone: (m: string) => void; onCancel: () => void }) {
  const [state, action, pending] = useActionState(addTransaction, undefined);
  const [catId, setCatId] = useState("");
  const [today] = useState(localToday);
  const income = kind === "INCOME";
  const items = cats.find((c) => c.id === catId)?.items ?? [];
  useEffect(() => { if (state?.ok) onDone(income ? "Income added." : "Expense added."); }, [state, income, onDone]);
  const label = "flex flex-col gap-1 text-sm font-medium";
  const id = useId(); // selects are named by their caption only, not by their option text

  return (
    // onSubmit rather than action={...}: React resets an action form after every submit, which would wipe the fields on an error.
    <form onSubmit={(e) => { e.preventDefault(); const data = new FormData(e.currentTarget); startTransition(() => action(data)); }} className="grid gap-4">
      <h2 id="qa-title" className="display text-xl font-bold">{income ? "Add income" : "Add expense"}</h2>
      {cats.length === 0 && <p className="text-sm text-ink-soft">No {income ? "income" : "expense"} categories yet. Add some on <a href="/categories" className="underline">Categories</a>.</p>}
      {income && (
        <label className={label}><span id={`${id}a`}>Account</span>
          <select aria-labelledby={`${id}a`} name="accountId" className="field" defaultValue="">
            <option value="">No account</option>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </label>
      )}
      <label className={label}><span id={`${id}c`}>Category</span>
        <select aria-labelledby={`${id}c`} required className="field" value={catId} onChange={(e) => setCatId(e.target.value)}>
          <option value="" disabled>Choose a category</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <label className={label}><span id={`${id}s`}>Subcategory</span>
        <select aria-labelledby={`${id}s`} key={catId} name="itemId" required className="field" defaultValue={items.length === 1 ? items[0].id : ""} disabled={!catId}>
          <option value="" disabled>{catId ? "Choose a subcategory" : "Choose a category first"}</option>
          {items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
        </select>
      </label>
      <label className={label}>Amount<input name="amount" inputMode="decimal" required placeholder="0.00" className="field text-right" /></label>
      {income
        ? <input type="hidden" name="date" value={today} />
        : <label className={label}>Date<input name="date" type="date" required defaultValue={today} className="field" /></label>}
      <p role="alert" className="text-sm text-stamp empty:hidden">{state?.error}</p>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="rounded px-3 py-2 underline-offset-4 hover:underline">Cancel</button>
        <button className="btn" disabled={pending}>{income ? "Add income" : "Add expense"}</button>
      </div>
    </form>
  );
}
