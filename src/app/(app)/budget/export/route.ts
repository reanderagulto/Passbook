import type { NextRequest } from "next/server";
import { requireHousehold } from "@/lib/auth";
import { yearFrom, yearSummary } from "@/lib/data";
import { MONTHS } from "@/lib/format";
import { bold, MONEY, xlsxResponse } from "@/lib/xlsx";

// The budget grid for one year: a bold total row per category, then its subcategories.
export async function GET(req: NextRequest) {
  const { householdId } = await requireHousehold();
  const year = yearFrom(req.nextUrl.searchParams.get("year") ?? undefined);
  const { cats, budgets } = await yearSummary(householdId, year);
  const amount = (itemId: string, m: number) => Number(budgets.find((b) => b.itemId === itemId && b.month === m)?.amount ?? 0);
  const money = (value: number, fontWeight?: "bold") => ({ value, type: Number, format: MONEY, fontWeight });

  const rows = [[bold("Type"), bold("Category"), bold("Subcategory"), ...MONTHS.map(bold), bold("Year")]];
  for (const c of cats) {
    const kind = c.kind === "INCOME" ? "Income" : "Expense";
    const months = MONTHS.map((_, i) => c.items.reduce((s, it) => s + amount(it.id, i + 1), 0));
    rows.push([bold(kind), bold(c.name), bold("All"), ...[...months, months.reduce((a, b) => a + b, 0)].map((v) => money(v, "bold"))] as never);
    for (const it of c.items) {
      const row = MONTHS.map((_, i) => amount(it.id, i + 1));
      rows.push([kind, c.name, it.name, ...[...row, row.reduce((a, b) => a + b, 0)].map((v) => money(v))] as never);
    }
  }
  return xlsxResponse(rows, `Budget ${year}`, `budget-${year}.xlsx`, [10, 24, 28, ...MONTHS.map(() => 12), 14]);
}
