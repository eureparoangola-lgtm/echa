"use client";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { MessageCircle } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { whatsappLink } from "@/lib/whatsapp";

/** Compact top bar of the installed app (hidden in the browser). Sits below the status bar. */
export function AppTopBar() {
  const t = useTranslations("nav");
  const tc = useTranslations("common");
  const locale = useLocale();
  const pathname = usePathname();
  const other = locale === "pt" ? "en" : "pt";
  if (pathname === "/app") return null;
  return (
    <header className="sticky top-0 z-40 hidden bg-navy pt-[env(safe-area-inset-top)] text-white shadow-md shadow-navy/20 app:block">
      <div className="flex h-14 items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2">
          <Image src="/brand/logo.webp" alt="E.CHABANGO" width={30} height={36} />
          <span className="text-sm font-bold tracking-widest">E.CHABANGO</span>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href={pathname}
            locale={other}
            className="rounded-full border border-white/25 px-3 py-1 text-xs font-bold uppercase"
            aria-label={t("switchTo")}
          >
            {other}
          </Link>
          <a
            href={whatsappLink("Olá E.CHABANGO!")}
            target="_blank"
            rel="noreferrer"
            aria-label={tc("whatsapp")}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#25d366] text-white"
          >
            <MessageCircle size={18} />
          </a>
        </div>
      </div>
    </header>
  );
}
