// Layout of the category spreadsheets users download, edit and upload.
export const HEADER = ["Category", "Subcategory", "Due day"];

export type SheetCategory = { name: string; items: { name: string; dueDay: number | null }[] };
type Cell = string | number | boolean | Date | null | undefined;

const text = (c: Cell) => (c == null ? "" : String(c).trim());

// Rows to categories. A blank Category cell continues the category above it, as people often type it.
export function parseCategorySheet(rows: Cell[][]): { cats: SheetCategory[] } | { error: string } {
  const [head, ...body] = rows;
  if (!head || HEADER.some((h, i) => text(head[i]).toLowerCase() !== h.toLowerCase()))
    return { error: `The first row must be the headings ${HEADER.join(", ")}. Download the spreadsheet to start from the right layout.` };
  if (body.length > 1000) return { error: "That spreadsheet has more than 1,000 rows." };

  const cats: SheetCategory[] = [];
  let current: SheetCategory | undefined;
  for (const [n, row] of body.entries()) {
    const line = n + 2;
    const [cat, sub, due] = [text(row[0]), text(row[1]), text(row[2])];
    if (!cat && !sub && !due) continue;
    if (cat.length > 120 || sub.length > 120) return { error: `Row ${line}: names can be at most 120 characters.` };
    if (cat) {
      current = cats.find((c) => c.name.toLowerCase() === cat.toLowerCase());
      if (!current) cats.push((current = { name: cat, items: [] }));
    }
    if (!current) return { error: `Row ${line}: add a category name.` };
    if (!sub) {
      if (due) return { error: `Row ${line}: a due day needs a subcategory.` };
      continue;
    }
    const dueDay = due ? Number(due) : null;
    if (dueDay !== null && !(Number.isInteger(dueDay) && dueDay >= 1 && dueDay <= 31)) return { error: `Row ${line}: due day must be a whole number from 1 to 31.` };
    const item = current.items.find((i) => i.name.toLowerCase() === sub.toLowerCase());
    if (item) item.dueDay = dueDay;
    else current.items.push({ name: sub, dueDay });
  }
  if (!cats.length) return { error: "That spreadsheet has no categories in it." };
  return { cats };
}
