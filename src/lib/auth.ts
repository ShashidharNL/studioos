import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import type { Branch, Business, Profile } from "./types";

export const BRANCH_COOKIE = "studio_branch";

/** The logged in person, their studio and shops. Redirects to /login if not logged in. */
export const getMe = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle<Profile>();
  if (!profile || !profile.is_active) redirect("/login?blocked=1");

  const [{ data: business }, { data: branches }] = await Promise.all([
    supabase.from("businesses").select("id, name, phone, address, receipt_note").single<Business>(),
    supabase.from("branches").select("*").order("created_at").overrideTypes<Branch[], { merge: false }>(),
  ]);
  if (!business) redirect("/login?blocked=1");

  const allBranches = branches ?? [];
  const activeBranches = allBranches.filter((b) => b.is_active);
  const isOwner = profile.role === "owner";

  return { supabase, profile, business, branches: activeBranches, allBranches, isOwner };
});

export type Me = Awaited<ReturnType<typeof getMe>>;

export async function requireOwner() {
  const me = await getMe();
  if (!me.isOwner) redirect("/");
  return me;
}

/**
 * Which shop the screens should show.
 * Staff: always their own shop. Owner: the shop picked in the top bar, or null = all shops.
 */
export async function getBranchScope(me: Me): Promise<string | null> {
  if (!me.isOwner) return me.profile.branch_id;
  if (me.branches.length === 1) return me.branches[0].id;
  const picked = (await cookies()).get(BRANCH_COOKIE)?.value;
  return me.branches.some((b) => b.id === picked) ? picked! : null;
}

export function branchName(me: Me, branchId: string | null | undefined) {
  return me.allBranches.find((b) => b.id === branchId)?.name ?? "";
}
