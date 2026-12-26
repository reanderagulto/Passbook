"use client";
import { useActionState, useState } from "react";
import { signIn } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, undefined);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const verb = mode === "signin" ? "Sign in" : "Create account";
  return (
    <form action={action} className="flex w-full max-w-sm flex-col gap-4">
      <h2 className="text-2xl font-semibold">{verb}</h2>
      <input type="hidden" name="mode" value={mode} />
      <label className="flex flex-col gap-1 text-sm font-medium">
        Email
        <input name="email" type="email" autoComplete="email" required className="field" />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Password
        <input name="password" type="password" minLength={8} required autoComplete={mode === "signin" ? "current-password" : "new-password"} className="field" />
      </label>
      {state?.error && <p role="alert" className="text-sm text-stamp">{state.error}</p>}
      <button className="btn" disabled={pending}>{pending ? "Working…" : verb}</button>
      <button type="button" className="btn-quiet self-start" onClick={() => setMode(mode === "signin" ? "signup" : "signin")}>
        {mode === "signin" ? "New here? Create an account" : "Have an account? Sign in"}
      </button>
    </form>
  );
}
