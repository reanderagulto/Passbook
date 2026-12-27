import { expect, test } from "vitest";
import { parseCategorySheet } from "../category-sheet";

const head = ["Category", "Subcategory", "Due day"];

test("groups rows into categories, carrying a blank category down", () => {
  expect(parseCategorySheet([head, ["Fun", "YouTube", 14], [null, "Games", null], ["Home", null, null], ["", "", ""], ["fun", "Concerts", "3"]])).toEqual({
    cats: [
      { name: "Fun", items: [{ name: "YouTube", dueDay: 14 }, { name: "Games", dueDay: null }, { name: "Concerts", dueDay: 3 }] },
      { name: "Home", items: [] },
    ],
  });
});

test("refuses bad layouts and values with the row number", () => {
  expect(parseCategorySheet([["Name"]])).toHaveProperty("error");
  expect(parseCategorySheet([head])).toEqual({ error: "That spreadsheet has no categories in it." });
  expect(parseCategorySheet([head, [null, "Orphan", null]])).toEqual({ error: "Row 2: add a category name." });
  expect(parseCategorySheet([head, ["Fun", "Games", 32]])).toEqual({ error: "Row 2: due day must be a whole number from 1 to 31." });
  expect(parseCategorySheet([head, ["Fun", null, 5]])).toEqual({ error: "Row 2: a due day needs a subcategory." });
});
