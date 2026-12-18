import type { Metadata } from "next";
import "@fontsource-variable/nunito";
import "./globals.css";
import { Header } from "@/components/header";

export const metadata: Metadata = {
  title: "Lesson Loop | AI tools for the classroom",
  description: "Plan a lesson, let students practice it, and grade what they write.",
};

export const viewport = { themeColor: "#fbf6ec" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <footer className="px-4 py-6 text-center text-xs text-muted print:hidden">
          AI can make mistakes, so please review its output. Don&apos;t enter real student names or personal details.
        </footer>
      </body>
    </html>
  );
}
