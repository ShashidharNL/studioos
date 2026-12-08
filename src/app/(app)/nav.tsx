"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, Logo, type IconName } from "@/components/icons";

type NavItem = { href: string; icon: IconName; label: string };

const MAIN: NavItem[] = [
  { href: "/", icon: "home", label: "Home" },
  { href: "/bills", icon: "receipt", label: "Bills" },
  { href: "/new", icon: "plus", label: "New Bill" },
  { href: "/dues", icon: "wallet", label: "Money Due" },
  { href: "/expenses", icon: "expense", label: "Expenses" },
];

const OWNER: NavItem[] = [
  { href: "/report", icon: "chart", label: "Report" },
  { href: "/activity", icon: "history", label: "Who did what" },
  { href: "/settings", icon: "settings", label: "Settings" },
];

function isActive(path: string, href: string) {
  return href === "/" ? path === "/" : path === href || path.startsWith(href + "/");
}

export function SideNav({
  isOwner,
  logout,
  name,
  role,
}: {
  isOwner: boolean;
  logout: () => Promise<void>;
  name: string;
  role: string;
}) {
  const path = usePathname();
  const link = (item: NavItem) => {
    const on = isActive(path, item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={on ? "page" : undefined}
        className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
          on ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        }`}
      >
        <Icon name={item.icon} className={`size-[18px] ${on ? "text-brand-600" : "text-slate-400 group-hover:text-slate-600"}`} />
        {item.label}
      </Link>
    );
  };

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200/80 bg-white md:flex">
      <div className="flex h-16 items-center gap-2.5 border-b border-slate-200/80 px-5">
        <Logo className="size-8" />
        <span className="text-[17px] font-semibold tracking-tight text-slate-900">StudioOS</span>
      </div>

      <div className="px-3 pt-4">
        <Link href="/new" className="btn-primary w-full">
          <Icon name="plus" className="size-[18px]" strokeWidth={2.25} />
          New Bill
        </Link>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        <div className="space-y-0.5">
          <p className="eyebrow mb-2 px-3">Daily work</p>
          {MAIN.filter((i) => i.href !== "/new").map(link)}
        </div>
        {isOwner && (
          <div className="space-y-0.5">
            <p className="eyebrow mb-2 px-3">Owner</p>
            {OWNER.map(link)}
          </div>
        )}
      </nav>

      <div className="flex items-center gap-3 border-t border-slate-200/80 p-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">
          {name.trim().charAt(0).toUpperCase() || "?"}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-slate-900">{name}</span>
          <span className="block truncate text-xs text-slate-500">{role}</span>
        </span>
        <form action={logout}>
          <button className="icon-btn" aria-label="Logout" title="Logout">
            <Icon name="logout" className="size-[18px]" />
          </button>
        </form>
      </div>
    </aside>
  );
}

const BOTTOM: NavItem[] = [
  { href: "/", icon: "home", label: "Home" },
  { href: "/bills", icon: "receipt", label: "Bills" },
  { href: "/new", icon: "plus", label: "New Bill" },
  { href: "/dues", icon: "wallet", label: "Due" },
  { href: "/menu", icon: "menu", label: "More" },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {BOTTOM.map((item) => {
          const on = isActive(path, item.href) || (item.href === "/menu" && ["/expenses", "/report", "/settings", "/activity", "/customers"].some((p) => path.startsWith(p)));
          if (item.href === "/new") {
            return (
              <Link key={item.href} href={item.href} className="flex flex-col items-center justify-center py-1.5">
                <span className="-mt-7 flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-700/30 ring-4 ring-white transition active:scale-95">
                  <Icon name="plus" className="size-6" strokeWidth={2.5} />
                </span>
                <span className="mt-1 text-[11px] font-semibold text-brand-700">{item.label}</span>
              </Link>
            );
          }
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={on ? "page" : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition ${on ? "text-brand-700" : "text-slate-500"}`}
            >
              {on && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-brand-600" />}
              <Icon name={item.icon} className="size-[22px]" strokeWidth={on ? 2.1 : 1.75} />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
