import { tools } from "@/lib/tools";
import { EmptyState } from "./states";

export function ToolPage({ href }: { href: string }) {
  const t = tools.find((t) => t.href === href)!;
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-sm font-bold text-brand">{t.audience}</p>
      <h1 className="mt-1 text-3xl font-extrabold">{t.name}</h1>
      <p className="mt-2 max-w-2xl text-muted">{t.description}</p>
      <div className="mt-8">
        <EmptyState icon={t.icon} title="This tool is on its way" text="We're still building it. Check back soon." />
      </div>
    </div>
  );
}
