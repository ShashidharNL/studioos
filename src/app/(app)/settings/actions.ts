"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth";
import { createAdminClient, usernameToEmail } from "@/lib/supabase/server";
import { friendlyError, readMoney, readText, USERNAME_HELP, USERNAME_RULE } from "@/lib/validate";
import type { ActionResult } from "@/lib/types";

const BAN_FOREVER = "876000h";

async function done(supabase: Awaited<ReturnType<typeof requireOwner>>["supabase"], action: string, details: string): Promise<ActionResult> {
  await supabase.rpc("log_event", { p_action: action, p_details: details });
  revalidatePath("/", "layout");
  return { ok: true, message: "Saved ✅" };
}

// ---------- Shop details ----------

export async function saveBusiness(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const me = await requireOwner();
  const name = readText(form, "name");
  if (!name) return { ok: false, error: "Studio name is needed." };
  const { error } = await me.supabase
    .from("businesses")
    .update({
      name,
      phone: readText(form, "phone") || null,
      address: readText(form, "address") || null,
      receipt_note: readText(form, "receipt_note") || null,
    })
    .eq("id", me.business.id);
  if (error) return { ok: false, error: friendlyError(error) };
  return done(me.supabase, "Settings changed", "Studio details updated");
}

// ---------- Price list ----------

export async function saveService(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const me = await requireOwner();
  const id = readText(form, "id");
  const name = readText(form, "name");
  const price = readMoney(form, "price");
  if (!name) return { ok: false, error: "Write the item name." };
  if (!Number.isFinite(price) || price < 0) return { ok: false, error: "Price is not correct." };

  const { error } = id
    ? await me.supabase.from("services").update({ name, price }).eq("id", id)
    : await me.supabase.from("services").insert({ business_id: me.business.id, name, price, sort_order: 999 });
  if (error) return { ok: false, error: friendlyError(error) };
  return done(me.supabase, "Price list changed", `${id ? "Changed" : "Added"} ${name}: Rs ${price}`);
}

export async function setServiceActive(id: string, active: boolean): Promise<ActionResult> {
  const me = await requireOwner();
  const { data, error } = await me.supabase.from("services").update({ is_active: active }).eq("id", id).select("name").single();
  if (error) return { ok: false, error: friendlyError(error) };
  return done(me.supabase, "Price list changed", `${active ? "Showing" : "Hidden"}: ${data.name}`);
}

// ---------- Shops ----------

export async function saveBranch(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const me = await requireOwner();
  const id = readText(form, "id");
  const row = { name: readText(form, "name"), phone: readText(form, "phone") || null, address: readText(form, "address") || null };
  if (!row.name) return { ok: false, error: "Write the shop name." };
  const { error } = id
    ? await me.supabase.from("branches").update(row).eq("id", id)
    : await me.supabase.from("branches").insert({ ...row, business_id: me.business.id });
  if (error) return { ok: false, error: friendlyError(error) };
  return done(me.supabase, "Shop changed", `${id ? "Updated" : "Added"} shop ${row.name}`);
}

export async function setBranchActive(id: string, active: boolean): Promise<ActionResult> {
  const me = await requireOwner();
  if (!active && me.branches.filter((b) => b.id !== id).length === 0) {
    return { ok: false, error: "You need at least one open shop." };
  }
  if (!active) {
    const { count } = await me.supabase.from("profiles").select("id", { count: "exact", head: true }).eq("branch_id", id).eq("is_active", true);
    if (count) return { ok: false, error: "Move or turn off the staff of this shop first." };
  }
  const { data, error } = await me.supabase.from("branches").update({ is_active: active }).eq("id", id).select("name").single();
  if (error) return { ok: false, error: friendlyError(error) };
  return done(me.supabase, "Shop changed", `${active ? "Opened" : "Closed"} shop ${data.name}`);
}

// ---------- Staff (uses the admin client after the owner check) ----------

export async function addStaff(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const me = await requireOwner();
  const fullName = readText(form, "full_name");
  const username = readText(form, "username").toLowerCase();
  const password = String(form.get("password") ?? "");
  const branchId = readText(form, "branch_id");

  if (!fullName) return { ok: false, error: "Write the staff name." };
  if (!USERNAME_RULE.test(username)) return { ok: false, error: `Username: ${USERNAME_HELP}.` };
  if (password.length < 6) return { ok: false, error: "Password must be at least 6 letters." };
  if (!me.branches.some((b) => b.id === branchId)) return { ok: false, error: "Choose the shop." };

  const admin = createAdminClient();
  const { data: created, error } = await admin.auth.admin.createUser({
    email: usernameToEmail(username),
    password,
    email_confirm: true,
    user_metadata: { username, full_name: fullName },
  });
  if (error || !created.user) {
    const taken = /already|exists|registered/i.test(error?.message ?? "");
    return { ok: false, error: taken ? "This username is already taken. Try another (e.g. add a number)." : friendlyError(error) };
  }
  const { error: profileError } = await admin.from("profiles").insert({
    id: created.user.id,
    business_id: me.business.id,
    branch_id: branchId,
    full_name: fullName,
    username,
    role: "staff",
  });
  if (profileError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return { ok: false, error: friendlyError(profileError) };
  }
  return done(me.supabase, "Staff added", `${fullName} (${username})`);
}

async function staffOfMine(me: Awaited<ReturnType<typeof requireOwner>>, staffId: string) {
  const { data } = await me.supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", staffId)
    .eq("business_id", me.business.id)
    .maybeSingle();
  return data;
}

export async function updateStaff(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const me = await requireOwner();
  const id = readText(form, "id");
  const staff = await staffOfMine(me, id);
  if (!staff || staff.role !== "staff") return { ok: false, error: "Staff not found." };

  const fullName = readText(form, "full_name");
  const branchId = readText(form, "branch_id");
  const password = String(form.get("password") ?? "");
  if (!fullName) return { ok: false, error: "Write the staff name." };
  if (!me.branches.some((b) => b.id === branchId)) return { ok: false, error: "Choose the shop." };
  if (password && password.length < 6) return { ok: false, error: "New password must be at least 6 letters." };

  const admin = createAdminClient();
  const { error } = await admin.from("profiles").update({ full_name: fullName, branch_id: branchId }).eq("id", id);
  if (error) return { ok: false, error: friendlyError(error) };
  if (password) {
    const { error: pwError } = await admin.auth.admin.updateUserById(id, { password });
    if (pwError) return { ok: false, error: friendlyError(pwError) };
  }
  return done(me.supabase, "Staff changed", `${fullName}${password ? " (password changed)" : ""}`);
}

export async function setStaffActive(id: string, active: boolean): Promise<ActionResult> {
  const me = await requireOwner();
  const staff = await staffOfMine(me, id);
  if (!staff || staff.role !== "staff") return { ok: false, error: "Staff not found." };

  const admin = createAdminClient();
  const { error } = await admin.from("profiles").update({ is_active: active }).eq("id", id);
  if (error) return { ok: false, error: friendlyError(error) };
  // Turning off also blocks the login right away.
  await admin.auth.admin.updateUserById(id, { ban_duration: active ? "none" : BAN_FOREVER });
  return done(me.supabase, active ? "Staff turned on" : "Staff turned off", staff.full_name);
}

export async function changeMyPassword(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const me = await requireOwner();
  const password = String(form.get("password") ?? "");
  if (password.length < 6) return { ok: false, error: "Password must be at least 6 letters." };
  const { error } = await me.supabase.auth.updateUser({ password });
  if (error) return { ok: false, error: friendlyError(error) };
  return done(me.supabase, "Password changed", "Owner changed own password");
}
