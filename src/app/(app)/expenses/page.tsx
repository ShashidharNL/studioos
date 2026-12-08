import Link from "next/link";
import { branchName, getBranchScope, getMe } from "@/lib/auth";
import { addDays, EXPENSE_CATEGORIES, METHODS, money, showDate, showTime, todayIST } from "@/lib/format";
import { Empty, PageTitle } from "@/components/ui";
import { Icon } from "@/components/icons";
import type { Expense } from "@/lib/types";
import { DeleteExpenseButton, ExpenseForm } from "./expense-form";

export const metadata = { title: "Expenses · StudioOS" };

export default async function ExpensesPage({ searchParams }: PageProps<"/expenses">) {
  const me = await getMe();
  const scope = await getBranchScope(me);
  const today = todayIST();
  const requested = String((await searchParams).day ?? "");
  const day = me.isOwner && /^\d{4}-\d{2}-\d{2}$/.test(requested) && requested <= today ? requested : today;

  let query = me.supabase.from("expenses").select("*").eq("spent_on", day).order("created_at", { ascending: false });
  if (scope) query = query.eq("branch_id", scope);
  const [{ data }, { data: team }] = await Promise.all([
    query.overrideTypes<Expense[], { merge: false }>(),
    me.supabase.from("profiles").select("id, full_name"),
  ]);
  const expenses = data ?? [];
  const total = expenses.reduce((s, e) => s + Number(e.amount), 0);
  const who = (id: string) => team?.find((t) => t.id === id)?.full_name ?? "";

  const branches = me.isOwner
    ? me.branches.map((b) => ({ id: b.id, name: b.name }))
    : me.branches.filter((b) => b.id === me.profile.branch_id).map((b) => ({ id: b.id, name: b.name }));

  return (
    <div>
      <PageTitle title="Expenses" sub={scope ? branchName(me, scope) : "All shops"} />

      <div className="grid gap-5 lg:grid-cols-[400px_1fr] lg:items-start">
        {branches.length > 0 && (
          <ExpenseForm
            categories={EXPENSE_CATEGORIES}
            branches={branches}
            defaultBranch={scope ?? branches[0].id}
            canPickDate={me.isOwner}
            today={today}
          />
        )}

        <section className="min-w-0">
          <div className="mb-3 flex items-center justify-between gap-2">
            {me.isOwner ? (
              <Link href={`/expenses?day=${addDays(day, -1)}`} className="btn-outline min-h-10 px-3 text-sm">
                <Icon name="chevronLeft" className="size-4" />Before
              </Link>
            ) : (
              <span />
            )}
            <div className="text-center">
              <p className="font-semibold text-slate-900">{day === today ? "Today" : showDate(day)}</p>
              <p className="text-sm font-medium text-rose-600 tabular-nums">Total {money(total)}</p>
            </div>
            {me.isOwner && day < today ? (
              <Link href={`/expenses?day=${addDays(day, 1)}`} className="btn-outline min-h-10 px-3 text-sm">
                After<Icon name="chevronRight" className="size-4" />
              </Link>
            ) : (
              <span className="w-[84px]" />
            )}
          </div>

          {expenses.length === 0 ? (
            <Empty icon="inbox" text="No expenses on this day." />
          ) : (
            <ul className="card divide-y divide-slate-100 py-1 sm:py-1">
              {expenses.map((e) => {
                const cat = EXPENSE_CATEGORIES.find((c) => c.name === e.category);
                return (
                  <li key={e.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-lg">{cat?.icon ?? "📌"}</span>
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900">{e.category}</p>
                        <p className="truncate text-xs text-slate-500">
                          {METHODS[e.method].label} · {showTime(e.created_at)} · {who(e.created_by)}
                          {!scope ? ` · ${branchName(me, e.branch_id)}` : ""}
                          {e.note ? ` · ${e.note}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <span className="font-semibold text-rose-600 tabular-nums">{money(e.amount)}</span>
                      {me.isOwner && <DeleteExpenseButton id={e.id} />}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
