import "server-only";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getAdminSession } from "@/lib/admin";
import type { Locale } from "@/lib/config";
import { getDictionary } from "@/lib/i18n";
import { supabaseConfigured } from "@/lib/supabase/env";

type Client = Awaited<ReturnType<typeof getAdminSession>>["supabase"];

/** Renders children only for admins; everyone else is sent to the sign-in page. */
export async function AdminGate({
  locale,
  children,
}: {
  locale: Locale;
  children: (supabase: Client) => Promise<ReactNode>;
}) {
  if (!supabaseConfigured) return <p className="card p-6">{getDictionary(locale).admin.notConfigured}</p>;
  const { supabase, isAdmin } = await getAdminSession();
  if (!isAdmin) redirect(`/${locale}/admin`);
  return <>{await children(supabase)}</>;
}
