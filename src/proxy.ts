import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, isLocale, type Locale } from "@/lib/config";
import { SUPABASE_KEY, SUPABASE_URL, supabaseConfigured } from "@/lib/supabase/env";

const LANG_COOKIE = "lang";

function preferredLocale(req: NextRequest): Locale {
  const saved = req.cookies.get(LANG_COOKIE)?.value;
  if (isLocale(saved)) return saved;
  const accept = req.headers.get("accept-language") ?? "";
  const first = accept.split(",")[0]?.trim().slice(0, 2).toLowerCase();
  if (first === "en") return "en";
  return DEFAULT_LOCALE;
}

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const segment = pathname.split("/")[1];

  // 1. Every page lives under /he or /en.
  if (!isLocale(segment)) {
    const url = req.nextUrl.clone();
    url.pathname = `/${preferredLocale(req)}${pathname === "/" ? "" : pathname}`;
    url.search = search;
    return NextResponse.redirect(url);
  }

  let res = NextResponse.next({ request: req });

  // 2. Keep the admin's Supabase session fresh.
  if (supabaseConfigured && pathname.startsWith(`/${segment}/admin`)) {
    const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (list) => {
          for (const { name, value } of list) req.cookies.set(name, value);
          res = NextResponse.next({ request: req });
          for (const { name, value, options } of list) res.cookies.set(name, value, options);
        },
      },
    });
    await supabase.auth.getUser();
  }

  // 3. Remember the chosen language (used when the PWA opens at "/").
  if (req.cookies.get(LANG_COOKIE)?.value !== segment) {
    res.cookies.set(LANG_COOKIE, segment, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/|auth/|calendar\\.ics|sw\\.js|manifest\\.webmanifest|icons/|.*\\.[a-zA-Z0-9]+$).*)"],
};
