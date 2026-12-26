// Passbook mark (study 02, Highlighter): a ballpoint "P" over a highlighter stroke on a blue tile.
export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <rect x="2" y="2" width="60" height="60" rx="14" fill="var(--accent)" />
      <rect x="14" y="30" width="38" height="14" fill="var(--mark)" transform="rotate(-4 33 37)" />
      <path d="M25 47 L25 17 L37 17 C46.5 17 46.5 33 37 33 L25 33" fill="none" stroke="var(--accent-ink)" strokeWidth={6.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// "Pass" plain, "book" highlighted, like the active tab.
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-bold tracking-tight ${className}`}>
      Pass<span className="bg-[linear-gradient(transparent_58%,var(--hl)_58%,var(--hl)_92%,transparent_92%)] px-px">book</span>
    </span>
  );
}
