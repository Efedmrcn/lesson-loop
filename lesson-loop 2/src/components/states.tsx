import { AlertCircle, type LucideIcon } from "lucide-react";

export function EmptyState({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) {
  return (
    <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white/60 p-8 text-center">
      <Icon className="size-10 text-brand" aria-hidden />
      <h2 className="mt-4 text-lg font-bold">{title}</h2>
      <p className="mt-1 max-w-sm text-muted">{text}</p>
    </div>
  );
}

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" className="min-h-72 space-y-4 rounded-2xl border border-line bg-white p-6">
      <p className="text-sm font-bold text-muted">{label}</p>
      {["w-2/3", "w-full", "w-5/6", "w-full", "w-1/2"].map((w, i) => (
        <div key={i} className={`h-4 animate-pulse rounded-full bg-line motion-reduce:animate-none ${w}`} />
      ))}
    </div>
  );
}

export function ErrorState({
  message = "Something went wrong on our side. Please try again.",
  onRetry,
}: { message?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
      <AlertCircle className="size-10 text-rose-700" aria-hidden />
      <p className="mt-4 max-w-sm font-semibold text-rose-900">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-4 rounded-full bg-brand px-5 py-2 text-sm font-bold text-white hover:bg-brand-dark">
          Try again
        </button>
      )}
    </div>
  );
}
