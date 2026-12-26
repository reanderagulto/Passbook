"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/", "Overview"],
  ["/budget", "Budget"],
  ["/spending", "Spending"],
  ["/categories", "Categories"],
  ["/settings", "Settings"],
] as const;

export function Nav() {
  const path = usePathname();
  return (
    <nav className="relative mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 sm:px-6" aria-label="Main">
      {LINKS.map(([href, label]) => {
        const on = href === "/" ? path === "/" : path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined}
            className="tab">
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
