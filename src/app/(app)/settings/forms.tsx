"use client";
import { useActionState } from "react";
import { inviteMember } from "@/app/actions";

const msg = (s: { error?: string; ok?: string } | undefined) =>
  s && <p role="status" className={`text-sm ${s.error ? "text-stamp" : "text-income"}`}>{s.error ?? s.ok}</p>;

export function InviteForm() {
  const [state, action, pending] = useActionState(inviteMember, undefined);
  return (
    <form action={action} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <label className="sr-only" htmlFor="invite">Email to add</label>
        <input id="invite" name="email" type="email" required placeholder="partner@example.com" className="field flex-1" />
        <button className="btn" disabled={pending}>Add member</button>
      </div>
      {msg(state)}
    </form>
  );
}
