"use server";

import { cookies } from "next/headers";
import { BRANCH_COOKIE, getMe } from "@/lib/auth";

export async function setBranch(branchId: string) {
  const me = await getMe();
  const jar = await cookies();
  if (!me.isOwner || branchId === "all" || !me.branches.some((b) => b.id === branchId)) {
    jar.delete(BRANCH_COOKIE);
    return;
  }
  jar.set(BRANCH_COOKIE, branchId, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
}
