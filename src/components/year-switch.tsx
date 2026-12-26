import Link from "next/link";

export function YearSwitch({ year, path }: { year: number; path: string }) {
  const a = "rounded px-2 py-1 text-ink-soft hover:bg-rule/50 hover:text-ink";
  return (
    <div className="flex items-center gap-1">
      <Link className={a} href={`${path}?year=${year - 1}`} aria-label={`Show ${year - 1}`}>‹</Link>
      <span className="text-2xl font-semibold">{year}</span>
      <Link className={a} href={`${path}?year=${year + 1}`} aria-label={`Show ${year + 1}`}>›</Link>
    </div>
  );
}
