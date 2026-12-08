import Link from "next/link";
import { branchName, getBranchScope, getMe } from "@/lib/auth";
import { Empty, ORDER_SELECT, OrderRow, PageTitle } from "@/components/ui";
import type { OrderWithCustomer } from "@/lib/types";
import { Icon } from "@/components/icons";
import { SearchBox } from "./search-box";

export const metadata = { title: "Bills · StudioOS" };

const PAGE_SIZE = 30;
const FILTERS = [
  { key: "", label: "All" },
  { key: "working", label: "Working" },
  { key: "ready", label: "Ready" },
  { key: "delivered", label: "Given" },
  { key: "due", label: "Due" },
  { key: "cancelled", label: "Cancelled" },
];

export default async function BillsPage({ searchParams }: PageProps<"/bills">) {
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim();
  const status = String(sp.status ?? "");
  const page = Math.max(1, Number(sp.page) || 1);

  const me = await getMe();
  const scope = await getBranchScope(me);
  const { supabase } = me;

  let query = supabase.from("orders").select(ORDER_SELECT).order("created_at", { ascending: false });
  if (scope) query = query.eq("branch_id", scope);
  if (status === "due") query = query.gt("balance", 0).neq("status", "cancelled");
  else if (status) query = query.eq("status", status);

  if (q) {
    const digits = q.replace(/\D/g, "");
    const safe = q.replace(/[%,()*]/g, " ");
    const { data: customers } = await supabase
      .from("customers")
      .select("id")
      .or(`name.ilike.%${safe}%${digits.length >= 3 ? `,phone.ilike.%${digits}%` : ""}`)
      .limit(200);
    const ids = (customers ?? []).map((c) => c.id);
    const parts: string[] = [];
    if (ids.length) parts.push(`customer_id.in.(${ids.join(",")})`);
    if (digits && digits === q && digits.length <= 7) parts.push(`order_no.eq.${Number(digits)}`);
    query = parts.length ? query.or(parts.join(",")) : query.eq("order_no", -1);
  }

  const from = (page - 1) * PAGE_SIZE;
  const { data: orders } = await query.range(from, from + PAGE_SIZE).overrideTypes<OrderWithCustomer[], { merge: false }>();
  const list = (orders ?? []).slice(0, PAGE_SIZE);
  const hasMore = (orders ?? []).length > PAGE_SIZE;

  const link = (patch: Record<string, string | number>) => {
    const params = new URLSearchParams({ ...(q && { q }), ...(status && { status }), ...Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, String(v)])) });
    for (const [k, v] of [...params]) if (!v || (k === "page" && v === "1")) params.delete(k);
    const s = params.toString();
    return `/bills${s ? `?${s}` : ""}`;
  };

  return (
    <div>
      <PageTitle
        title="Bills"
        sub={scope ? branchName(me, scope) : "All shops"}
        action={
          <Link href="/new" className="btn-primary">
            <Icon name="plus" className="size-[18px]" strokeWidth={2.25} />New
          </Link>
        }
      />
      <SearchBox initial={q} />
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {FILTERS.map((f) => (
          <Link key={f.key} href={link({ status: f.key, page: 1 })} className="tab" data-on={status === f.key}>
            {f.label}
          </Link>
        ))}
      </div>

      {list.length === 0 ? (
        <Empty icon="search" text={q ? `No bills found for "${q}"` : "No bills here."} />
      ) : (
        <div className="card py-1 sm:py-2">
          {list.map((o) => (
            <OrderRow key={o.id} order={o} shop={!scope ? branchName(me, o.branch_id) : undefined} />
          ))}
        </div>
      )}

      <div className="mt-4 flex justify-between">
        {page > 1 ? (
          <Link href={link({ page: page - 1 })} className="btn-outline">
            <Icon name="chevronLeft" className="size-4" />Newer
          </Link>
        ) : (
          <span />
        )}
        {hasMore && (
          <Link href={link({ page: page + 1 })} className="btn-outline">
            Older<Icon name="chevronRight" className="size-4" />
          </Link>
        )}
      </div>
    </div>
  );
}
