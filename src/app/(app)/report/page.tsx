import Link from "next/link";
import { branchName, getBranchScope, requireOwner } from "@/lib/auth";
import { addDays, EXPENSE_CATEGORIES, money, showDate, todayIST } from "@/lib/format";
import { PageTitle, StatCard } from "@/components/ui";
import { Icon } from "@/components/icons";
import type { PeriodReport } from "@/lib/types";

export const metadata = { title: "Report · StudioOS" };

const PERIODS = [
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "week", label: "This week" },
  { key: "month", label: "This month" },
  { key: "lastmonth", label: "Last month" },
];

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function resolvePeriod(key: string, from: string, to: string, today: string) {
  if (key === "custom" && DAY.test(from) && DAY.test(to)) {
    const [a, b] = from <= to ? [from, to] : [to, from];
    return { from: a, to: b > today ? today : b };
  }
  switch (key) {
    case "yesterday":
      return { from: addDays(today, -1), to: addDays(today, -1) };
    case "week": {
      const dow = new Date(`${today}T12:00:00+05:30`).getUTCDay();
      return { from: addDays(today, -((dow + 6) % 7)), to: today };
    }
    case "month":
      return { from: `${today.slice(0, 7)}-01`, to: today };
    case "lastmonth": {
      const end = addDays(`${today.slice(0, 7)}-01`, -1);
      return { from: `${end.slice(0, 7)}-01`, to: end };
    }
    default:
      return { from: today, to: today };
  }
}

