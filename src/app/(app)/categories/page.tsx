import { deleteCategory, deleteItem, saveCategory, saveItem } from "@/app/actions";
import { requireHousehold } from "@/lib/auth";
import { db } from "@/lib/db";
import { SheetTools } from "./import-form";
import { SortableCategories } from "./sortable";

const KINDS = [
  { kind: "EXPENSE", title: "Expense categories", example: "Entertainment" },
  { kind: "INCOME", title: "Income categories", example: "Wages" },
] as const;

// Delete is offered only when nothing is logged against it, so no spending is lost.
function Del({ action, id, label, used }: { action: (f: FormData) => Promise<void>; id: string; label: string; used: number }) {
  if (used) return <span className="px-2 text-sm text-ink-soft" title="Delete its logged entries in Spending first">{used} logged</span>;
  return <form action={action}><input type="hidden" name="id" value={id} /><button className="btn-quiet" aria-label={label}>Delete</button></form>;
}

export default async function CategoriesPage() {
  const { householdId } = await requireHousehold();
  const cats = await db.category.findMany({
    where: { householdId },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { items: { orderBy: [{ sortOrder: "asc" }, { name: "asc" }], include: { _count: { select: { transactions: true } } } } },
  });

  return (
    <div className="flex flex-col gap-10">
      <div>
        <h1 className="text-3xl font-semibold">Categories</h1>
        <p className="mt-1 max-w-2xl text-ink-soft">Group your budget your way. Each category holds subcategories, such as YouTube or Games under Entertainment; the budget, spending and overview all follow what you set here.</p>
      </div>
      {KINDS.map(({ kind, title, example }) => {
        const list = cats.filter((c) => c.kind === kind);
        return (
          <section key={kind} className="flex flex-col gap-3" data-testid={`${kind.toLowerCase()}-categories`}>
            <h2 className="text-xl font-semibold">{title}</h2>
            {!list.length && <p className="text-sm text-ink-soft">None yet. Add one below.</p>}
            <SortableCategories rows={list.map((c) => {
              const used = c.items.reduce((n, i) => n + i._count.transactions, 0);
              return { id: c.id, name: c.name, content: (
                <details className="rounded-md border border-rule bg-leaf px-4 py-2">
                  <summary className="cursor-pointer py-1 font-semibold">
                    {c.name} <span className="font-normal text-ink-soft">{c.items.length} {c.items.length === 1 ? "subcategory" : "subcategories"}</span>
                  </summary>
                  <div className="mt-2 flex flex-wrap items-center gap-2 border-b border-rule pb-3">
                    <form action={saveCategory} className="flex flex-1 flex-wrap gap-2">
                      <input type="hidden" name="id" value={c.id} />
                      <input name="name" defaultValue={c.name} required maxLength={120} aria-label={`Name of category ${c.name}`} className="field min-w-0 flex-1" />
                      <select name="kind" defaultValue={c.kind} aria-label={`Type of category ${c.name}`} className="field">
                        <option value="EXPENSE">Expense</option><option value="INCOME">Income</option>
                      </select>
                      <button className="btn-quiet">Save category</button>
                    </form>
                    <Del action={deleteCategory} id={c.id} label={`Delete category ${c.name}`} used={used} />
                  </div>
                  <ul className="divide-y divide-rule text-sm">
                    {c.items.map((i) => (
                      <li key={i.id} className="flex flex-wrap items-center gap-2 py-1.5 pl-4">
                        <form action={saveItem} className="flex flex-1 flex-wrap gap-2">
                          <input type="hidden" name="id" value={i.id} />
                          <input name="name" defaultValue={i.name} required maxLength={120} aria-label={`Name of subcategory ${i.name}`} className="field min-w-0 flex-1 py-1" />
                          <input name="dueDay" type="number" min={1} max={31} defaultValue={i.dueDay ?? ""} placeholder="Due day" aria-label={`Due day of ${i.name}`} className="field w-28 py-1" />
                          <button className="btn-quiet">Save</button>
                        </form>
                        <Del action={deleteItem} id={i.id} label={`Delete subcategory ${i.name}`} used={i._count.transactions} />
                      </li>
                    ))}
                  </ul>
                  <form action={saveItem} className="mt-2 flex flex-wrap gap-2 pb-2 pl-4">
                    <input type="hidden" name="categoryId" value={c.id} />
                    <input name="name" required maxLength={120} placeholder="New subcategory" aria-label={`New subcategory in ${c.name}`} className="field min-w-0 flex-1" />
                    <input name="dueDay" type="number" min={1} max={31} placeholder="Due day" aria-label={`Due day for new subcategory in ${c.name}`} className="field w-28" />
                    <button className="btn">Add subcategory</button>
                  </form>
                </details>
              ) };
            })} />
            <form action={saveCategory} className="flex flex-wrap gap-2">
              <input type="hidden" name="kind" value={kind} />
              <input name="name" required maxLength={120} placeholder={`New category, such as ${example}`} aria-label={`New ${kind === "INCOME" ? "income" : "expense"} category`} className="field min-w-0 flex-1" />
              <button className="btn">Add category</button>
            </form>
            <SheetTools kind={kind} />
          </section>
        );
      })}
      <p className="text-sm text-ink-soft">Drag a category by its handle, or use the arrows, to change its order everywhere in the app. A due day marks a subcategory as a bill, so it shows under Bills due on the overview.</p>
    </div>
  );
}
