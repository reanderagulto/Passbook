"use client";

// Light/dark switch. With no choice saved, the page follows the device setting.
export function ModeToggle({ className = "" }: { className?: string }) {
  const flip = () => {
    const root = document.documentElement;
    const dark = root.dataset.mode ? root.dataset.mode === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    const next = dark ? "light" : "dark";
    root.dataset.mode = next;
    document.cookie = `mode=${next}; path=/; max-age=31536000; samesite=lax`;
  };
  return (
    <button type="button" onClick={flip} className={`rounded px-2 py-1 underline-offset-4 hover:underline ${className}`}>
      <span className="dark-label">Dark mode</span><span className="light-label">Light mode</span>
    </button>
  );
}
