"use server";

import { timingSafeEqual } from "node:crypto";
import { createAdminClient, usernameToEmail } from "@/lib/supabase/server";
import { readText, USERNAME_HELP, USERNAME_RULE } from "@/lib/validate";
import type { ActionResult } from "@/lib/types";

const STARTER_PRICE_LIST: [string, number][] = [
  ["Passport photo (8 copies)", 100],
  ["Stamp size photo", 80],
  ["Photo print 4x6", 20],
  ["Photo print 5x7", 40],
  ["Photo print 8x12", 100],
  ["Photo print 12x18", 250],
  ["Lamination A4", 30],
  ["Lamination ID card", 20],
  ["Photo frame 8x12", 350],
  ["Photo frame 12x18", 600],
  ["Photo editing", 100],
  ["Xerox", 2],
];

function secretMatches(given: string) {
  const expected = process.env.SETUP_SECRET ?? "";
  if (!expected || expected.length < 12) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function createStudio(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  if (!secretMatches(readText(form, "secret"))) {
    return { ok: false, error: "Setup password is wrong (or SETUP_SECRET is not set / shorter than 12 letters)." };
  }

  const studioName = readText(form, "studio_name");
  const studioPhone = readText(form, "studio_phone");
  const studioAddress = readText(form, "studio_address");
  const shopNames = readText(form, "branches")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  const ownerName = readText(form, "owner_name");
  const username = readText(form, "username").toLowerCase();
  const password = String(form.get("password") ?? "");

  if (!studioName || !ownerName) return { ok: false, error: "Studio name and owner name are needed." };
  if (shopNames.length === 0) shopNames.push(studioName);
  if (!USERNAME_RULE.test(username)) return { ok: false, error: `Username: ${USERNAME_HELP}.` };
  if (password.length < 6) return { ok: false, error: "Password must be at least 6 letters." };

  const admin = createAdminClient();

  const { data: created, error: userError } = await admin.auth.admin.createUser({
    email: usernameToEmail(username),
    password,
    email_confirm: true,
    user_metadata: { username, full_name: ownerName },
  });
  if (userError || !created.user) {
    const taken = /already|exists|registered/i.test(userError?.message ?? "");
    return { ok: false, error: taken ? "This username is already taken. Try another." : userError?.message ?? "Could not create login." };
  }
  const userId = created.user.id;

  const { data: business, error: bizError } = await admin
    .from("businesses")
    .insert({ name: studioName, phone: studioPhone || null, address: studioAddress || null })
    .select("id")
    .single();
  if (bizError || !business) {
    await admin.auth.admin.deleteUser(userId);
    return { ok: false, error: bizError?.message ?? "Could not create studio." };
  }

  const cleanup = async () => {
    await admin.from("profiles").delete().eq("id", userId);
    await admin.auth.admin.deleteUser(userId);
    await admin.from("businesses").delete().eq("id", business.id);
  };

  const { error: branchError } = await admin.from("branches").insert(
    shopNames.map((name) => ({ business_id: business.id, name, phone: studioPhone || null, address: studioAddress || null })),
  );
  const { error: profileError } = await admin.from("profiles").insert({
    id: userId,
    business_id: business.id,
    branch_id: null,
    full_name: ownerName,
    username,
    role: "owner",
  });
  const { error: serviceError } = await admin.from("services").insert(
    STARTER_PRICE_LIST.map(([name, price], i) => ({ business_id: business.id, name, price, sort_order: i })),
  );

  const failed = branchError || profileError || serviceError;
  if (failed) {
    await cleanup();
    return { ok: false, error: failed.message };
  }

  return {
    ok: true,
    message: `Studio "${studioName}" is ready with ${shopNames.length} shop(s). Owner can now log in with username "${username}".`,
  };
}
