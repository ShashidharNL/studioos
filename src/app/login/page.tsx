import { Logo } from "@/components/icons";
import { LoginForm } from "./login-form";

export const metadata = { title: "Login · StudioOS" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { blocked } = await searchParams;
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-canvas p-4">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_30rem_at_50%_-10%,var(--color-brand-100),transparent)]" />
      <div className="relative w-full max-w-sm">
        <div className="mb-8 text-center">
          <Logo className="mx-auto mb-4 size-12" />
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Welcome back</h1>
          <p className="mt-1 text-sm text-slate-500">Log in to your studio on StudioOS</p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-lift)] sm:p-8">
          {blocked && (
            <p className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-center text-sm font-medium text-rose-700">
              Your account is turned off. Please ask the owner.
            </p>
          )}
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
