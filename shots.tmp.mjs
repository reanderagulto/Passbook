import { chromium } from "playwright";
const [out, base] = [process.argv[2], "http://127.0.0.1:3000"];
const PW = "demo-password-1", run = Date.now(), email = `demo${run}@example.com`, fresh = `new${run}@example.com`;
const b = await chromium.launch();
async function page(theme, w = 1440, h = 900) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await ctx.addCookies([{ name: "mode", value: theme, url: base }]);
  return ctx.newPage();
}
async function signIn(p, e) {
  await p.goto(base + "/login"); await p.getByLabel("Email").fill(e); await p.getByLabel("Password").fill(PW);
  await p.getByRole("button", { name: "Sign in" }).click(); await p.waitForURL((u) => !u.pathname.startsWith("/login"));
}
async function signUp(p, e) {
  await p.goto(base + "/login"); await p.getByRole("button", { name: "New here? Create an account" }).click();
  await p.getByLabel("Email").fill(e); await p.getByLabel("Password").fill(PW);
  await p.getByRole("button", { name: "Create account" }).click(); await p.waitForURL(/welcome/);
}
// Seed one made-up household.
{
  const f = await page("light"); await signUp(f, fresh); await f.context().close();
  const p = await page("light");
  await signUp(p, email);
  await p.getByPlaceholder("The Santos household").fill("Reyes household");
  await p.getByRole("button", { name: "Create household" }).click(); await p.waitForURL(/settings/);
  await p.getByLabel("Workbook (.xlsx)").setInputFiles("tests/fixtures/demo-budget.xlsx");
  await p.getByLabel("Budget year").fill("2026"); await p.getByRole("button", { name: "Import" }).click();
  await p.getByText(/Imported/).waitFor();
  await p.getByLabel("Email to add").fill(`bea${run}@example.com`); await p.getByRole("button", { name: "Add member" }).click();
  await p.getByText("invited, not signed up yet").waitFor();
  await p.goto(base + "/spending?month=2026-12");
  const rows = [["2026-12-02", "Groceries", "2860", "Palengke"], ["2026-12-05", "Rent (5th)", "18000", ""], ["2026-12-09", "Electricity (9th)", "3480", "Higher, aircon"], ["2026-12-12", "Internet (12th)", "1699", ""], ["2026-12-13", "Christmas", "7450", "Noche buena"], ["2026-12-15", "Bonus", "38000", "13th month"], ["2026-12-19", "Groceries", "3120", ""], ["2026-12-20", "Date night", "1980", ""]];
  for (const [i, [d, item, amt, note]] of rows.entries()) {
    await p.getByLabel("Date", { exact: true }).fill(d); await p.getByLabel("Item").selectOption({ label: item });
    await p.getByLabel("Amount").fill(amt); await p.getByLabel("Note").fill(note);
    await p.getByLabel("Paid from").selectOption({ label: "City Bank" });
    await p.getByRole("button", { name: "Log it" }).click();
    await p.locator("[data-testid=tx] tbody tr").nth(i).waitFor();
  }
  await p.context().close();
}
for (const t of ["light", "dark"]) {
  const p = await page(t);
  await p.goto(base + "/login"); await p.screenshot({ path: `${out}/${t}-1-sign-in.png` });
  await signIn(p, fresh); await p.screenshot({ path: `${out}/${t}-2-welcome.png` });
  await p.context().clearCookies(); await p.context().addCookies([{ name: "mode", value: t, url: base }]);
  await signIn(p, email);
  await p.goto(base + "/?year=2026"); await p.screenshot({ path: `${out}/${t}-3-overview.png`, fullPage: true });
  await p.locator("figure").first().locator("svg rect[fill=transparent]").nth(11).hover();
  await p.screenshot({ path: `${out}/${t}-3b-overview-hover.png` });
  await p.goto(base + "/budget?year=2026"); await p.screenshot({ path: `${out}/${t}-4-budget.png` });
  await p.goto(base + "/spending?month=2026-12"); await p.screenshot({ path: `${out}/${t}-5-spending.png`, fullPage: true });
  await p.goto(base + "/settings"); await p.locator("details").nth(4).locator("summary").click();
  await p.screenshot({ path: `${out}/${t}-6-settings.png`, fullPage: true });
  const m = await page(t, 390, 844); await m.context().addCookies(await p.context().cookies());
  await m.goto(base + "/?year=2026"); await m.screenshot({ path: `${out}/${t}-7-overview-phone.png`, fullPage: true });
  await m.context().close(); await p.context().close();
}
await b.close();
