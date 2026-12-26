# Builds tests/fixtures/sample-budget.xlsx: the template's layout with made-up numbers.
import datetime, openpyxl, sys
wb = openpyxl.Workbook()
s = wb.active; s.title = "Setup"
for i, (n, v) in enumerate([("Alpha Bank", 50000), ("Beta Savings", 20000), ("Cash on-hand", 1500)]):
    s.cell(13 + i, 2, n); s.cell(13 + i, 3, v)
s.cell(16, 2, "Starting balance:"); s.cell(16, 3, "=SUM(C13:C15)")
def sheet(title, cats):
    ws = wb.create_sheet(title); ws.cell(2, 3, title)
    for m in range(12): ws.cell(2, 4 + m, datetime.datetime(2016, m + 1, 1))
    r = 3
    for cat, items in cats:
        ws.cell(r, 1, cat); ws.cell(r, 3, "Monthly totals:"); r += 1
        for name, months in items:
            ws.cell(r, 3, name)
            for m, v in months.items(): ws.cell(r, 3 + m, v)
            r += 1
        r += 1
sheet("Income", [("Wages", [("Pat", {m: 30000 for m in range(1, 13)}), ("Sam", {m: 20000 for m in range(1, 13)}), ("  ", {})])])
sheet("Expenses", [
    ("Everyday", [("Groceries", {m: 8000 for m in range(1, 13)})]),
    ("Utilities", [("Power bill (9th)", {m: 2500 for m in range(1, 13)}), ("Water (28)", {1: 300})]),
])
wb.create_sheet("Summary"); wb.save(sys.argv[1])
