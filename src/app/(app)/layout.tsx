import { getBranchScope, getMe } from "@/lib/auth";
import { logout } from "@/app/login/actions";
import { Logo } from "@/components/icons";
import { BottomNav, SideNav } from "./nav";
import { BranchPicker } from "./branch-picker";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const me = await getMe();
  const scope = await getBranchScope(me);
  const myShop = me.branches.find((b) => b.id === me.profile.branch_id)?.name;
  const role = me.isOwner ? "Owner" : myShop ?? "Staff";

  return (
    <div className="min-h-screen pb-24 md:pb-0 md:pl-64">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Logo className="size-9 md:hidden" />
            <div className="min-w-0">
              <p className="truncate text-[15px] font-semibold leading-tight tracking-tight text-slate-900">{me.business.name}</p>
              <p className="truncate text-xs text-slate-500">
                {me.profile.full_name} · {role}
              </p>
            </div>
          </div>
          {me.isOwner && me.branches.length > 1 && (
            <BranchPicker branches={me.branches.map((b) => ({ id: b.id, name: b.name }))} value={scope ?? "all"} />
          )}
        </div>
      </header>

      <SideNav isOwner={me.isOwner} logout={logout} name={me.profile.full_name} role={role} />
      <main className="mx-auto max-w-6xl px-4 py-5 md:px-8 md:py-8">{children}</main>
      <BottomNav />
    </div>
  );
}
