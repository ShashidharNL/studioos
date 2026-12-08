"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient, usernameToEmail } from "@/lib/supabase/server";
import { BRANCH_COOKIE } from "@/lib/auth";
import type { ActionResult } from "@/lib/types";

export async function login(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const username = String(form.get("username") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!username || !password) return { ok: false, error: "Please enter your username and password." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: usernameToEmail(username), password });
  if (error) return { ok: false, error: "Wrong username or password. Please try again." };

  redirect("/");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  (await cookies()).delete(BRANCH_COOKIE);
  redirect("/login");
}
