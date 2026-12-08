"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { cleanPhone, money } from "@/lib/format";
import type { PayMethod, Service } from "@/lib/types";
import { ErrorNote } from "@/components/ui";
import { Icon } from "@/components/icons";
import { createBill, findCustomer } from "./actions";

type Item = { key: number; name: string; qty: number; price: number; custom: boolean };
type PaidMode = "full" | "part" | "none";

export function NewBillForm({
  services,
  branches,
  defaultBranch,
  today,
  tomorrow,
}: {
  services: Service[];
  branches: { id: string; name: string }[];
  defaultBranch: string;
  today: string;
  tomorrow: string;
}) {
  const [branchId, setBranchId] = useState(defaultBranch);
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [lookup, setLookup] = useState<{ phone: string; name: string; due: number } | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [showDiscount, setShowDiscount] = useState(false);
  const [discount, setDiscount] = useState("");
  const [paidMode, setPaidMode] = useState<PaidMode>("full");
  const [partPaid, setPartPaid] = useState("");
  const [method, setMethod] = useState<PayMethod>("cash");
  const [givenNow, setGivenNow] = useState<boolean | null>(null);
  const [dueDate, setDueDate] = useState(tomorrow);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, startSaving] = useTransition();
  const nextKey = useRef(1);

  // Look up old customer when 10 digits are typed.
  const digits = cleanPhone(phone);
  useEffect(() => {
    if (digits.length !== 10) return;
    let stale = false;
    findCustomer(digits).then((c) => {
      if (stale || !c) return;
      setLookup({ phone: digits, name: c.name, due: c.due });
      setName((current) => current || c.name);
    });
    return () => {
      stale = true;
    };
  }, [digits]);
  const known = lookup?.phone === digits ? lookup : null;

  const subtotal = useMemo(() => items.reduce((s, i) => s + i.qty * (Number(i.price) || 0), 0), [items]);
  const discountValue = Math.min(Number(discount) || 0, subtotal);
  const total = subtotal - discountValue;
  const paid = paidMode === "full" ? total : paidMode === "none" ? 0 : Math.min(Number(partPaid) || 0, total);
  const balance = total - paid;

  function addService(s: Service) {
    setItems((list) => {
      const found = list.find((i) => !i.custom && i.name === s.name);
      if (found) return list.map((i) => (i === found ? { ...i, qty: i.qty + 1 } : i));
      return [...list, { key: nextKey.current++, name: s.name, qty: 1, price: Number(s.price), custom: false }];
    });
  }
  function addCustom() {
    setItems((list) => [...list, { key: nextKey.current++, name: "", qty: 1, price: 0, custom: true }]);
  }
  function update(key: number, patch: Partial<Item>) {
    setItems((list) => list.map((i) => (i.key === key ? { ...i, ...patch } : i)));
  }
  function remove(key: number) {
    setItems((list) => list.filter((i) => i.key !== key));
  }

  function save() {
    setError("");
    if (digits.length !== 10) return setError("Please enter a 10 digit mobile number.");
    if (!name.trim()) return setError("Please enter customer name.");
    if (items.length === 0) return setError("Please add at least one item.");
    if (items.some((i) => !i.name.trim())) return setError("Please write the name of every item.");
    if (paidMode === "part" && (Number(partPaid) || 0) <= 0) return setError("Enter how much the customer paid.");
    if (givenNow === null) return setError("Did the customer take the item now? Please choose.");

    startSaving(async () => {
      const result = await createBill({
        branchId,
        name: name.trim(),
        phone: digits,
        items: items.map((i) => ({ name: i.name.trim(), qty: i.qty, price: Number(i.price) || 0 })),
        discount: discountValue,
        paid,
        method,
        givenNow,
        dueDate: givenNow ? null : dueDate,
        note,
      });
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
      <div className="space-y-5">
        {branches.length > 1 && (
          <section className="card">
            <p className="label">Shop</p>
            <div className="grid grid-cols-2 gap-2">
              {branches.map((b) => (
                <button key={b.id} type="button" className="pick" data-on={branchId === b.id} onClick={() => setBranchId(b.id)}>
                  <Icon name="store" className="size-4" />{b.name}
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="card space-y-4">
          <Step n={1} title="Customer" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="phone">Mobile number</label>
              <input
                id="phone"
                className="input tracking-wider tabular-nums"
                inputMode="numeric"
                autoComplete="off"
                placeholder="10 digit number"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/[^\d+ ]/g, "").slice(0, 15))}
              />
            </div>
            <div>
              <label className="label" htmlFor="name">Customer name</label>
              <input id="name" className="input" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
          </div>
          {known && (
            <p
              className={`flex items-center gap-2 rounded-xl border p-3 text-sm font-medium ${
                known.due > 0 ? "border-rose-200 bg-rose-50 text-rose-700" : "border-emerald-200 bg-emerald-50 text-emerald-800"
              }`}
            >
              <Icon name={known.due > 0 ? "alert" : "checkCircle"} className="size-4" />
              {known.due > 0 ? `Old customer. Still has to pay ${money(known.due)} from earlier bills.` : "Old customer. Nothing pending."}
            </p>
          )}
        </section>

        <section className="card space-y-4">
          <div>
            <Step n={2} title="What did they order?" />
            <p className="mt-1 pl-9 text-sm text-slate-500">Tap an item to add it. Tap again to add one more.</p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {services.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => addService(s)}
                className="group rounded-xl border border-slate-200 bg-white p-3 text-left shadow-xs transition hover:border-brand-300 hover:bg-brand-50/40 active:scale-[0.98]"
              >
                <span className="block text-sm font-medium leading-snug text-slate-800">{s.name}</span>
                <span className="mt-0.5 block text-sm font-semibold text-brand-600 tabular-nums">{money(s.price)}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={addCustom}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-brand-300 bg-brand-50/40 p-3 text-sm font-medium text-brand-700 transition hover:border-brand-500 hover:bg-brand-50"
            >
              <Icon name="pencil" className="size-4" />Other item
            </button>
          </div>

          {items.length > 0 && (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/50">
              {items.map((i) => (
                <li key={i.key} className="space-y-2.5 p-3">
                  <div className="flex items-center gap-2">
                    {i.custom ? (
                      <input
                        className="input py-2 text-base"
                        placeholder="Item name"
                        value={i.name}
                        onChange={(e) => update(i.key, { name: e.target.value })}
                        autoFocus
                      />
                    ) : (
                      <p className="flex-1 font-medium text-slate-900">{i.name}</p>
                    )}
                    <button type="button" aria-label="Remove item" onClick={() => remove(i.key)} className="icon-btn hover:bg-rose-50 hover:text-rose-600">
                      <Icon name="x" className="size-[18px]" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center overflow-hidden rounded-xl border border-slate-300 bg-white shadow-xs">
                      <button type="button" className="px-3 py-2 text-lg font-medium text-slate-600 hover:bg-slate-50" onClick={() => update(i.key, { qty: Math.max(1, i.qty - 1) })}>
                        −
                      </button>
                      <input
                        aria-label="Quantity"
                        className="w-10 text-center text-base font-semibold tabular-nums outline-none"
                        inputMode="numeric"
                        value={i.qty}
                        onChange={(e) => update(i.key, { qty: Math.max(1, Number(e.target.value.replace(/\D/g, "")) || 1) })}
                      />
                      <button type="button" className="px-3 py-2 text-lg font-medium text-slate-600 hover:bg-slate-50" onClick={() => update(i.key, { qty: i.qty + 1 })}>
                        +
                      </button>
                    </div>
                    <span className="text-slate-400">×</span>
                    <div className="relative w-28">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">₹</span>
                      <input
                        aria-label="Price"
                        className="input py-2 pl-7 text-base tabular-nums"
                        inputMode="decimal"
                        value={i.price === 0 && i.custom ? "" : String(i.price)}
                        placeholder="Price"
                        onChange={(e) => update(i.key, { price: Number(e.target.value.replace(/[^\d.]/g, "")) || 0 })}
                      />
                    </div>
                    <span className="ml-auto font-semibold tabular-nums text-slate-900">{money(i.qty * i.price)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card space-y-4">
          <Step n={3} title="Did the customer take it now?" />
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="pick" data-on={givenNow === true} onClick={() => setGivenNow(true)}>
              <Icon name="package" className="size-[18px]" />Yes, given now
            </button>
            <button type="button" className="pick" data-on={givenNow === false} onClick={() => setGivenNow(false)}>
              <Icon name="wrench" className="size-[18px]" />No, give later
            </button>
          </div>
          {givenNow === false && (
            <div>
              <p className="label">Ready by</p>
              <div className="grid grid-cols-3 gap-2">
                <button type="button" className="pick" data-on={dueDate === today} onClick={() => setDueDate(today)}>Today</button>
                <button type="button" className="pick" data-on={dueDate === tomorrow} onClick={() => setDueDate(tomorrow)}>Tomorrow</button>
                <input
                  type="date"
                  aria-label="Pick date"
                  min={today}
                  className="input py-2 text-sm"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            </div>
          )}
          <div>
            <label className="label" htmlFor="note">Note <span className="font-normal text-slate-400">(optional)</span></label>
            <input id="note" className="input text-base" placeholder="e.g. frame colour black, 2 copies extra" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
        </section>
      </div>

      {/* Money box: on phones it comes last, on computers it stays on the right side */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <section className="card space-y-5 shadow-[var(--shadow-lift)]">
          <Step n={4} title="Money" />
          <div className="space-y-2 text-sm">
            <Row label="Items total" value={money(subtotal)} />
            {showDiscount ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Discount</span>
                <input
                  className="input w-28 py-1.5 text-right text-base tabular-nums"
                  inputMode="decimal"
                  placeholder="₹ 0"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value.replace(/[^\d.]/g, ""))}
                  autoFocus
                />
              </div>
            ) : (
              <button type="button" className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700" onClick={() => setShowDiscount(true)}>
                <Icon name="tag" className="size-3.5" />Give discount
              </button>
            )}
          </div>
          <div className="flex items-center justify-between rounded-xl bg-slate-900 px-4 py-3.5 text-white">
            <span className="text-sm font-medium text-slate-300">Bill total</span>
            <span className="text-[28px] font-semibold tracking-tight tabular-nums">{money(total)}</span>
          </div>

          <div>
            <p className="label">How much paid now?</p>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
              {(["full", "part", "none"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  data-on={paidMode === m}
                  onClick={() => setPaidMode(m)}
                  className="rounded-lg py-2 text-sm font-medium text-slate-600 transition hover:text-slate-900 data-[on=true]:bg-white data-[on=true]:text-slate-900 data-[on=true]:shadow-sm"
                >
                  {m === "full" ? "Full" : m === "part" ? "Part" : "Nothing"}
                </button>
              ))}
            </div>
            {paidMode === "part" && (
              <input
                className="input mt-2 text-xl font-semibold tabular-nums"
                inputMode="decimal"
                placeholder="Advance amount ₹"
                value={partPaid}
                onChange={(e) => setPartPaid(e.target.value.replace(/[^\d.]/g, ""))}
                autoFocus
              />
            )}
          </div>

          {paid > 0 && (
            <div>
              <p className="label">Paid by</p>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="pick" data-on={method === "cash"} onClick={() => setMethod("cash")}>
                  <Icon name="cash" className="size-[18px]" />Cash
                </button>
                <button type="button" className="pick" data-on={method === "upi"} onClick={() => setMethod("upi")}>
                  <Icon name="smartphone" className="size-[18px]" />UPI
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm">
            <Row label="Paid now" value={money(paid)} tone="text-emerald-600" />
            <Row label="Balance to pay" value={money(balance)} tone={balance > 0 ? "text-rose-600 text-lg" : "text-emerald-600"} />
          </div>

          {error && <ErrorNote text={error} />}
          <button type="button" className="btn-green w-full py-3.5 text-base" disabled={saving} onClick={save}>
            {saving ? "Saving…" : <><Icon name="check" className="size-5" strokeWidth={2.25} />Save Bill</>}
          </button>
        </section>
      </aside>
    </div>
  );
}

function Step({ n, title }: { n: number; title: string }) {
  return (
    <h2 className="flex items-center gap-3">
      <span className="flex size-6 items-center justify-center rounded-full bg-brand-600 text-xs font-semibold text-white">{n}</span>
      <span className="card-title">{title}</span>
    </h2>
  );
}

function Row({ label, value, tone = "" }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-slate-500">{label}</span>
      <span className={`font-semibold tabular-nums ${tone || "text-slate-900"}`}>{value}</span>
    </div>
  );
}
