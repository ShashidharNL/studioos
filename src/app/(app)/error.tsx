"use client";

import { Icon } from "@/components/icons";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="card mx-auto mt-12 max-w-md space-y-4 py-10 text-center">
      <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
        <Icon name="alert" className="size-6" />
      </span>
      <div>
        <p className="text-lg font-semibold text-slate-900">Something went wrong</p>
        <p className="mt-1 text-sm text-slate-500">Please check the internet and try again.</p>
      </div>
      <button type="button" className="btn-primary w-full" onClick={reset}>Try again</button>
    </div>
  );
}
