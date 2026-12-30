import { readPortalAccountsAsync } from "@/lib/portal-auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type ContactField = "email" | "phone";

export const CONTACT_TAKEN: Record<ContactField, string> = {
  email: "An account with this email already exists.",
  phone: "An account with this mobile number already exists.",
};

/** Same shape for every stored number: the last 10 digits, without +91 or spaces. */
const tenDigits = (phone: string) => phone.replace(/\D/g, "").slice(-10);

/**
 * Does an account already use this email or mobile number?
 * Answers false when it can't tell (no service key, or the query fails);
 * Supabase still refuses a repeated email when the account is created.
 */
export async function isContactTaken(field: ContactField, raw: string): Promise<boolean> {
  const value = field === "email" ? raw.trim().toLowerCase() : tenDigits(raw);
  if (!value) return false;

  if (isSupabaseConfigured()) {
    const admin = createAdminSupabaseClient();
    if (!admin) return false;
    const { data, error } = await admin.from("users").select("id").eq(field, value).limit(1);
    return !error && (data?.length ?? 0) > 0;
  }

  const accounts = await readPortalAccountsAsync();
  return accounts.some((a) =>
    field === "email" ? a.email.toLowerCase() === value : tenDigits(a.phone ?? "") === value
  );
}
