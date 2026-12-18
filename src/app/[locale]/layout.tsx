import type { Metadata, Viewport } from "next";
import { Cairo } from "next/font/google";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { InstallBanner } from "@/components/InstallBanner";
import { AppSplash } from "@/components/AppSplash";
import { AppTopBar } from "@/components/AppTopBar";
import { AppTabBar } from "@/components/AppTabBar";
import { IOS_STARTUP_IMAGES } from "@/lib/startup-images";

// Runs before the first paint: marks the installed app (html.app) and whether the splash was already shown
// in this launch. "?app=1" previews the app look in a normal browser tab.
const BOOT_SCRIPT = `(function(){try{var d=document.documentElement,s=sessionStorage;
if(location.search.indexOf('app=1')>-1)s.setItem('ech-app','1');
if(location.search.indexOf('app=0')>-1)s.removeItem('ech-app');
if(matchMedia('(display-mode: standalone)').matches||navigator.standalone===true||s.getItem('ech-app'))d.classList.add('app');
if(s.getItem('ech-splash'))d.classList.add('splash-done');else s.setItem('ech-splash','1');}catch(e){}})();
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__bip=e;window.dispatchEvent(new Event('bip'))});`;
import "../globals.css";

const cairo = Cairo({ subsets: ["latin"], variable: "--font-cairo", display: "swap" });

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return {
    metadataBase: new URL(site),
    title: { default: t("title"), template: "%s · E.CHABANGO" },
    description: t("description"),
    alternates: { languages: { pt: "/", en: "/en" } },
    openGraph: { title: t("title"), description: t("description"), images: ["/brand/logo-512.png"] },
    appleWebApp: { capable: true, title: "E.CHABANGO", statusBarStyle: "black-translucent", startupImage: IOS_STARTUP_IMAGES },
  };
}

export const viewport: Viewport = { themeColor: "#071d4f", viewportFit: "cover" };

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return (
    <html lang={locale === "pt" ? "pt-AO" : "en"} className={cairo.variable} suppressHydrationWarning>
      <head>
        {/* App mode, splash state, and the browser's install offer kept for our own banner. */}
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <NextIntlClientProvider>
          <AppSplash />
          <Header />
          <AppTopBar />
          <main className="flex-1 app:pb-[calc(6rem+env(safe-area-inset-bottom))]">{children}</main>
          <Footer />
          <AppTabBar />
          <WhatsAppFloat />
          <InstallBanner />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
