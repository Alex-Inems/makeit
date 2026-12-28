import "server-only";

import { normalizeEmail } from "@/lib/auth/email";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function findAuthUserByEmail(email: string) {
  const admin = supabaseAdmin();
  const wanted = normalizeEmail(email);
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(error.message);
    const found = data.users.find((user) => normalizeEmail(user.email || "") === wanted);
    if (found) return found;
    if ((data.users?.length ?? 0) < 200) break;
  }
  return null;
}