export default async function ReportPage({ searchParams }: PageProps<"/report">) {
  const sp = await searchParams;
  const key = String(sp.period ?? "month");
  const me = await requireOwner();
  const scope = await getBranchScope(me);
  const today = todayIST();
  const { from, to } = resolvePeriod(key, String(sp.from ?? ""), String(sp.to ?? ""), today);
  const tooLong = new Date(to).getTime() - new Date(from).getTime() > 400 * 86_400_000;
  const range = tooLong ? { from: addDays(to, -399), to } : { from, to };

  const { data } = await me.supabase.rpc("period_report", { p_from: range.from, p_to: range.to, p_branch: scope });
  const r = data as PeriodReport;
  const left = r.received - r.expenses;
  const cash = r.received_cash - r.expenses_cash;
  const exportLink = (type: string) =>
    `/api/export?type=${type}&from=${range.from}&to=${range.to}${scope ? `&branch=${scope}` : ""}`;

  return (
    <div className="space-y-5">
      <PageTitle
        title="Report"
        sub={`${showDate(range.from)}${range.from !== range.to ? ` – ${showDate(range.to)}` : ""} · ${scope ? branchName(me, scope) : "All shops"}`}
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:px-0">
          {PERIODS.map((p) => (
            <Link key={p.key} href={`/report?period=${p.key}`} className="tab" data-on={key === p.key}>
              {p.label}
            </Link>
          ))}
        </div>
        <form className="flex flex-wrap items-end gap-2" action="/report">
          <input type="hidden" name="period" value="custom" />
          <div className="min-w-32 flex-1">
            <label className="label text-xs" htmlFor="from">From</label>
            <input id="from" name="from" type="date" max={today} defaultValue={range.from} className="input py-2 text-sm" />
          </div>
          <div className="min-w-32 flex-1">
            <label className="label text-xs" htmlFor="to">To</label>
            <input id="to" name="to" type="date" max={today} defaultValue={range.to} className="input py-2 text-sm" />
          </div>
          <button className="btn-primary">Show</button>
        </form>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        <StatCard icon="receipt" label="Sales" value={money(r.sales)} hint={`${r.bills} bills · discount ${money(r.discount)}`} />
        <StatCard
          icon="download"
          label="Money received"
          value={money(r.received)}
          tone="green"
          hint={`Cash ${money(r.received_cash)} · UPI ${money(r.received_upi)}${r.received_other ? ` · other ${money(r.received_other)}` : ""}`}
        />
        <StatCard icon="expense" label="Expenses" value={money(r.expenses)} tone="red" />
        <StatCard icon="equal" label="Money left" value={money(left)} tone={left >= 0 ? "green" : "red"} hint="Received − expenses" />
        <StatCard icon="archive" label="Cash left" value={money(cash)} tone="blue" hint="Cash received − cash expenses" />
        <StatCard icon="trendingUp" label="Average bill" value={money(r.bills ? Math.round(r.sales / r.bills) : 0)} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card">
          <h2 className="card-title mb-4">Expenses by type</h2>
          {r.expense_categories.length === 0 ? (
            <p className="text-sm text-slate-500">No expenses.</p>
          ) : (
            <ul className="space-y-3.5">
              {r.expense_categories.map((c) => (
                <li key={c.category}>
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-slate-700">{EXPENSE_CATEGORIES.find((x) => x.name === c.category)?.icon ?? "📌"} {c.category}</span>
                    <span className="font-medium tabular-nums text-slate-900">{money(c.amount)}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-slate-100">
                    <div className="h-1.5 rounded-full bg-rose-500" style={{ width: `${Math.max(2, (c.amount / r.expenses) * 100)}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card overflow-x-auto">
          <h2 className="card-title mb-3">Staff</h2>
          {r.staff.length === 0 ? (
            <p className="text-sm text-slate-500">No work in this period.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="table-head">
                  <th className="pb-2.5 font-medium">Name</th>
                  <th className="pb-2.5 text-right font-medium">Bills</th>
                  <th className="pb-2.5 text-right font-medium">Sales</th>
                  <th className="pb-2.5 text-right font-medium">Money taken</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums text-slate-700">
                {r.staff.map((s) => (
                  <tr key={s.name}>
                    <td className="py-3 font-medium text-slate-900">{s.name}</td>
                    <td className="py-3 text-right">{s.bills}</td>
                    <td className="py-3 text-right">{money(s.sales)}</td>
                    <td className="py-3 text-right text-emerald-600">{money(s.received)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      <section className="card overflow-x-auto">
        <h2 className="card-title mb-3">Day by day</h2>
        <table className="w-full min-w-[460px] text-sm">
          <thead>
            <tr className="table-head">
              <th className="pb-2.5 font-medium">Day</th>
              <th className="pb-2.5 text-right font-medium">Bills</th>
              <th className="pb-2.5 text-right font-medium">Sales</th>
              <th className="pb-2.5 text-right font-medium">Received</th>
              <th className="pb-2.5 text-right font-medium">Expenses</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 tabular-nums text-slate-700">
            {r.days.map((d) => (
              <tr key={d.day} className={d.bills === 0 && d.expenses === 0 && d.received === 0 ? "text-slate-400" : "hover:bg-slate-50/60"}>
                <td className="py-2.5">{showDate(d.day)}</td>
                <td className="py-2.5 text-right">{d.bills}</td>
                <td className="py-2.5 text-right">{money(d.sales)}</td>
                <td className="py-2.5 text-right text-emerald-600">{money(d.received)}</td>
                <td className="py-2.5 text-right text-rose-600">{money(d.expenses)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <Icon name="download" className="size-[18px]" />
          </span>
          <div>
            <h2 className="card-title">Download for Excel</h2>
            <p className="text-sm text-slate-500">Files open in Excel or Google Sheets.</p>
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          <a href={exportLink("bills")} className="btn-outline"><Icon name="receipt" className="size-4 text-slate-400" />Bills</a>
          <a href={exportLink("payments")} className="btn-outline"><Icon name="download" className="size-4 text-slate-400" />Money received</a>
          <a href={exportLink("expenses")} className="btn-outline"><Icon name="expense" className="size-4 text-slate-400" />Expenses</a>
        </div>
      </section>
    </div>
  );
}
