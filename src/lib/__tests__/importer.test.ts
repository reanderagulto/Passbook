import { readFileSync } from "node:fs";
import readExcelFile from "read-excel-file/node";
import { describe, expect, it } from "vitest";
import { dueDayFrom, parseWorkbook } from "../importer";

describe("dueDayFrom", () => {
  it("reads due days written as (9th) or (28)", () => {
    expect(dueDayFrom("Power bill (9th)")).toBe(9);
    expect(dueDayFrom("Water (28)")).toBe(28);
    expect(dueDayFrom("Allowance (Sam)")).toBeNull();
    expect(dueDayFrom("Bad (45th)")).toBeNull();
  });
});

describe("parseWorkbook", () => {
  it("reads accounts, categories, items and all 12 months from the template layout", async () => {
    const wb = parseWorkbook(await readExcelFile(readFileSync("tests/fixtures/sample-budget.xlsx")));
    expect(wb.accounts).toEqual([
      { name: "Alpha Bank", openingBalance: 50000 },
      { name: "Beta Savings", openingBalance: 20000 },
      { name: "Cash on-hand", openingBalance: 1500 },
    ]);
    expect(wb.categories.map((c) => [c.kind, c.name, c.items.length])).toEqual([
      ["INCOME", "Wages", 2],
      ["EXPENSE", "Everyday", 1],
      ["EXPENSE", "Utilities", 2],
    ]);
    const water = wb.categories[2].items[1];
    expect(water).toEqual({ name: "Water (28)", dueDay: 28, months: [300, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] });
    expect(wb.categories[0].items[0].months.every((v) => v === 30000)).toBe(true);
  });

  it("refuses a file without the template's sheets", () => {
    expect(() => parseWorkbook([{ sheet: "Sheet1", data: [] }])).toThrow(/Setup, Expenses and Income/);
  });
});
