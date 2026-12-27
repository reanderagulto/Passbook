"use client";
import { useActionState } from "react";
import { importCategories } from "@/app/actions";

export function SheetTools({ kind }: { kind: "INCOME" | "EXPENSE" }) {
  const [state, action, pending] = useActionState(importCategories, undefined);
  const word = kind === "INCOME" ? "income" : "expense";
  return (
    <div className="flex flex-col gap-2 rounded-md border border-dashed border-rule px-4 py-3 text-sm">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <a href={`/categories/export?kind=${word}`} download className="underline underline-offset-4 hover:text-accent">Download {word} categories (.xlsx)</a>
        <form action={action} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="kind" value={kind} />
          <input type="file" name="file" required accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" aria-label={`Spreadsheet of ${word} categories`} className="max-w-64 text-ink-soft file:mr-2 file:rounded file:border file:border-rule file:bg-leaf file:px-2 file:py-1 file:text-ink" />
          <button className="btn" disabled={pending}>Upload {word} categories</button>
        </form>
      </div>
      <p className="text-ink-soft">Fill in Category, Subcategory and Due day, one subcategory per row. Uploading adds what is new and updates due days; it never deletes.</p>
      <p aria-live="polite" className={`empty:hidden ${state?.error ? "text-stamp" : "text-income"}`}>{state?.error ?? state?.ok}</p>
    </div>
  );
}
