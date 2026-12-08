import { requireOwner } from "@/lib/auth";
import { PageTitle } from "@/components/ui";
import { Icon, type IconName } from "@/components/icons";
import type { Profile, Service } from "@/lib/types";
import { BranchSection, BusinessForm, PasswordForm, ServiceSection, StaffSection } from "./forms";

export const metadata = { title: "Settings · StudioOS" };

export default async function SettingsPage() {
  const me = await requireOwner();
  const [{ data: services }, { data: people }] = await Promise.all([
    me.supabase.from("services").select("id, name, price, sort_order, is_active").order("sort_order").order("name").overrideTypes<Service[], { merge: false }>(),
    me.supabase.from("profiles").select("*").order("created_at").overrideTypes<Profile[], { merge: false }>(),
  ]);

  return (
    <div className="space-y-8">
      <PageTitle title="Settings" />
      <Section icon="tag" title="Price list" sub="Items shown on the New Bill screen. Staff can still change the price on a bill.">
        <ServiceSection services={services ?? []} />
      </Section>
      <Section icon="users" title="Staff" sub="Each staff member gets their own login and sees only their shop.">
        <StaffSection
          staff={(people ?? []).filter((p) => p.role === "staff")}
          branches={me.branches.map((b) => ({ id: b.id, name: b.name }))}
        />
      </Section>
      <Section icon="store" title="Shops" sub="Phone and address of each shop are shown on WhatsApp bills.">
        <BranchSection branches={me.allBranches} />
      </Section>
      <Section icon="camera" title="Studio details">
        <BusinessForm business={me.business} />
      </Section>
      <Section icon="key" title="My password" sub={`You log in as "${me.profile.username}".`}>
        <PasswordForm />
      </Section>
    </div>
  );
}

function Section({ icon, title, sub, children }: { icon: IconName; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 lg:grid-cols-[260px_1fr] lg:gap-8">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
          <Icon name={icon} className="size-[18px]" />
        </span>
        <div>
          <h2 className="card-title">{title}</h2>
          {sub && <p className="mt-0.5 text-sm text-slate-500">{sub}</p>}
        </div>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
