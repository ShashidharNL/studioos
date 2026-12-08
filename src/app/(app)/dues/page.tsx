import Link from "next/link";
import { branchName, getBranchScope, getMe } from "@/lib/auth";
import { money, showDate, todayIST } from "@/lib/format";
import { dueMessage, whatsappLink } from "@/lib/whatsapp";
import { Empty, ORDER_SELECT, PageTitle, StatusChip } from "@/components/ui";
import { Icon } from "@/components/icons";
import type { OrderWithCustomer } from "@/lib/types";

export const metadata = { title: "Money Due · StudioOS" };

function daysOld(createdAt: string, today: string) {
  const ms = new Date(`${today}T12:00:00+05:30`).getTime() - new Date(createdAt).getTime();
  return Math.max(0, Math.floor(ms / 86_400_000));
}

export default async function DuesPage() {
  const me = await getMe();
  const scope = await getBranchScope(me);
  const today = todayIST();

  let query = me.supabase
    .from("orders")
    .select(ORDER_SELECT)
    .gt("balance", 0)
    .neq("status", "cancelled")
    .order("created_at", { ascending: true })
    .limit(500);
  if (scope) query = query.eq("branch_id", scope);
  const { data } = await query.overrideTypes<OrderWithCustomer[], { merge: false }>();
  const orders = data ?? [];
  const total = orders.reduce((s, o) => s + Number(o.balance), 0);

  return (
    <div>
      <PageTitle title="Money Due" sub={scope ? branchName(me, scope) : "All shops"} />

      <div className="card mb-5 flex items-center justify-between gap-4 border-rose-200 bg-gradient-to-br from-rose-50 via-white to-white">
        <div className="flex items-center gap-4">
          <span className="hidden size-12 items-center justify-center rounded-xl bg-rose-100 text-rose-600 sm:flex">
            <Icon name="wallet" className="size-6" />
          </span>
          <div>
            <p className="text-sm font-medium text-rose-700">Total to collect</p>
            <p className="text-3xl font-semibold tracking-tight text-rose-600 tabular-nums">{money(total)}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-2xl font-semibold text-slate-900 tabular-nums">{orders.length}</p>
          <p className="text-xs font-medium text-slate-500">bills</p>
        </div>
      </div>

      {orders.length === 0 ? (
        <Empty icon="checkCircle" text="Nobody owes money. All bills are paid!" />
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {orders.map((o) => {
            const branch = me.allBranches.find((b) => b.id === o.branch_id);
            const age = daysOld(o.created_at, today);
            const remind = whatsappLink(
              o.customer.phone,
              dueMessage({
                customerName: o.customer.name,
                orderNo: o.order_no,
                balance: Number(o.balance),
                date: o.created_at,
                shopName: me.business.name,
                branchName: branch?.name ?? "",
                shopPhone: branch?.phone || me.business.phone,
              }),
            );
            return (
              <li key={o.id} className="card flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">{o.customer.name}</p>
                    <p className="mt-0.5 text-sm text-slate-500">
                      {o.customer.phone} · Bill #{o.order_no} · {showDate(o.created_at)}
                      {!scope && branch ? ` · ${branch.name}` : ""}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <StatusChip status={o.status} />
                      <span className={`chip ${age > 30 ? "border-rose-200 bg-rose-50 text-rose-700" : "border-slate-200 bg-slate-50 text-slate-600"}`}>
                        <Icon name="clock" className="size-3" strokeWidth={2.25} />
                        {age === 0 ? "Today" : `${age} days`}
                      </span>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="eyebrow">Due</p>
                    <p className="text-xl font-semibold text-rose-600 tabular-nums">{money(o.balance)}</p>
                    <p className="text-xs text-slate-500 tabular-nums">of {money(o.total)}</p>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4">
                  <a href={remind} target="_blank" rel="noreferrer" className="btn-green text-sm">
                    <Icon name="message" className="size-4" />Remind
                  </a>
                  <Link href={`/bills/${o.id}`} className="btn-outline text-sm">
                    <Icon name="wallet" className="size-4" />Take money
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
