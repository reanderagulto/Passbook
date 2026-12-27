"use client";

// Shown instead of a blank crash when a page fails on the server. The reference matches the digest in the server logs.
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <h1 className="text-2xl font-semibold">Something went wrong loading this page</h1>
      <p className="text-ink-soft">Your last change may not have saved. Try again, and if it keeps happening, share this reference: <code>{error.digest ?? "none"}</code></p>
      <button className="btn" onClick={reset}>Try again</button>
    </div>
  );
}
