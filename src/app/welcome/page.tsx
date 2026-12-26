import { redirect } from "next/navigation";
import { createHousehold, signOut } from "../actions";
import { currentMember } from "@/lib/auth";

export default async function Welcome() {
  const { user, member } = await currentMember();
  if (member) redirect("/");
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-8 p-8">
      <div>
        <h1 className="text-3xl font-semibold">Start a household</h1>
        <p className="mt-2 text-ink-soft">Name the budget you will share. You can invite your partner from Settings next.</p>
      </div>
      <form action={createHousehold} className="flex gap-2">
        <label className="sr-only" htmlFor="name">Household name</label>
        <input id="name" name="name" required maxLength={80} placeholder="The Santos household" className="field flex-1" />
        <button className="btn">Create household</button>
      </form>
      <p className="text-sm text-ink-soft">
        Joining someone else&apos;s budget? Ask them to add <strong>{user.email}</strong> in their Settings, then reload this page.
      </p>
      <form action={signOut}><button className="btn-quiet px-0">Sign out</button></form>
    </main>
  );
}
