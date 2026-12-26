import type { Metadata } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });

export const metadata: Metadata = { title: "Passbook household budget", description: "Plan the year and track what you spend, together." };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const mode = (await cookies()).get("mode")?.value;
  return (
    <html lang="en" data-mode={mode === "dark" || mode === "light" ? mode : undefined} className={`${bricolage.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
