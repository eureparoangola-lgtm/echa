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
    appleWebApp: { capable: true, title: "E.CHABANGO", statusBarStyle: "black-translucent" },
  };
}

export const viewport: Viewport = { themeColor: "#071d4f" };

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return (
    <html lang={locale === "pt" ? "pt-AO" : "en"} className={cairo.variable}>
      <head>
        {/* Keep the browser's install offer until React is ready to show our own banner. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__bip=e;window.dispatchEvent(new Event('bip'))});",
          }}
        />
      </head>
      <body className="flex min-h-dvh flex-col">
        <NextIntlClientProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <WhatsAppFloat />
          <InstallBanner />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
