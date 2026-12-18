import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { tools } from "@/lib/tools";

export default function Home() {
  return (
    <div className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 left-1/2 h-96 w-[48rem] -translate-x-1/2 rounded-full opacity-60 blur-3xl"
        style={{ background: "radial-gradient(closest-side, var(--color-accent-soft), transparent)" }}
      />
      <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-brand-dark">
            Free AI tools for the classroom
          </span>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl">
            One lesson, <span className="text-brand">start to finish</span>
          </h1>
          <p className="mt-4 text-lg text-muted">
            Plan the class, let students practice with a patient tutor, then give feedback on what they write. No sign-up needed.
          </p>
        </div>
        <ol className="mt-14 grid gap-5 md:grid-cols-3">
          {tools.map((t, i) => (
            <li key={t.href}>
              <Link
                href={t.href}
                className="group flex h-full flex-col rounded-3xl border border-line bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg motion-reduce:hover:translate-y-0"
              >
                <div className="flex items-center justify-between">
                  <span className={`grid size-12 place-items-center rounded-2xl ${t.tint}`}>
                    <t.icon className="size-6" aria-hidden />
                  </span>
                  <span className="rounded-full bg-paper px-2.5 py-1 text-xs font-extrabold uppercase tracking-wide text-muted">
                    {String(i + 1).padStart(2, "0")} · {t.step}
                  </span>
                </div>
                <h2 className="mt-5 text-xl font-extrabold">{t.name}</h2>
                <p className="mt-2 flex-1 text-muted">{t.description}</p>
                <span className="mt-6 flex items-center gap-1 text-sm font-bold text-brand">
                  Open tool
                  <ArrowRight className="size-4 transition group-hover:translate-x-1" aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
