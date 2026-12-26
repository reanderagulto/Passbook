// Reads the "Annual budget tracker" workbook layout (Setup, Expenses, Income sheets) into plain data.
// Month columns D..O hold January..December; the year comes from the user because the sheet stores 2016.
export type ImportedItem = { name: string; dueDay: number | null; months: number[] };
export type ImportedCategory = { name: string; kind: "INCOME" | "EXPENSE"; items: ImportedItem[] };
export type ImportedWorkbook = { accounts: { name: string; openingBalance: number }[]; categories: ImportedCategory[] };

type Sheet = { sheet: string; data: unknown[][] };

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

export function dueDayFrom(name: string): number | null {
  const m = name.match(/\((\d{1,2})(?:st|nd|rd|th)?\)/i);
  const d = m ? Number(m[1]) : NaN;
  return d >= 1 && d <= 31 ? d : null;
}

function categories(sheet: Sheet | undefined, kind: "INCOME" | "EXPENSE"): ImportedCategory[] {
  const out: ImportedCategory[] = [];
  for (const row of sheet?.data ?? []) {
    const cat = text(row[0]);
    const label = text(row[2]);
    if (cat) out.push({ name: cat, kind, items: [] });
    else if (label && out.length && label !== "Monthly totals:") {
      const months = Array.from({ length: 12 }, (_, i) => num(row[3 + i]));
      out[out.length - 1].items.push({ name: label, dueDay: dueDayFrom(label), months });
    }
  }
  return out;
}

export function parseWorkbook(sheets: Sheet[]): ImportedWorkbook {
  const by = (n: string) => sheets.find((s) => s.sheet.trim().toLowerCase() === n);
  const setup = by("setup");
  if (!setup || !by("expenses") || !by("income")) throw new Error("The file needs Setup, Expenses and Income sheets, like the budget template.");
  const accounts = setup.data
    .map((r) => ({ name: text(r[1]), openingBalance: r[2] }))
    .filter((a) => a.name && typeof a.openingBalance === "number" && !/starting balance/i.test(a.name))
    .map((a) => ({ name: a.name, openingBalance: a.openingBalance as number }));
  return { accounts, categories: [...categories(by("income"), "INCOME"), ...categories(by("expenses"), "EXPENSE")] };
}
