"use client";
import { useRef, useState, useTransition } from "react";
import { reorderCategories } from "@/app/actions";

type Row = { id: string; name: string; content: React.ReactNode };

// Drag the handle with a mouse, finger or pen; the arrow buttons do the same from the keyboard.
export function SortableCategories({ rows }: { rows: Row[] }) {
  const [order, setOrder] = useState(rows.map((r) => r.id));
  const [dragging, setDragging] = useState<string | null>(null);
  const [, start] = useTransition();
  const before = useRef<string[]>([]);
  const byId = new Map(rows.map((r) => [r.id, r]));
  // Rows added or removed on the server since the last render.
  const ids = [...order.filter((id) => byId.has(id)), ...rows.map((r) => r.id).filter((id) => !order.includes(id))];

  const save = (next: string[]) => {
    setOrder(next);
    start(() => reorderCategories(next));
  };
  const move = (id: string, to: number) => {
    const next = ids.filter((x) => x !== id);
    next.splice(Math.max(0, Math.min(to, next.length)), 0, id);
    return next;
  };

  return (
    <ul className="flex flex-col gap-3">
      {ids.map((id, i) => {
        const r = byId.get(id)!;
        return (
          <li key={id} data-sort-id={id} className={`flex items-start gap-1 ${dragging === id ? "opacity-60" : ""}`}>
            <div className="flex flex-col items-center pt-2">
              <button
                type="button"
                aria-label={`Drag to reorder ${r.name}`}
                className="cursor-grab touch-none rounded px-1.5 py-1 text-ink-soft hover:bg-rule/50 active:cursor-grabbing"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  before.current = ids;
                  setDragging(id);
                }}
                onPointerMove={(e) => {
                  if (dragging !== id) return;
                  const over = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-sort-id]")?.dataset.sortId;
                  if (over && over !== id && ids.includes(over)) setOrder(move(id, ids.indexOf(over)));
                }}
                onPointerUp={() => {
                  setDragging(null);
                  if (ids.join() !== before.current.join()) save(ids);
                }}
                onPointerCancel={() => { setDragging(null); setOrder(before.current); }}
              >
                <svg width="14" height="20" viewBox="0 0 14 20" aria-hidden fill="currentColor">
                  {[4, 10, 16].flatMap((y) => [3, 11].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r={1.6} />))}
                </svg>
              </button>
              <button type="button" aria-label={`Move ${r.name} up`} disabled={i === 0} onClick={() => save(move(id, i - 1))} className="rounded px-1 text-xs text-ink-soft hover:text-ink disabled:opacity-30">▲</button>
              <button type="button" aria-label={`Move ${r.name} down`} disabled={i === ids.length - 1} onClick={() => save(move(id, i + 1))} className="rounded px-1 text-xs text-ink-soft hover:text-ink disabled:opacity-30">▼</button>
            </div>
            <div className="min-w-0 flex-1">{r.content}</div>
          </li>
        );
      })}
    </ul>
  );
}
