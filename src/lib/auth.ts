import "server-only";
import { supabaseConfigured } from "./supabase/config.ts";
import { userClient } from "./supabase/server.ts";

export type Customer = { id: string; phone: string | null; fullName: string | null };

/** The signed-in user (customer or staff), or null. Phone is in +E.164 form. */
export async function getCustomer(): Promise<Customer | null> {
  if (!supabaseConfigured()) return null;
  const db = await userClient();
  const { data } = await db.auth.getUser();
  const user = data.user;
  if (!user) return null;
  const { data: profile } = await db.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
  return {
    id: user.id,
    phone: user.phone ? `+${user.phone.replace(/^\+/, "")}` : null,
    fullName: profile?.full_name ?? null,
  };
}
