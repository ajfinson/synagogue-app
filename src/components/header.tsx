import Image from "next/image";
import Link from "next/link";
import { SITE, type Locale } from "@/lib/config";
import { getDictionary } from "@/lib/i18n";

/** Logo, name and language switch. `path` is the route below the locale, e.g. "/admin". */
export function Header({ locale, path = "", children }: { locale: Locale; path?: string; children?: React.ReactNode }) {
  const d = getDictionary(locale);
  const other: Locale = locale === "he" ? "en" : "he";
  return (
    <header className="mx-auto flex w-full max-w-3xl items-center gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-6 text-white">
      <Link href={`/${locale}`} className="flex min-w-0 items-center gap-3">
        <Image
          src={SITE.logo}
          alt=""
          width={56}
          height={56}
          className="size-14 shrink-0 rounded-full bg-white/95 p-1 shadow-md"
          priority
        />
        <div className="min-w-0">
          <p className="truncate text-xl font-bold leading-tight drop-shadow">{SITE.name[locale]}</p>
          <p className="truncate text-sm text-white/85 drop-shadow">{SITE.tagline[locale]}</p>
        </div>
      </Link>
      <div className="ms-auto flex shrink-0 items-center gap-2">
        {children}
        {!path.startsWith("/admin") && (
          <Link
            href={`/${locale}/admin`}
            aria-label={d.admin.title}
            title={d.admin.title}
            className="flex items-center gap-1.5 rounded-full border border-white/40 bg-white/15 px-3 py-1.5 text-sm font-medium backdrop-blur hover:bg-white/25"
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            <span className="max-sm:sr-only">{d.admin.title}</span>
          </Link>
        )}
        <Link
          href={`/${other}${path}`}
          hrefLang={other}
          className="rounded-full border border-white/40 bg-white/15 px-3 py-1.5 text-sm font-medium backdrop-blur hover:bg-white/25"
        >
          {d.language}
        </Link>
      </div>
    </header>
  );
}
