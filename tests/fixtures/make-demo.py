# Builds tests/fixtures/demo-budget.xlsx: a fuller made-up household for demos and screenshots.
import datetime, openpyxl, random, sys
random.seed(7)
wb = openpyxl.Workbook(); s = wb.active; s.title = "Setup"
for i, (n, v) in enumerate([("Metro Savings", 82000), ("City Bank", 46500), ("Payroll account", 21000), ("Cash on-hand", 3500)]):
    s.cell(13 + i, 2, n); s.cell(13 + i, 3, v)
every = lambda v: {m: v for m in range(1, 13)}
def wobble(v): return {m: round(v * random.uniform(0.85, 1.2), -1) for m in range(1, 13)}
def sheet(title, cats):
    ws = wb.create_sheet(title); r = 3
    for cat, items in cats:
        ws.cell(r, 1, cat); ws.cell(r, 3, "Monthly totals:"); r += 1
        for name, months in items:
            ws.cell(r, 3, name); [ws.cell(r, 3 + m, v) for m, v in months.items()]; r += 1
        r += 1
sheet("Income", [("Wages", [("Alex", every(38000)), ("Bea", every(31000)), ("Bonus", {12: 38000})]), ("Other", [("Interest income", every(150))])])
sheet("Expenses", [
    ("Home", [("Rent (5th)", every(18000)), ("Furnishings", {3: 6500, 9: 4200})]),
    ("Everyday", [("Groceries", wobble(9500)), ("Allowance (Alex)", every(2000)), ("Allowance (Bea)", every(2000))]),
    ("Utilities", [("Electricity (9th)", wobble(3200)), ("Water (28th)", every(420)), ("Internet (12th)", every(1699)), ("Mobile plan (13th)", every(599))]),
    ("Car / Transpo", [("Fuel", every(4000)), ("Maintenance", {4: 5200, 10: 5200})]),
    ("Dine-out", [("Date night", every(2500)), ("Family", wobble(1800))]),
    ("Entertainment", [("Music streaming (14th)", every(239)), ("Cloud storage (15th)", every(149))]),
    ("Gifts", [("Family birthdays", {2: 3000, 6: 2500, 11: 3000}), ("Christmas", {12: 18000})]),
    ("Vacation", [("Province trip", {4: 22000, 12: 15000})]),
    ("Insurance/Investments", [("Health", every(2100)), ("Mutual fund", every(5000))]),
])
wb.save(sys.argv[1])
