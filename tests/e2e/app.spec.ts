import { expect, test, type Page } from "@playwright/test";
import readExcelFile from "read-excel-file/node";
import writeXlsxFile from "write-excel-file/node";

const run = Date.now();
const owner = `owner${run}@example.com`;
const partner = `partner${run}@example.com`;
const stranger = `stranger${run}@example.com`;
const PASSWORD = "correct-horse-1";

async function signUp(page: Page, email: string) {
  await page.goto("/login");
  await page.getByRole("button", { name: "New here? Create an account" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
}
async function signIn(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("http://127.0.0.1:3000/");
}
const yearEnd = (page: Page) => page.getByTestId("year-end");

test.describe.configure({ mode: "serial" });

test("signed-out visitors are sent to sign in, and bad passwords are refused", async ({ page }) => {
  await page.goto("/budget");
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel("Email").fill("nobody@example.com");
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText(/invalid login credentials/i)).toBeVisible();
});

const cat = (page: Page, name: string) => page.locator("details").filter({ has: page.locator("summary", { hasText: name }) });

async function open(d: ReturnType<typeof cat>) {
  if ((await d.getAttribute("open")) === null) await d.locator("summary").click();
}

async function addCategory(page: Page, kind: "income" | "expense", name: string, subs: [string, string?][]) {
  await page.getByLabel(`New ${kind} category`, { exact: true }).fill(name);
  await page.getByLabel(`New ${kind} category`, { exact: true }).press("Enter");
  const d = cat(page, name);
  await open(d);
  for (const [sub, due] of subs) {
    await d.getByLabel(`New subcategory in ${name}`, { exact: true }).fill(sub);
    if (due) await d.getByLabel(`Due day for new subcategory in ${name}`, { exact: true }).fill(due);
    await d.getByRole("button", { name: "Add subcategory" }).click();
    await expect(d.getByLabel(`Name of subcategory ${sub}`, { exact: true })).toBeVisible();
  }
}

async function plan(page: Page, cells: [string, string, string][]) {
  await page.goto("/budget?year=2026");
  for (const [sub, month, amount] of cells) {
    const cell = page.getByLabel(`${sub}, ${month} 2026`, { exact: true });
    await cell.fill(amount);
    await cell.press("Enter");
    await expect(cell).not.toHaveClass(/opacity-60/);
  }
}

test("owner sets up categories, subcategories, accounts and a budget without a spreadsheet", async ({ page }) => {
  await signUp(page, owner);
  await expect(page).toHaveURL(/\/welcome$/);
  await page.getByPlaceholder("The Santos household").fill("Test household");
  await page.getByRole("button", { name: "Create household" }).click();
  await expect(page).toHaveURL(/\/categories$/);

  await addCategory(page, "income", "Wages", [["Pat"]]);
  await addCategory(page, "expense", "Entertainment", [["YouTube", "14"], ["Games"]]);
  await addCategory(page, "expense", "Everyday", [["Groceries"]]);
  await expect(page.getByTestId("income-categories")).toContainText("Wages");
  await expect(page.getByTestId("expense-categories")).toContainText("Entertainment 2 subcategories");

  await page.goto("/settings");
  await expect(page.getByText(/import/i)).toHaveCount(0);
  for (const [name, bal] of [["Alpha Bank", "50000"], ["Cash", "1500"]]) {
    await page.getByLabel("New account name").fill(name);
    await page.getByLabel("New account opening balance").fill(bal);
    await page.getByRole("button", { name: "Add account" }).click();
    await expect(page.getByLabel(`${name} opening balance`, { exact: true })).toBeVisible();
  }

  await plan(page, [["Pat", "Jan", "30000"], ["Pat", "Feb", "30,000"], ["Groceries", "Jan", "8000"], ["Groceries", "Feb", "8000"], ["YouTube", "Jan", "239"]]);
  await expect(page.getByRole("row", { name: /^Entertainment/ })).toContainText("₱239");
  const bad = page.getByLabel("Groceries, Mar 2026", { exact: true });
  await bad.fill("lots");
  await bad.press("Enter");
  await expect(bad).toHaveAttribute("title", "Not saved: enter a number");

  // 51,500 start + 60,000 income - 16,239 expenses = 95,261
  await page.goto("/?year=2026");
  await expect(yearEnd(page)).toHaveText("₱95,261");
  const exp = page.getByTestId("by-category-expense");
  await expect(exp.getByRole("row", { name: /^Everyday/ })).toContainText("₱16,000");
  await expect(exp.getByRole("row", { name: /^YouTube/ })).toContainText("₱239");
  await expect(page.getByTestId("by-category-income").getByRole("row", { name: /^Wages/ })).toContainText("₱60,000");
});

test("categories and subcategories can be renamed, retyped and deleted", async ({ page }) => {
  await signIn(page, owner);
  await page.goto("/categories");

  const ent = cat(page, "Entertainment");
  await open(ent);
  await ent.getByLabel("Name of category Entertainment", { exact: true }).fill("Fun");
  await ent.getByRole("button", { name: "Save category" }).click();
  const fun = cat(page, "Fun");
  await expect(fun).toBeVisible();
  await open(fun);
  await fun.getByLabel("Name of subcategory Games", { exact: true }).fill("Video games");
  await fun.getByLabel("Due day of Games", { exact: true }).fill("20");
  await fun.getByRole("listitem").filter({ has: page.getByLabel("Name of subcategory Games", { exact: true }) }).getByRole("button", { name: "Save" }).click();
  await expect(fun.getByLabel("Name of subcategory Video games", { exact: true })).toHaveValue("Video games");
  await expect(fun.getByLabel("Due day of Video games", { exact: true })).toHaveValue("20");

  await addCategory(page, "income", "Side gigs", [["Tutoring"]]);
  const side = cat(page, "Side gigs");
  await side.getByLabel("Type of category Side gigs", { exact: true }).selectOption("EXPENSE");
  await side.getByRole("button", { name: "Save category" }).click();
  await expect(page.getByTestId("expense-categories")).toContainText("Side gigs");
  await open(cat(page, "Side gigs"));
  await cat(page, "Side gigs").getByRole("button", { name: "Delete subcategory Tutoring" }).click();
  await expect(cat(page, "Side gigs")).toContainText("0 subcategories");
  await cat(page, "Side gigs").getByRole("button", { name: "Delete category Side gigs" }).click();
  await expect(cat(page, "Side gigs")).toHaveCount(0);

  await page.goto("/budget?year=2026");
  await expect(page.getByRole("row", { name: /^Fun/ })).toBeVisible();
  await expect(page.getByLabel("Video games, Jan 2026")).toBeVisible();
  await page.goto("/?year=2026");
  await expect(page.getByTestId("by-category-expense")).toContainText("Fun");
  await expect(page.getByTestId("by-category-expense")).not.toContainText("Entertainment");
});

test("categories can be reordered by drag and drop or the arrow buttons", async ({ page }) => {
  await signIn(page, owner);
  await page.goto("/categories");
  const names = () => page.getByTestId("expense-categories").locator("summary").allInnerTexts();
  await expect.poll(names).toEqual([expect.stringMatching(/^Fun/), expect.stringMatching(/^Everyday/)]);

  const handle = page.getByRole("button", { name: "Drag to reorder Everyday" });
  const target = await page.getByRole("button", { name: "Drag to reorder Fun" }).boundingBox();
  const from = await handle.boundingBox();
  await page.mouse.move(from!.x + from!.width / 2, from!.y + from!.height / 2);
  await page.mouse.down();
  await page.mouse.move(target!.x + target!.width / 2, target!.y + 4, { steps: 8 });
  await page.mouse.up();
  await expect.poll(names).toEqual([expect.stringMatching(/^Everyday/), expect.stringMatching(/^Fun/)]);
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect.poll(names).toEqual([expect.stringMatching(/^Everyday/), expect.stringMatching(/^Fun/)]);

  await page.getByRole("button", { name: "Move Fun up" }).click();
  await expect.poll(names).toEqual([expect.stringMatching(/^Fun/), expect.stringMatching(/^Everyday/)]);
  await page.waitForLoadState("networkidle");
  await page.goto("/budget?year=2026");
  const rows = await page.locator("tbody tr:first-child td:first-child").allInnerTexts();
  expect(rows.slice(0, 3)).toEqual(["Wages (income)", "Fun", "Everyday"]);
});

test("logged spending replaces that month's budget and protects its category from deletion", async ({ page }) => {
  await signIn(page, owner);

  await page.goto("/spending?month=2026-01");
  await page.getByLabel("Date").fill("2026-01-10");
  await page.getByLabel("Subcategory").selectOption({ label: "Groceries" });
  await page.getByLabel("Amount").fill("5000");
  await page.getByLabel("Paid from").selectOption({ label: "Alpha Bank" });
  await page.getByLabel("Note").fill("Weekly market");
  await page.getByRole("button", { name: "Log it" }).click();
  await expect(page.getByRole("status")).toHaveText("Saved.");
  await expect(page.getByTestId("tx")).toContainText("Weekly market");

  await expect(page.getByLabel("Amount")).toHaveValue("");
  await page.getByLabel("Subcategory").selectOption({ label: "Groceries" });
  await page.getByLabel("Amount").fill("abc");
  await page.getByRole("button", { name: "Log it" }).click();
  await expect(page.getByRole("status")).toHaveText("Pick a subcategory, a date and an amount.");

  await page.goto("/?year=2026");
  await expect(yearEnd(page)).toHaveText("₱98,261"); // Jan groceries 5,000 instead of 8,000
  await expect(page.getByTestId("by-category-expense").getByRole("row", { name: /^Groceries/ })).toContainText("₱5,000");

  await page.goto("/categories");
  const everyday = cat(page, "Everyday");
  await open(everyday);
  await expect(everyday.getByRole("button", { name: /^Delete/ })).toHaveCount(0);
  await expect(everyday).toContainText("1 logged");

  await page.goto("/spending?month=2026-01");
  await page.getByRole("button", { name: "Delete Groceries ₱5,000.00" }).click();
  await expect(page.getByText("Nothing logged for this month yet.")).toBeVisible();
  await page.goto("/?year=2026");
  await expect(yearEnd(page)).toHaveText("₱95,261");
  await page.goto("/categories");
  await open(cat(page, "Everyday"));
  await expect(cat(page, "Everyday").getByRole("button", { name: "Delete category Everyday" })).toBeVisible();
});

test("bills due this month show paid once logged", async ({ page }) => {
  await signIn(page, owner);
  const bill = page.getByRole("listitem").filter({ hasText: "YouTube" });
  await expect(bill).toContainText("Due");
  await page.goto("/spending");
  await page.getByLabel("Subcategory").selectOption({ label: "YouTube" });
  await page.getByLabel("Amount").fill("239");
  await page.getByRole("button", { name: "Log it" }).click();
  await expect(page.getByRole("status")).toHaveText("Saved.");
  await page.goto("/");
  await expect(bill).toContainText("Paid");
});

test("budget and spending download as spreadsheets", async ({ page }) => {
  await signIn(page, owner);
  await page.goto("/budget?year=2026");
  const [budget] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download 2026 budget (.xlsx)" }).click()]);
  expect(budget.suggestedFilename()).toBe("budget-2026.xlsx");
  const [sheet] = await readExcelFile(await budget.path());
  expect(sheet.data[0].slice(0, 4)).toEqual(["Type", "Category", "Subcategory", "Jan"]);
  const groceries = sheet.data.find((r) => r[2] === "Groceries")!;
  expect(groceries.slice(0, 5)).toEqual(["Expense", "Everyday", "Groceries", 8000, 8000]);
  expect(groceries[15]).toBe(16000);
  expect(sheet.data.find((r) => r[1] === "Wages" && r[2] === "All")![15]).toBe(60000);

  await page.goto("/spending?month=2026-12");
  const [month] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download Dec (.xlsx)" }).click()]);
  expect(month.suggestedFilename()).toBe("spending-2026-12.xlsx");
  const [tx] = await readExcelFile(await month.path());
  expect(tx.data[0]).toEqual(["Date", "Type", "Category", "Subcategory", "Amount", "Account", "Note", "Logged by"]);
  expect(tx.data.slice(1).map((r) => [r[2], r[3], r[4], r[7]])).toEqual([["Fun", "YouTube", 239, owner]]);
  const [year] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download 2026 (.xlsx)" }).click()]);
  expect(year.suggestedFilename()).toBe("spending-2026.xlsx");
});

test("quick add logs income to an account and an expense on a chosen date", async ({ page }) => {
  await signIn(page, owner);
  const quick = page.getByRole("button", { name: "+ Quick add" });
  const dialog = page.getByRole("dialog");

  await quick.click();
  await page.getByRole("menuitem", { name: "Income" }).click();
  await expect(dialog.getByRole("heading", { name: "Add income" })).toBeVisible();
  await expect(dialog.getByLabel("Date")).toHaveCount(0);
  await expect(dialog.getByLabel("Category", { exact: true }).locator("option")).toHaveText(["Choose a category", "Wages"]);
  await dialog.getByLabel("Account").selectOption({ label: "Cash" });
  await dialog.getByLabel("Category", { exact: true }).selectOption({ label: "Wages" });
  await expect(dialog.getByLabel("Subcategory")).toHaveValue(/.+/); // the only subcategory is picked for you
  await dialog.getByLabel("Amount").fill("abc");
  await dialog.getByRole("button", { name: "Add income" }).click();
  await expect(dialog.getByText("Pick a subcategory, a date and an amount.")).toBeVisible();
  await dialog.getByLabel("Amount").fill("1200");
  await dialog.getByRole("button", { name: "Add income" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText("Income added.")).toBeVisible();

  await quick.click();
  await page.getByRole("menuitem", { name: "Expense" }).click();
  await expect(dialog.getByLabel("Account")).toHaveCount(0);
  const today = await page.evaluate(() => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10));
  await expect(dialog.getByLabel("Date")).toHaveValue(today);
  await dialog.getByLabel("Category", { exact: true }).selectOption({ label: "Fun" });
  await dialog.getByLabel("Subcategory").selectOption({ label: "Video games" });
  await dialog.getByLabel("Amount").fill("450");
  await dialog.getByLabel("Date").fill("2026-03-05");
  await dialog.getByRole("button", { name: "Add expense" }).click();
  await expect(dialog).toBeHidden();

  await quick.click();
  await page.getByRole("menuitem", { name: "Expense" }).click();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();

  await page.goto(`/spending?month=${today.slice(0, 7)}`);
  await expect(page.getByTestId("tx").getByRole("row", { name: /Pat/ })).toContainText("Cash");
  await page.getByRole("button", { name: "Delete Pat ₱1,200.00" }).click();
  await page.goto("/spending?month=2026-03");
  await expect(page.getByTestId("tx")).toContainText("Video games");
  await page.getByRole("button", { name: "Delete Video games ₱450.00" }).click();
  await expect(page.getByText("Nothing logged for this month yet.")).toBeVisible();
});

test("categories can be set up from a spreadsheet", async ({ page }) => {
  await signIn(page, owner);
  await page.goto("/categories");
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download expense categories (.xlsx)" }).click()]);
  expect(file.suggestedFilename()).toBe("expense-categories.xlsx");
  const [sheet] = await readExcelFile(await file.path());
  expect(sheet.data[0]).toEqual(["Category", "Subcategory", "Due day"]);
  expect(sheet.data).toContainEqual(["Fun", "YouTube", 14]);
  expect(sheet.data).toContainEqual(["Everyday", "Groceries", null]);

  const upload = async (kind: string, rows: unknown[][]) => {
    const buffer = await writeXlsxFile(rows as never).toBuffer();
    await page.getByLabel(`Spreadsheet of ${kind} categories`).setInputFiles({ name: "cats.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer });
    await page.getByRole("button", { name: `Upload ${kind} categories` }).click();
  };
  await upload("expense", [["Category", "Subcategory", "Due day"], ["Fun", "YouTube", 15], [null, "Concerts", null], ["Home", "Electricity", null], [null, "Water", null]]);
  await expect(page.getByText("Added 4 categories and subcategories.")).toBeVisible();
  const home = cat(page, "Home");
  await open(home);
  await expect(home.getByLabel("Name of subcategory Water", { exact: true })).toBeVisible();
  await open(cat(page, "Fun"));
  await expect(cat(page, "Fun").getByLabel("Due day of YouTube", { exact: true })).toHaveValue("15");
  await expect(cat(page, "Fun").getByLabel("Name of subcategory Concerts", { exact: true })).toBeVisible();

  await upload("income", [["Name", "Amount"], ["Wages", 1]]);
  await expect(page.getByText("The first row must be the headings Category, Subcategory, Due day.", { exact: false })).toBeVisible();
  await upload("income", [["Category", "Subcategory", "Due day"], ["Bonus", "Year-end", null]]);
  await expect(page.getByTestId("income-categories").locator("summary")).toContainText([/^Wages/, /^Bonus/]);

  // put things back so later totals and bills are unchanged
  await upload("expense", [["Category", "Subcategory", "Due day"], ["Fun", "YouTube", 14]]);
  for (const name of ["Home", "Bonus"]) {
    await open(cat(page, name));
    await cat(page, name).getByRole("button", { name: `Delete category ${name}` }).click();
    await expect(cat(page, name)).toHaveCount(0);
  }
  await open(cat(page, "Fun"));
  await cat(page, "Fun").getByRole("button", { name: "Delete subcategory Concerts" }).click();
  await expect(cat(page, "Fun").getByLabel("Name of subcategory Concerts", { exact: true })).toHaveCount(0);
});

test("settings: accounts and household name", async ({ page }) => {
  await signIn(page, owner);
  await page.goto("/settings");

  await page.getByLabel("New account name").fill("Wallet");
  await page.getByLabel("New account opening balance").fill("500");
  await page.getByRole("button", { name: "Add account" }).click();
  await expect(page.getByText("Opening balances add up to the starting balance: ₱52,000.")).toBeVisible();
  await page.getByLabel("Wallet opening balance").fill("1000");
  await page.getByLabel("Wallet opening balance").press("Enter");
  await expect(page.getByText("starting balance: ₱52,500.")).toBeVisible();
  await page.getByRole("button", { name: "Delete account Wallet" }).click();
  await expect(page.getByText("starting balance: ₱51,500.")).toBeVisible();

  await page.getByLabel("Household name").fill("Test household renamed");
  await page.getByRole("button", { name: "Rename" }).click();
  await expect(page.locator("header")).toContainText("Test household renamed");
});

test("an invited partner shares the same budget but cannot manage members", async ({ page, browser }) => {
  await signIn(page, owner);
  await page.goto("/settings");
  await page.getByLabel("Email to add").fill(partner);
  await page.getByRole("button", { name: "Add member" }).click();
  await expect(page.getByTestId("members")).toContainText(`${partner} invited, not signed up yet`);

  const ctx = await browser.newContext();
  const p2 = await ctx.newPage();
  await signUp(p2, partner);
  await expect(p2).toHaveURL("http://127.0.0.1:3000/");
  await expect(p2.locator("header")).toContainText("Test household renamed");
  await p2.goto("/?year=2026");
  await expect(yearEnd(p2)).toHaveText("₱95,022"); // December YouTube bill logged, 239 more than its budget
  await p2.goto("/spending");
  await expect(p2.getByTestId("tx")).toContainText("YouTube");
  await p2.goto("/settings");
  await expect(p2.getByLabel("Email to add")).toHaveCount(0);

  await page.reload();
  await expect(page.getByTestId("members")).toContainText(`${partner} member`);
  await page.getByRole("button", { name: `Remove ${partner}` }).click();
  await expect(page.getByTestId("members")).not.toContainText(partner);
  await p2.goto("/");
  await expect(p2).toHaveURL(/\/welcome$/);
  await ctx.close();
});

test("another household sees none of this data, the public REST API is closed, and dark mode sticks", async ({ page, request }) => {
  await signUp(page, stranger);
  await expect(page).toHaveURL(/\/welcome$/);
  await page.getByPlaceholder("The Santos household").fill("Other household");
  await page.getByRole("button", { name: "Create household" }).click();
  await page.goto("/?year=2026");
  await expect(page.getByRole("heading", { name: "Nothing planned yet" })).toBeVisible();
  await page.goto("/spending?month=2026-12");
  await expect(page.getByText("YouTube")).toHaveCount(0);
  await page.goto("/settings");
  await expect(page.getByLabel("Alpha Bank opening balance")).toHaveCount(0);
  await page.goto("/categories");
  await expect(page.getByText("Fun")).toHaveCount(0);

  for (const table of ["Household", "Member", "Account", "Transaction", "Budget"]) {
    const res = await request.get(`http://127.0.0.1:54321/rest/v1/${table}?select=*`, { headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH" } });
    expect(res.ok() ? await res.json() : []).toEqual([]);
  }

  await page.getByRole("button", { name: "Dark mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");
  await page.getByRole("button", { name: "Light mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-mode", "light");

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
});
