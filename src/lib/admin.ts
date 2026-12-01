import "server-only";
import { connection } from "next/server";
import { createSessionClient } from "./supabase/server";

/** The signed-in user (if any) and whether their email is on the admins list. */
export async function getAdminSession() {
  // Auth checks read the clock (token expiry), so this must run at request time,
  // not during prerender/prefetch.
  await connection();
  const supabase = await createSessionClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const email = user?.email?.toLowerCase() ?? null;
  if (!email) return { supabase, email: null, isAdmin: false };
  const { data } = await supabase.rpc("is_admin");
  return { supabase, email, isAdmin: data === true };
}

/** Throws unless the caller is an admin. RLS enforces this too; this gives a clean error. */
export async function requireAdmin() {
  const session = await getAdminSession();
  if (!session.isAdmin) throw new Error("Not authorized");
  return session;
}
