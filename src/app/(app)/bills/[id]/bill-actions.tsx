"use client";

import { useState, useTransition } from "react";
import { money, STATUS } from "@/lib/format";
import { ErrorNote } from "@/components/ui";
import { Icon, type IconName } from "@/components/icons";
import type { OrderStatus, PayMethod } from "@/lib/types";
import { changeStatus, removePayment, takePayment } from "../actions";

const STATUS_ICONS: Record<"working" | "ready" | "delivered", IconName> = { working: "wrench", ready: "checkCircle", delivered: "package" };

export function BillActions({
  orderId,
  status,
  balance,
  isOwner,
  links,
}: {
  orderId: string;
  status: OrderStatus;
  balance: number;
  isOwner: boolean;
  links: { bill: string; ready: string; due: string };
}) {
  const [amount, setAmount] = useState(String(balance));
  const [method, setMethod] = useState<PayMethod>("cash");
  const [error, setError] = useState("");
  const [justReady, setJustReady] = useState(false);
  const [pending, start] = useTransition();
  const cancelled = status === "cancelled";

  function run(task: () => Promise<{ error?: string }>, after?: () => void) {
    setError("");
    start(async () => {
      const r = await task();
      if (r.error) setError(r.error);
      else after?.();
    });
  }

  function setStatus(next: OrderStatus) {
    if (next === "delivered" && balance > 0 && !confirm(`Customer still has to pay ${money(balance)}. Give the item anyway?`)) return;
    run(() => changeStatus(orderId, next), () => setJustReady(next === "ready"));
  }

  function pay() {
    const value = Number(amount);
    if (!value || value <= 0) return setError("Enter the amount received.");
    if (value > balance) return setError(`Amount is more than the balance (${money(balance)}).`);
    run(() => takePayment(orderId, value, method), () => setAmount(String(Math.max(0, balance - value))));
  }

  function cancelBill() {
    if (!confirm("Cancel this bill? It will not be counted in sales. Remove any payment first if you returned the money.")) return;
    run(() => changeStatus(orderId, "cancelled"));
  }

  if (cancelled) {
    return (
      <aside className="card flex h-fit items-center justify-center gap-2 text-sm font-medium text-slate-500">
        <Icon name="x" className="size-4" />This bill is cancelled.
      </aside>
    );
  }

  return (
    <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
      {error && <ErrorNote text={error} />}

      {balance > 0 && (
        <section className="card space-y-4 border-rose-200 ring-1 ring-rose-100">
          <div className="flex items-center justify-between gap-2">
            <h2 className="card-title">Take payment</h2>
            <span className="chip border-rose-200 bg-rose-50 text-rose-700 tabular-nums">Balance {money(balance)}</span>
          </div>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-medium text-slate-400">₹</span>
            <input
              className="input pl-8 text-xl font-semibold tabular-nums"
              inputMode="decimal"
              aria-label="Amount received"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="pick" data-on={method === "cash"} onClick={() => setMethod("cash")}>
              <Icon name="cash" className="size-[18px]" />Cash
            </button>
            <button type="button" className="pick" data-on={method === "upi"} onClick={() => setMethod("upi")}>
              <Icon name="smartphone" className="size-[18px]" />UPI
            </button>
          </div>
          <button type="button" className="btn-green w-full" disabled={pending} onClick={pay}>
            {pending ? "Saving…" : <><Icon name="check" className="size-[18px]" strokeWidth={2.25} />Save payment</>}
          </button>
        </section>
      )}

      <section className="card space-y-2">
        <h2 className="card-title mb-1">Work status</h2>
        {(["working", "ready", "delivered"] as const).map((s) => (
          <button
            key={s}
            type="button"
            className="pick w-full justify-start"
            data-on={status === s}
            disabled={pending}
            onClick={() => setStatus(s)}
          >
            <Icon name={STATUS_ICONS[s]} className="size-[18px]" />
            {STATUS[s].label}
            {status === s && <Icon name="check" className="ml-auto size-4" strokeWidth={2.5} />}
          </button>
        ))}
        {justReady && status === "ready" && (
          <a href={links.ready} target="_blank" rel="noreferrer" className="btn-green w-full">
            <Icon name="message" className="size-[18px]" />Tell customer it is ready
          </a>
        )}
      </section>

      <section className="card space-y-2">
        <h2 className="card-title mb-1">WhatsApp</h2>
        <a href={links.bill} target="_blank" rel="noreferrer" className="btn-outline w-full justify-start">
          <Icon name="receipt" className="size-[18px] text-slate-400" />Send bill
        </a>
        {status === "ready" && (
          <a href={links.ready} target="_blank" rel="noreferrer" className="btn-outline w-full justify-start">
            <Icon name="checkCircle" className="size-[18px] text-slate-400" />Say it is ready
          </a>
        )}
        {balance > 0 && (
          <a href={links.due} target="_blank" rel="noreferrer" className="btn-outline w-full justify-start">
            <Icon name="wallet" className="size-[18px] text-slate-400" />Ask for balance
          </a>
        )}
      </section>

      {isOwner && (
        <button type="button" className="btn-danger w-full" disabled={pending} onClick={cancelBill}>
          <Icon name="x" className="size-[18px]" />Cancel this bill
        </button>
      )}
    </aside>
  );
}

export function RemovePaymentButton({ paymentId, orderId, amount }: { paymentId: string; orderId: string; amount: number }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
      onClick={() => {
        if (!confirm(`Remove this payment of ${money(amount)}? Use this only if it was entered by mistake.`)) return;
        start(async () => {
          const r = await removePayment(paymentId, orderId);
          if (r.error) alert(r.error);
        });
      }}
    >
      {pending ? "…" : "Remove"}
    </button>
  );
}
