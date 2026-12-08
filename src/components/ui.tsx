import Link from "next/link";
import { money, showDate, STATUS } from "@/lib/format";
import type { OrderStatus, OrderWithCustomer } from "@/lib/types";
import { Icon, type IconName } from "./icons";

export function PageTitle({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-[28px]">{title}</h1>
        {sub && <p className="mt-1 text-sm text-slate-500">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

const TONES = {
  plain: { value: "text-slate-900", badge: "bg-slate-100 text-slate-600" },
  green: { value: "text-emerald-600", badge: "bg-emerald-50 text-emerald-600" },
  red: { value: "text-rose-600", badge: "bg-rose-50 text-rose-600" },
  blue: { value: "text-brand-600", badge: "bg-brand-50 text-brand-600" },
  amber: { value: "text-amber-600", badge: "bg-amber-50 text-amber-600" },
};

export function StatCard({
  icon,
  label,
  value,
  hint,
  tone = "plain",
  href,
}: {
  icon: IconName;
  label: string;
  value: string;
  hint?: React.ReactNode;
  tone?: keyof typeof TONES;
  href?: string;
}) {
  const t = TONES[tone];
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className={`flex size-8 items-center justify-center rounded-lg ${t.badge}`}>
          <Icon name={icon} className="size-[17px]" />
        </span>
      </div>
      <p className={`mt-2 text-2xl font-semibold tracking-tight tabular-nums sm:text-[28px] ${t.value}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </>
  );
  return href ? (
    <Link href={href} className="card group block transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[var(--shadow-lift)]">
      {body}
    </Link>
  ) : (
    <div className="card">{body}</div>
  );
}

export function StatusChip({ status }: { status: OrderStatus }) {
  const s = STATUS[status];
  return (
    <span className={`chip ${s.chip}`}>
      <span className="size-1.5 rounded-full bg-current opacity-80" />
      {s.label}
    </span>
  );
}

export function Empty({ icon, text, children }: { icon: IconName; text: string; children?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <Icon name={icon} className="size-6" />
      </span>
      <p className="text-sm font-medium text-slate-500">{text}</p>
      {children}
    </div>
  );
}

export function OrderRow({ order, shop }: { order: OrderWithCustomer; shop?: string }) {
  return (
    <Link
      href={`/bills/${order.id}`}
      className="-mx-2 flex items-center justify-between gap-3 rounded-xl border-b border-slate-100 px-2 py-3.5 transition last:border-0 hover:bg-slate-50"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="hidden size-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600 sm:flex">
          {order.customer.name.trim().charAt(0).toUpperCase() || "#"}
        </span>
        <div className="min-w-0">
          <p className="truncate font-medium text-slate-900">
            {order.customer.name} <span className="font-normal text-slate-400">#{order.order_no}</span>
          </p>
          <p className="truncate text-xs text-slate-500">
            {order.customer.phone} · {showDate(order.created_at)}
            {shop ? ` · ${shop}` : ""}
          </p>
          <div className="mt-1.5">
            <StatusChip status={order.status} />
          </div>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <div className="text-right">
          <p className="font-semibold tabular-nums text-slate-900">{money(order.total)}</p>
          {order.status !== "cancelled" &&
            (order.balance > 0 ? (
              <p className="text-xs font-medium text-rose-600 tabular-nums">Due {money(order.balance)}</p>
            ) : (
              <p className="text-xs font-medium text-emerald-600">Paid</p>
            ))}
        </div>
        <Icon name="chevronRight" className="size-4 text-slate-300" />
      </div>
    </Link>
  );
}

export function ErrorNote({ text }: { text: string }) {
  return (
    <p className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-medium text-rose-700">
      <Icon name="alert" className="mt-px size-4" />
      {text}
    </p>
  );
}

export function SuccessNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-800">
      <Icon name="checkCircle" className="mt-px size-4 text-emerald-600" />
      <span>{children}</span>
    </p>
  );
}

export const ORDER_SELECT = "*, customer:customers(id, name, phone)";
