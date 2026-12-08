import { getBranchScope, getMe } from "@/lib/auth";
import { PageTitle } from "@/components/ui";
import { todayIST } from "@/lib/format";
import type { Service } from "@/lib/types";
import { NewBillForm } from "./new-bill-form";

export const metadata = { title: "New Bill · StudioOS" };

export default async function NewBillPage() {
  const me = await getMe();
  const scope = await getBranchScope(me);
  const { data: services } = await me.supabase
    .from("services")
    .select("id, name, price, sort_order, is_active")
    .eq("is_active", true)
    .order("sort_order")
    .order("name")
    .overrideTypes<Service[], { merge: false }>();

  const branches = me.isOwner
    ? me.branches.map((b) => ({ id: b.id, name: b.name }))
    : me.branches.filter((b) => b.id === me.profile.branch_id).map((b) => ({ id: b.id, name: b.name }));

  if (branches.length === 0) {
    return <p className="card text-center text-sm font-medium text-rose-700">No shop is linked to your account. Please ask the owner.</p>;
  }

  return (
    <div>
      <PageTitle title="New Bill" />
      <NewBillForm
        services={services ?? []}
        branches={branches}
        defaultBranch={scope ?? branches[0].id}
        today={todayIST()}
        tomorrow={todayIST(1)}
      />
    </div>
  );
}
