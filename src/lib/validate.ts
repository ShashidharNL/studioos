export const USERNAME_RULE = /^[a-z0-9._]{3,30}$/;
export const USERNAME_HELP = "3 to 30 small letters or numbers, no spaces (dot and _ allowed)";

export function readText(form: FormData, key: string) {
  return String(form.get(key) ?? "").trim();
}

export function readMoney(form: FormData, key: string) {
  const raw = readText(form, key);
  if (raw === "") return 0;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
}

/** Turns a Supabase/Postgres error into a short message for the screen. */
export function friendlyError(error: { message?: string } | null | undefined) {
  const msg = error?.message ?? "";
  if (!msg) return "Something went wrong. Please try again.";
  if (/fetch failed|network/i.test(msg)) return "No internet. Please check the connection and try again.";
  if (/permission denied|row-level security/i.test(msg)) return "You are not allowed to do this.";
  if (/duplicate key/i.test(msg)) return "This already exists.";
  return msg;
}
