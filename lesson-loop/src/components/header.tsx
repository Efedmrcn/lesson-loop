"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { tools } from "@/lib/tools";

export function Header() {
  const path = usePathname();
  return (
    <header className="border-b border-line bg-white print:hidden">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Link href="/" className="flex items-center gap-2 text-lg font-extrabold">
          <span className="grid size-8 place-items-center rounded-2xl bg-brand text-white">L</span>
          Lesson Loop
        </Link>
        <nav aria-label="Tools" className="grid grid-cols-3 gap-1 sm:flex">
          {tools.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={path === t.href ? "page" : undefined}
              className={`flex items-center justify-center gap-2 rounded-full px-2 py-2 text-sm font-bold transition sm:px-4 ${
                path === t.href ? "bg-brand text-white" : "text-muted hover:bg-paper hover:text-ink"
              }`}
            >
              <t.icon className="hidden size-4 sm:block" aria-hidden />
              {t.step}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
