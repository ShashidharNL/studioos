import Link from "next/link";
import { branchName, getBranchScope, requireOwner } from "@/lib/auth";
import { showDateTime } from "@/lib/format";
import { Empty, PageTitle } from "@/components/ui";
import { Icon, type IconName } from "@/components/icons";

export const metadata = { title: "Who did what · StudioOS" };

type Entry = {
  id: number;
  branch_id: string | null;
  user_id: string | null;
  order_id: string | null;
  action: string;
  details: string | null;
  created_at: string;
};

const ICONS: Record<string, { icon: IconName; tone: string }> = {
  "Bill made": { icon: "receipt", tone: "bg-brand-50 text-brand-600" },
  "Money received": { icon: "download", tone: "bg-emerald-50 text-emerald-600" },
  "Payment removed": { icon: "alert", tone: "bg-amber-50 text-amber-600" },
  "Status changed": { icon: "history", tone: "bg-sky-50 text-sky-600" },
  "Expense added": { icon: "expense", tone: "bg-rose-50 text-rose-600" },
  "Expense deleted": { icon: "trash", tone: "bg-slate-100 text-slate-500" },
};

export default async function ActivityPage({ searchParams }: PageProps<"/activity">) {
  const person = String((await searchParams).person ?? "");
  const me = await requireOwner();
  const scope = await getBranchScope(me);

  let query = me.supabase.from("activity_log").select("*").order("created_at", { ascending: false }).limit(300);
  if (scope) query = query.eq("branch_id", scope);
  if (person) query = query.eq("user_id", person);
  const [{ data }, { data: team }] = await Promise.all([
    query.overrideTypes<Entry[], { merge: false }>(),
    me.supabase.from("profiles").select("id, full_name").order("full_name"),
  ]);
  const who = (id: string | null) => team?.find((t) => t.id === id)?.full_name ?? "—";
  const entries = data ?? [];

  return (
    <div>
      <PageTitle title="Who did what" sub="Latest 300 actions" />
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        <Link href="/activity" className="tab" data-on={!person}>
          Everyone
        </Link>
        {(team ?? []).map((t) => (
          <Link key={t.id} href={`/activity?person=${t.id}`} className="tab" data-on={person === t.id}>
            {t.full_name}
          </Link>
        ))}
      </div>

      {entries.length === 0 ? (
        <Empty icon="history" text="Nothing yet." />
      ) : (
        <ul className="card divide-y divide-slate-100 py-1 sm:py-2">
          {entries.map((e) => {
            const look = ICONS[e.action] ?? { icon: "clock" as const, tone: "bg-slate-100 text-slate-500" };
            const body = (
              <div className="flex gap-3">
                <span className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg ${look.tone}`}>
                  <Icon name={look.icon} className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900">
                    {e.action} <span className="font-normal text-slate-500">· {who(e.user_id)}</span>
                  </p>
                  {e.details && <p className="text-sm text-slate-600">{e.details}</p>}
                  <p className="mt-0.5 text-xs text-slate-400">
                    {showDateTime(e.created_at)}
                    {e.branch_id && !scope ? ` · ${branchName(me, e.branch_id)}` : ""}
                  </p>
                </div>
              </div>
            );
            return (
              <li key={e.id}>
                {e.order_id ? (
                  <Link href={`/bills/${e.order_id}`} className="-mx-2 block rounded-xl px-2 py-3 transition hover:bg-slate-50">{body}</Link>
                ) : (
                  <div className="py-3">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
