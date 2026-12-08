import { Logo } from "@/components/icons";
import { SetupForm } from "./setup-form";

export const metadata = { title: "New studio setup · StudioOS" };

export default function SetupPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-canvas px-4 py-10">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_30rem_at_50%_-10%,var(--color-brand-100),transparent)]" />
      <div className="relative mx-auto max-w-lg">
        <div className="mb-6 flex items-center gap-3">
          <Logo className="size-10" />
          <span className="text-lg font-semibold tracking-tight text-slate-900">StudioOS</span>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-lift)] sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Add a new studio</h1>
          <p className="mt-1 text-sm text-slate-500">
            For the StudioOS seller only. This creates the studio, its shops, the owner login and a starter price list.
          </p>
          <SetupForm />
        </div>
      </div>
    </main>
  );
}
