import { notFound } from "next/navigation";
import { branchName, getMe } from "@/lib/auth";
import { money, showDate } from "@/lib/format";
import { whatsappLink } from "@/lib/whatsapp";
import { OrderRow, StatCard } from "@/components/ui";
import { Icon } from "@/components/icons";
import type { Customer, OrderWithCustomer } from "@/lib/types";

export default async function CustomerPage({ params }: PageProps<"/customers/[id]">) {
  const { id } = await params;
  const me = await getMe();
  const { data: customer } = await me.supabase.from("customers").select("*").eq("id", id).maybeSingle<Customer>();
  if (!customer) notFound();

  const { data } = await me.supabase
    .from("orders")
    .select("*, customer:customers(id, name, phone)")
    .eq("customer_id", id)
    .order("created_at", { ascending: false })
    .limit(200)
    .overrideTypes<OrderWithCustomer[], { merge: false }>();
  const orders = data ?? [];
  const active = orders.filter((o) => o.status !== "cancelled");
  const spent = active.reduce((s, o) => s + Number(o.total), 0);
  const due = active.reduce((s, o) => s + Number(o.balance), 0);

  return (
    <div className="space-y-5">
      <section className="card flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xl font-semibold text-brand-700">
            {customer.name.trim().charAt(0).toUpperCase() || "#"}
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-semibold tracking-tight text-slate-900">{customer.name}</h1>
            <p className="text-sm text-slate-500">{customer.phone} · Customer since {showDate(customer.created_at)}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <a href={`tel:${customer.phone}`} className="btn-outline">
            <Icon name="phone" className="size-4" />Call
          </a>
          <a href={whatsappLink(customer.phone, `Hello ${customer.name} 🙏\n\n— ${me.business.name}`)} target="_blank" rel="noreferrer" className="btn-green">
            <Icon name="message" className="size-4" />WhatsApp
          </a>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard icon="receipt" label="Bills" value={String(active.length)} />
        <StatCard icon="trendingUp" label="Total spent" value={money(spent)} tone="green" />
        <StatCard icon="wallet" label="Due" value={money(due)} tone={due > 0 ? "red" : "green"} />
      </div>

      <section className="card py-1 sm:py-2">
        {orders.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">No bills you can see for this customer.</p>
        ) : (
          orders.map((o) => <OrderRow key={o.id} order={o} shop={me.isOwner ? branchName(me, o.branch_id) : undefined} />)
        )}
      </section>
    </div>
  );
}
