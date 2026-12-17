"use client";

import { ErrorState } from "@/components/states";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6"><ErrorState onRetry={reset} /></div>;
}
