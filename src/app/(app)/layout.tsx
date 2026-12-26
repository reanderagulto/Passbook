import { LogoMark, Wordmark } from "@/components/logo";
import { ModeToggle } from "@/components/mode-toggle";
import { requireHousehold } from "@/lib/auth";
import { categoriesWithItems } from "@/lib/data";
import { db } from "@/lib/db";
import { signOut } from "../actions";
import { Nav } from "./nav";
import { QuickAdd } from "./quick-add";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { member, user, householdId } = await requireHousehold();
  const [cats, accounts] = await Promise.all([
    categoriesWithItems(householdId),
    db.account.findMany({ where: { householdId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  return (
    <div className="min-h-screen">
      <header className="band">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-4 px-4 pt-8 sm:px-6">
          <div className="flex items-center gap-3 pb-4">
            <LogoMark className="size-12 shrink-0" />
            <div>
              <p className="text-sm"><Wordmark /></p>
              <p className="display text-3xl font-bold">{member.household.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 pb-4 text-sm text-ink-soft">
            <QuickAdd accounts={accounts} cats={cats.map((c) => ({ id: c.id, name: c.name, kind: c.kind, items: c.items.map((i) => ({ id: i.id, name: i.name })) }))} />
            <span className="hidden max-w-56 truncate sm:inline">{user.email}</span>
            <ModeToggle />
            <form action={signOut}><button className="rounded px-2 py-1 underline-offset-4 hover:underline">Sign out</button></form>
          </div>
        </div>
        <Nav />
      </header>
      <main className="sheet mx-auto w-full max-w-6xl py-8 pr-4 sm:pr-6">{children}</main>
    </div>
  );
}
