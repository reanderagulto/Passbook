import { describe, expect, it } from "vitest";
import { summarize } from "../summary";

const items = [
  { id: "pay", kind: "INCOME" as const },
  { id: "food", kind: "EXPENSE" as const },
  { id: "rent", kind: "EXPENSE" as const },
];

describe("summarize", () => {
  const budgets = [1, 2, 3].flatMap((m) => [
    { itemId: "pay", month: m, amount: 1000 },
    { itemId: "food", month: m, amount: 300 },
    { itemId: "rent", month: m, amount: 500 },
  ]);

  it("uses the budget when nothing was spent and carries the balance forward", () => {
    const s = summarize(100, items, budgets, []);
    expect(s.net.slice(0, 3)).toEqual([200, 200, 200]);
    expect(s.ending.slice(0, 3)).toEqual([300, 500, 700]);
    expect(s.ending[11]).toBe(700);
  });

  it("lets actual spending replace that item's budget without touching the budget", () => {
    const s = summarize(0, items, budgets, [
      { itemId: "food", month: 1, amount: 120.1 },
      { itemId: "food", month: 1, amount: 250.2 },
    ]);
    expect(s.expense[0]).toEqual({ budget: 800, actual: 370.3, forecast: 870.3 });
    expect(s.expense[1].forecast).toBe(800);
    // per-subcategory year totals feed the summary by category
    expect(s.byItem.food).toEqual({ budget: 900, actual: 370.3, forecast: 970.3 });
    expect(s.byItem.rent).toEqual({ budget: 1500, actual: 0, forecast: 1500 });
  });

  it("averages net savings over all 12 months, negative months included", () => {
    const s = summarize(0, items, [{ itemId: "rent", month: 1, amount: 1200 }, { itemId: "pay", month: 2, amount: 600 }], []);
    expect(s.totals.net).toBe(-600);
    expect(s.averageNet).toBe(-50);
  });
});
