import Link from "next/link";
import { getMe } from "@/lib/auth";
import { logout } from "@/app/login/actions";
import { PageTitle } from "@/components/ui";
import { Icon, type IconName } from "@/components/icons";

export const metadata = { title: "More · StudioOS" };

export default async function MenuPage() {
  const me = await getMe();
  const items: { href: string; icon: IconName; label: string; sub: string }[] = [
    { href: "/expenses", icon: "expense", label: "Expenses", sub: "Add and see money spent" },
    { href: "/dues", icon: "wallet", label: "Money Due", sub: "Customers who still have to pay" },
    ...(me.isOwner
      ? [
          { href: "/report", icon: "chart" as const, label: "Report", sub: "Day, week and month totals" },
          { href: "/activity", icon: "history" as const, label: "Who did what", sub: "Every bill, payment and change" },
          { href: "/settings", icon: "settings" as const, label: "Settings", sub: "Price list, staff, shops" },
        ]
      : []),
  ];

  return (
    <div>
      <PageTitle title="More" />
      <ul className="card divide-y divide-slate-100 p-0 sm:p-0">
        {items.map((i) => (
          <li key={i.href}>
            <Link href={i.href} className="flex items-center gap-4 px-4 py-4 transition first:rounded-t-2xl hover:bg-slate-50">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <Icon name={i.icon} className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-slate-900">{i.label}</span>
                <span className="block truncate text-sm text-slate-500">{i.sub}</span>
              </span>
              <Icon name="chevronRight" className="size-4 text-slate-300" />
            </Link>
          </li>
        ))}
      </ul>
      <form action={logout} className="mt-6">
        <button className="btn-danger w-full">
          <Icon name="logout" className="size-[18px]" />Logout
        </button>
      </form>
    </div>
  );
}
