"use client";

import { useActionState } from "react";
import Link from "next/link";
import { createStudio } from "./actions";
import { USERNAME_HELP } from "@/lib/validate";

export function SetupForm() {
  const [state, action, pending] = useActionState(createStudio, null);

  if (state?.ok) {
    return (
      <div className="mt-6 space-y-4">
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">{state.message}</p>
        <Link href="/login" className="btn-primary w-full">Go to login</Link>
      </div>
    );
  }

  return (
    <form action={action} className="mt-6 space-y-4">
      <Field label="Setup password" name="secret" type="password" required />
      <hr className="border-slate-200" />
      <Field label="Studio / business name" name="studio_name" placeholder="The Ultimate Solutions" required />
      <Field label="Studio phone" name="studio_phone" inputMode="tel" placeholder="8722636118" />
      <Field label="Address" name="studio_address" placeholder="Main Road, Laxmeshwar" />
      <div>
        <label className="label" htmlFor="branches">Shop names (one per line)</label>
        <textarea
          id="branches"
          name="branches"
          rows={3}
          className="input"
          placeholder={"Ultimate Studio18\nThe Royal Studio"}
        />
        <p className="mt-1 text-xs text-slate-500">Leave empty if there is only one shop.</p>
      </div>
      <hr className="border-slate-200" />
      <Field label="Owner name" name="owner_name" placeholder="Mahantesh" required />
      <Field label="Owner username" name="username" placeholder="mahantesh" autoCapitalize="none" required help={USERNAME_HELP} />
      <Field label="Owner password" name="password" type="text" placeholder="at least 6 letters" required />
      {state && !state.ok && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-medium text-rose-700">{state.error}</p>
      )}
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "Creating…" : "Create studio"}
      </button>
    </form>
  );
}

function Field({ label, name, help, ...rest }: { label: string; name: string; help?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input id={name} name={name} className="input" {...rest} />
      {help && <p className="mt-1 text-xs text-slate-500">{help}</p>}
    </div>
  );
}
