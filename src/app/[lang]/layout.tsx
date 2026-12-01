import type { Metadata, Viewport } from "next";
import { Heebo } from "next/font/google";
import Image from "next/image";
import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { SwRegister } from "@/components/sw-register";
import { LOCALES, SITE, isLocale } from "@/lib/config";
import "../globals.css";

const heebo = Heebo({ variable: "--font-heebo", subsets: ["hebrew", "latin"] });

export function generateStaticParams() {
  return LOCALES.map((l) => ({ lang: l }));
}

export async function generateMetadata(): Promise<Metadata> {
  const l = await lang();
  const locale = isLocale(l) ? l : "he";
  return {
    title: { default: SITE.name[locale], template: `%s · ${SITE.name[locale]}` },
    description: SITE.tagline[locale],
    appleWebApp: { capable: true, title: SITE.shortName[locale], statusBarStyle: "black-translucent" },
    icons: { apple: "/icons/apple-touch-icon.png", icon: "/icons/icon-192.png" },
  };
}

export const viewport: Viewport = {
  themeColor: SITE.themeColor,
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const l = await lang();
  if (!isLocale(l)) notFound();

  return (
    <html lang={l} dir={l === "he" ? "rtl" : "ltr"} className={`${heebo.variable} h-full antialiased`}>
      <body className="min-h-full">
        {/* Background: the future building plan */}
        <div aria-hidden className="fixed inset-0 -z-10">
          <Image src={SITE.backgroundImage} alt="" fill priority sizes="100vw" className="object-cover" />
          <div className="absolute inset-0" style={{ background: "var(--overlay)" }} />
        </div>
        {children}
        <SwRegister />
      </body>
    </html>
  );
}
