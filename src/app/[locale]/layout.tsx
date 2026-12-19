import type { Metadata, Viewport } from "next";
import { Cairo } from "next/font/google";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { IOS_STARTUP_IMAGES } from "@/lib/startup-images";

// Runs before the first paint.
// - Pages under /app are the installed app: html.app is set, and the splash plays once per launch.
// - When the installed app lands on a website page (an old shortcut or notification), it moves to the
//   matching app screen.
// - The browser's install offer is kept for our own install banner.
const BOOT_SCRIPT = `(function(){try{var d=document.documentElement,l=location,p=l.pathname,s=sessionStorage;
var en=/^\\/en(\\/|$)/.test(p),b=en?p.slice(3)||'/':p,pre=en?'/en':'';
var sa=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
var inApp=/^\\/app(\\/|$)/.test(b);
if(sa&&!inApp&&!/^\\/(admin|motorista|reserva)(\\/|$)/.test(b)){
var m=b==='/'?'/app/inicio':/^\\/frota/.test(b)?'/app'+b:/^\\/reservar(\\/|$)/.test(b)&&!/obrigado/.test(b)?'/app/reservar':/^\\/conta/.test(b)?'/app/perfil':/^\\/servicos/.test(b)?'/app/eventos':'/app/inicio';
l.replace(pre+m+(m==='/app/reservar'?l.search:''));return}
if(inApp){d.classList.add('app');if(sa)d.classList.add('standalone');
if(s.getItem('ech-splash'))d.classList.add('splash-done');else s.setItem('ech-splash','1');}}catch(e){}})();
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

export const viewport: Viewport = { themeColor: "#030c24", viewportFit: "cover" };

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
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
