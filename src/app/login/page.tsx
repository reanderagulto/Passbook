import { HeroArt } from "@/components/hero-art";
import { ModeToggle } from "@/components/mode-toggle";
import { LoginForm } from "./form";

export default function LoginPage() {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.2fr_1fr]">
      <section className="relative flex flex-col justify-end overflow-hidden band p-8 sm:p-14">
        <HeroArt />
        <div className="relative max-w-xl">
          <p className="text-lg font-semibold">Passbook</p>
          <h1 className="display mt-6 text-5xl leading-[1.05] font-bold tracking-tight sm:text-6xl">Your household&apos;s year, one page at a time.</h1>
          <p className="mt-6 max-w-md text-lg opacity-80">Plan each month together, log what you spend each week, and see the balance you will carry into December.</p>
        </div>
      </section>
      <section className="relative flex items-center justify-center bg-leaf p-8">
        <ModeToggle className="absolute top-4 right-4 text-sm text-ink-soft" />
        <LoginForm />
      </section>
    </main>
  );
}
