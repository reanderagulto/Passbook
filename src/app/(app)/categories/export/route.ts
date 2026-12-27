import type { NextRequest } from "next/server";
import { requireHousehold } from "@/lib/auth";
import { categoriesWithItems } from "@/lib/data";
import { HEADER } from "@/lib/category-sheet";
import { bold, xlsxResponse } from "@/lib/xlsx";

// ?kind=income|expense: the household's categories in the layout the upload reads back.
export async function GET(req: NextRequest) {
  const { householdId } = await requireHousehold();
  const income = req.nextUrl.searchParams.get("kind") === "income";
  const cats = (await categoriesWithItems(householdId)).filter((c) => c.kind === (income ? "INCOME" : "EXPENSE"));
  const rows = [
    HEADER.map(bold),
    ...cats.flatMap((c) => (c.items.length ? c.items.map((i) => [c.name, i.name, i.dueDay]) : [[c.name, null, null]])),
  ];
  const name = income ? "income" : "expense";
  return xlsxResponse(rows as never, `${income ? "Income" : "Expense"} categories`, `${name}-categories.xlsx`, [28, 28, 10]);
}
