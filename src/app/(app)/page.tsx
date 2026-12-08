import Link from "next/link";
import { branchName, getBranchScope, getMe } from "@/lib/auth";
import { money, showDate, todayIST } from "@/lib/format";
import { ORDER_SELECT, OrderRow, StatCard } from "@/components/ui";
import { Icon } from "@/components/icons";
import type { DuesSummary, OrderWithCustomer, PeriodReport } from "@/lib/types";

export default async function HomePage() {
  const me = await getMe();
  const scope = await getBranchScope(me);
  const today = todayIST();
  const { supabase } = me;

  let recentQuery = supabase.from("orders").select(ORDER_SELECT).order("created_at", { ascending: false }).limit(8);
  if (scope) recentQuery = recentQuery.eq("branch_id", scope);

  const showShopTable = me.isOwner && !scope && me.branches.length > 1;

  const [{ data: report }, { data: dues }, { data: recent }, perShop] = await Promise.all([
    supabase.rpc("period_report", { p_from: today, p_to: today, p_branch: scope }),
    supabase.rpc("dues_summary", { p_branch: scope }),
    recentQuery.overrideTypes<OrderWithCustomer[], { merge: false }>(),
    showShopTable
      ? Promise.all(
          me.branches.map(async (b) => {
            const [{ data: r }, { data: d }] = await Promise.all([
              supabase.rpc("period_report", { p_from: today, p_to: today, p_branch: b.id }),
              supabase.rpc("dues_summary", { p_branch: b.id }),
            ]);
            return { branch: b, report: r as PeriodReport, dues: d as DuesSummary };
          }),
        )
      : Promise.resolve([]),
  ]);

  const r = (report ?? {}) as PeriodReport;
  const d = (dues ?? {}) as DuesSummary;
  const cashInDrawer = (r.received_cash ?? 0) - (r.expenses_cash ?? 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">{showDate(today)} · {scope ? branchName(me, scope) : "All shops"}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-[28px]">Today</h1>
        </div>
        <div className="hidden gap-2 sm:flex">
          <Link href="/expenses" className="btn-outline">
            <Icon name="expense" className="size-[18px]" />Add Expense
          </Link>
          <Link href="/new" className="btn-primary">
            <Icon name="plus" className="size-[18px]" strokeWidth={2.25} />New Bill
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:hidden">
        <Link href="/new" className="btn-primary flex-col gap-1 py-3 text-[13px]">
          <Icon name="plus" className="size-5" strokeWidth={2.25} />New Bill
        </Link>
        <Link href="/expenses" className="btn-outline flex-col gap-1 py-3 text-[13px]">
          <Icon name="expense" className="size-5 text-slate-500" />Add Expense
        </Link>
        <Link href="/dues" className="btn-outline flex-col gap-1 py-3 text-[13px]">
          <Icon name="wallet" className="size-5 text-slate-500" />Money Due
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard icon="receipt" label="Today's sales" value={money(r.sales)} hint={`${r.bills ?? 0} bills made`} />
        <StatCard
          icon="download"
          label="Money received"
          value={money(r.received)}
          tone="green"
          hint={`Cash ${money(r.received_cash)} · UPI ${money(r.received_upi)}`}
        />
        <StatCard icon="expense" label="Expenses" value={money(r.expenses)} tone="red" href="/expenses" />
        <StatCard
          icon="archive"
          label="Cash in drawer"
          value={money(cashInDrawer)}
          tone="blue"
          hint="Cash received − cash expenses"
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard icon="wallet" label="Total due" value={money(d.due_total)} tone="red" hint={`${d.due_count ?? 0} bills`} href="/dues" />
        <StatCard icon="wrench" label="Work going on" value={String(d.working ?? 0)} tone="amber" href="/bills?status=working" />
        <StatCard icon="checkCircle" label="Ready, not collected" value={String(d.ready ?? 0)} tone="blue" href="/bills?status=ready" />
      </div>

      {showShopTable && (
        <section className="card overflow-x-auto">
          <h2 className="card-title mb-3">Shop-wise today</h2>
          <table className="w-full min-w-[420px] text-sm">
            <thead>
              <tr className="table-head">
                <th className="pb-2.5 font-medium">Shop</th>
                <th className="pb-2.5 text-right font-medium">Sales</th>
                <th className="pb-2.5 text-right font-medium">Received</th>
                <th className="pb-2.5 text-right font-medium">Expenses</th>
                <th className="pb-2.5 text-right font-medium">Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums text-slate-700">
              {perShop.map(({ branch, report, dues }) => (
                <tr key={branch.id} className="hover:bg-slate-50/60">
                  <td className="py-3 font-medium text-slate-900">{branch.name}</td>
                  <td className="py-3 text-right">{money(report?.sales)}</td>
                  <td className="py-3 text-right text-emerald-600">{money(report?.received)}</td>
                  <td className="py-3 text-right text-rose-600">{money(report?.expenses)}</td>
                  <td className="py-3 text-right text-rose-600">{money(dues?.due_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <section className="card">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="card-title">Latest bills</h2>
          <Link href="/bills" className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700">
            See all <Icon name="arrowRight" className="size-4" />
          </Link>
        </div>
        {recent && recent.length > 0 ? (
          recent.map((o) => <OrderRow key={o.id} order={o} shop={!scope ? branchName(me, o.branch_id) : undefined} />)
        ) : (
          <p className="py-8 text-center text-sm text-slate-500">No bills yet. Tap New Bill to make the first one.</p>
        )}
      </section>
    </div>
  );
}
