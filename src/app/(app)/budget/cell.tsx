"use client";
import { useState, useTransition } from "react";
import { setBudget } from "@/app/actions";

export function BudgetCell({ itemId, year, month, value, label }: { itemId: string; year: number; month: number; value: string; label: string }) {
  const [saved, setSaved] = useState(value);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  return (
    <input
      aria-label={label}
      defaultValue={value}
      inputMode="decimal"
      onBlur={(e) => {
        const v = e.currentTarget.value.trim();
        if (v === saved) return;
        start(async () => {
          try {
            await setBudget(itemId, year, month, v);
            setSaved(v);
            setError(false);
          } catch {
            setError(true);
          }
        });
      }}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      className={`w-24 rounded border bg-transparent px-1.5 py-1 text-right focus:bg-leaf focus:outline-none ${error ? "border-stamp" : "border-transparent hover:border-rule focus:border-accent"} ${pending ? "opacity-60" : ""}`}
      title={error ? "Not saved: enter a number" : undefined}
    />
  );
}
