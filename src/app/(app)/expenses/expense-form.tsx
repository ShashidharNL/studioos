"use client";

import { useState, useTransition } from "react";
import { ErrorNote, SuccessNote } from "@/components/ui";
import { Icon } from "@/components/icons";
import type { PayMethod } from "@/lib/types";
import { addExpense, deleteExpense } from "./actions";

export function ExpenseForm({
  categories,
  branches,
  defaultBranch,
  canPickDate,
  today,
}: {
  categories: { name: string; icon: string }[];
  branches: { id: string; name: string }[];
  defaultBranch: string;
  canPickDate: boolean;
  today: string;
}) {
  const [branchId, setBranchId] = useState(defaultBranch);
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [method, setMethod] = useState<PayMethod>("cash");
  const [note, setNote] = useState("");
  const [day, setDay] = useState(today);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();

  function save() {
    setError("");
    setSaved(false);
    const value = Number(amount);
    if (!value || value <= 0) return setError("Enter the amount.");
    if (!category) return setError("Tap what the money was spent on.");
    start(async () => {
      const r = await addExpense({ branchId, category, amount: value, method, note, day });
      if (r.error) return setError(r.error);
      setAmount("");
      setCategory("");
      setNote("");
      setSaved(true);
    });
  }

  return (
    <section className="card space-y-4">
      <h2 className="card-title">Add expense</h2>

      {branches.length > 1 && (
        <div className="grid grid-cols-2 gap-2">
          {branches.map((b) => (
            <button key={b.id} type="button" className="pick text-sm" data-on={branchId === b.id} onClick={() => setBranchId(b.id)}>
              {b.name}
            </button>
          ))}
        </div>
      )}

      <div className="relative">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-xl font-medium text-slate-400">₹</span>
        <input
          className="input pl-9 text-2xl font-semibold tabular-nums"
          inputMode="decimal"
          placeholder="Amount"
          aria-label="Amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
        />
      </div>

      <div>
        <p className="label">Spent on</p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-3">
          {categories.map((c) => (
            <button
              key={c.name}
              type="button"
              className="pick min-h-16 flex-col gap-1 px-1 py-2 text-xs leading-tight"
              data-on={category === c.name}
              onClick={() => setCategory(c.name)}
            >
              <span className="text-lg">{c.icon}</span>
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="pick" data-on={method === "cash"} onClick={() => setMethod("cash")}>
          <Icon name="cash" className="size-[18px]" />Cash
        </button>
        <button type="button" className="pick" data-on={method === "upi"} onClick={() => setMethod("upi")}>
          <Icon name="smartphone" className="size-[18px]" />UPI
        </button>
      </div>

      <input className="input text-base" placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />

      {canPickDate && (
        <div>
          <label className="label" htmlFor="exp-day">Date</label>
          <input id="exp-day" type="date" className="input text-base" max={today} value={day} onChange={(e) => setDay(e.target.value)} />
        </div>
      )}

      {error && <ErrorNote text={error} />}
      {saved && <SuccessNote>Expense saved.</SuccessNote>}
      <button type="button" className="btn-primary w-full" disabled={pending} onClick={save}>
        {pending ? "Saving…" : "Save expense"}
      </button>
    </section>
  );
}

export function DeleteExpenseButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      aria-label="Delete expense"
      disabled={pending}
      className="icon-btn text-slate-400 hover:bg-rose-50 hover:text-rose-600"
      onClick={() => {
        if (!confirm("Delete this expense?")) return;
        start(async () => {
          const r = await deleteExpense(id);
          if (r.error) alert(r.error);
        });
      }}
    >
      {pending ? "…" : <Icon name="trash" className="size-4" />}
    </button>
  );
}
