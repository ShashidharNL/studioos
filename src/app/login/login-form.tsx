"use client";

import { useActionState, useState } from "react";
import { login } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, null);
  const [show, setShow] = useState(false);

  return (
    <form action={action} className="space-y-5">
      <div>
        <label className="label" htmlFor="username">Username</label>
        <input
          id="username"
          name="username"
          className="input"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          placeholder="e.g. ravi"
          required
        />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={show ? "text" : "password"}
            className="input pr-20"
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2.5 py-1 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            {show ? "Hide" : "Show"}
          </button>
        </div>
      </div>
      {state && !state.ok && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-center text-sm font-medium text-rose-700">{state.error}</p>
      )}
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "Please wait…" : "Login"}
      </button>
    </form>
  );
}
