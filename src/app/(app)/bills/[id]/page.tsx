import Link from "next/link";
import { notFound } from "next/navigation";
import { branchName, getMe } from "@/lib/auth";
import { METHODS, money, showDate, showDateTime } from "@/lib/format";
import { billMessage, dueMessage, readyMessage, whatsappLink } from "@/lib/whatsapp";
import { StatusChip } from "@/components/ui";
import { Icon } from "@/components/icons";
import type { OrderItem, OrderWithCustomer, Payment } from "@/lib/types";
import { BillActions, RemovePaymentButton } from "./bill-actions";

export default async function BillPage({ params, searchParams }: PageProps<"/bills/[id]">) {
  const { id } = await params;
  const { new: isNew } = await searchParams;
  const me = await getMe();
  const { supabase } = me;

  const { data: order } = await supabase
    .from("orders")
    .select("*, customer:customers(id, name, phone)")
    .eq("id", id)
    .maybeSingle<OrderWithCustomer>();
  if (!order) notFound();

  const [{ data: items }, { data: payments }, { data: team }] = await Promise.all([
    supabase.from("order_items").select("id, name, qty, price, amount").eq("order_id", id).overrideTypes<OrderItem[], { merge: false }>(),
    supabase.from("payments").select("*").eq("order_id", id).order("created_at").overrideTypes<Payment[], { merge: false }>(),
    supabase.from("profiles").select("id, full_name"),
  ]);
  const who = (userId: string) => team?.find((t) => t.id === userId)?.full_name ?? "—";

  const branch = me.allBranches.find((b) => b.id === order.branch_id);
  const info = {
    shopName: me.business.name,
    branchName: branchName(me, order.branch_id),
    shopPhone: branch?.phone || me.business.phone,
    orderNo: order.order_no,
    date: order.created_at,
    customerName: order.customer.name,
    phone: order.customer.phone,
    items: items ?? [],
    discount: Number(order.discount),
    total: Number(order.total),
    paid: Number(order.paid),
    balance: Number(order.balance),
    status: order.status,
    dueDate: order.due_date,
    note: me.business.receipt_note,
  };
  const links = {
    bill: whatsappLink(order.customer.phone, billMessage(info)),
    ready: whatsappLink(order.customer.phone, readyMessage(info)),
    due: whatsappLink(order.customer.phone, dueMessage(info)),
  };
  const cancelled = order.status === "cancelled";

  return (
    <div className="space-y-5">
      {isNew && (
        <div className="card flex flex-col items-center gap-3 border-emerald-200 bg-gradient-to-b from-emerald-50 to-white text-center sm:flex-row sm:text-left">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <Icon name="check" className="size-6" strokeWidth={2.5} />
          </span>
          <div className="flex-1">
            <p className="font-semibold text-emerald-900">Bill saved</p>
            <p className="text-sm text-emerald-800/80">Send the bill to the customer on WhatsApp.</p>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row-reverse sm:items-center">
            <a href={links.bill} target="_blank" rel="noreferrer" className="btn-green">
              <Icon name="message" className="size-[18px]" />Send bill on WhatsApp
            </a>
            <Link href="/new" className="btn text-emerald-800 hover:bg-emerald-100/60">
              Make another bill
            </Link>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/bills" className="mb-1 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-900">
            <Icon name="chevronLeft" className="size-4" />Bills
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-[28px]">Bill #{order.order_no}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {showDateTime(order.created_at)} · {info.branchName} · by {who(order.created_by)}
          </p>
        </div>
        <StatusChip status={order.status} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <section className="card flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-50 font-semibold text-brand-700">
                {order.customer.name.trim().charAt(0).toUpperCase() || "#"}
              </span>
              <div className="min-w-0">
                <Link href={`/customers/${order.customer.id}`} className="block truncate font-semibold text-slate-900 hover:text-brand-700">
                  {order.customer.name}
                </Link>
                <p className="text-sm text-slate-500">{order.customer.phone}</p>
              </div>
            </div>
            <a href={`tel:${order.customer.phone}`} className="btn-outline shrink-0">
              <Icon name="phone" className="size-4" />Call
            </a>
          </section>

          <section className="card">
            <h2 className="card-title mb-2">Items</h2>
            <ul className="divide-y divide-slate-100">
              {(items ?? []).map((i) => (
                <li key={i.id} className="flex justify-between gap-3 py-3">
                  <span>
                    <span className="font-medium text-slate-900">{i.name}</span>
                    <span className="block text-sm text-slate-500 tabular-nums">{i.qty} × {money(i.price)}</span>
                  </span>
                  <span className="font-medium tabular-nums text-slate-900">{money(i.amount)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-2 space-y-2 border-t border-slate-200 pt-4 text-sm">
              {Number(order.discount) > 0 && (
                <p className="flex justify-between text-slate-500">
                  <span>Discount</span>
                  <span className="tabular-nums">−{money(order.discount)}</span>
                </p>
              )}
              <p className="flex justify-between text-base font-semibold text-slate-900">
                <span>Total</span>
                <span className="tabular-nums">{money(order.total)}</span>
              </p>
              <p className="flex justify-between font-medium text-emerald-600">
                <span>Paid</span>
                <span className="tabular-nums">{money(order.paid)}</span>
              </p>
              {!cancelled && (
                <p
                  className={`!mt-3 flex items-center justify-between rounded-xl px-4 py-3 text-lg font-semibold ${
                    order.balance > 0 ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  <span className="text-base">{order.balance > 0 ? "Balance to pay" : "Fully paid"}</span>
                  <span className="tabular-nums">{order.balance > 0 ? money(order.balance) : <Icon name="check" className="size-5" strokeWidth={2.5} />}</span>
                </p>
              )}
            </div>
            {(order.note || order.due_date) && (
              <div className="mt-4 space-y-1.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-sm text-amber-900">
                {order.due_date && (
                  <p className="flex items-center gap-2">
                    <Icon name="calendar" className="size-4 text-amber-600" />Ready by: <b className="font-semibold">{showDate(order.due_date)}</b>
                  </p>
                )}
                {order.note && (
                  <p className="flex items-start gap-2">
                    <Icon name="pencil" className="mt-0.5 size-4 text-amber-600" />{order.note}
                  </p>
                )}
              </div>
            )}
          </section>

          <section className="card">
            <h2 className="card-title mb-2">Payments</h2>
            {payments && payments.length > 0 ? (
              <ul className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                    <span className="flex items-center gap-3">
                      <span className="flex size-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                        <Icon name={p.method === "upi" ? "smartphone" : "cash"} className="size-[18px]" />
                      </span>
                      <span>
                        <span className="font-semibold tabular-nums text-slate-900">{money(p.amount)}</span>{" "}
                        <span className="text-sm text-slate-500">{METHODS[p.method].label}</span>
                        <span className="block text-xs text-slate-500">
                          {showDateTime(p.created_at)} · {who(p.received_by)}
                        </span>
                      </span>
                    </span>
                    {me.isOwner && <RemovePaymentButton paymentId={p.id} orderId={order.id} amount={Number(p.amount)} />}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-2 text-sm text-slate-500">No money received yet.</p>
            )}
          </section>
        </div>

        <BillActions
          orderId={order.id}
          status={order.status}
          balance={Number(order.balance)}
          isOwner={me.isOwner}
          links={links}
        />
      </div>
    </div>
  );
}
