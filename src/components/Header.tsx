"use client";
import { useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Menu, X, Phone, UserRound } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { BUSINESS } from "@/lib/business";

const NAV = [
  { href: "/", key: "home" },
  { href: "/frota", key: "fleet" },
  { href: "/servicos", key: "services" },
  { href: "/empresa", key: "company" },
  { href: "/contactos", key: "contacts" },
] as const;

export function Header() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const other = locale === "pt" ? "en" : "pt";

  return (
    <header className="sticky top-0 z-40 bg-navy pt-[env(safe-area-inset-top)] text-white shadow-lg shadow-navy/20 app:hidden">
      <div className="container-x flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2" onClick={() => setOpen(false)}>
          <Image src="/brand/logo.webp" alt={BUSINESS.name} width={44} height={52} priority />
          <span className="hidden text-sm font-bold tracking-widest sm:inline">E.CHABANGO</span>
        </Link>

        <nav className="hidden items-center gap-6 lg:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`text-sm font-medium transition hover:text-cyan ${
                pathname === n.href ? "text-cyan" : "text-white/85"
              }`}
            >
              {t(n.key)}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href={pathname}
            locale={other}
            className="rounded-full border border-white/25 px-3 py-1.5 text-xs font-bold uppercase hover:bg-white/10"
            aria-label={t("switchTo")}
            title={t("switchTo")}
          >
            {other}
          </Link>
          <Link
            href="/conta"
            className="rounded-full p-2 text-white/85 hover:bg-white/10 hover:text-cyan"
            aria-label={t("account")}
            title={t("account")}
          >
            <UserRound size={20} />
          </Link>
          <Link href="/reservar" className="btn-primary hidden py-2 sm:inline-flex">
            {t("book")}
          </Link>
          <button
            type="button"
            className="rounded-lg p-2 hover:bg-white/10 lg:hidden"
            aria-label={open ? t("close") : t("menu")}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-white/10 bg-navy lg:hidden" aria-label="Mobile">
          <div className="container-x flex flex-col py-3">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className="py-3 text-base font-medium text-white/90 hover:text-cyan"
              >
                {t(n.key)}
              </Link>
            ))}
            <Link href="/conta" onClick={() => setOpen(false)} className="py-3 text-white/90">
              {t("account")}
            </Link>
            <Link href="/reserva" onClick={() => setOpen(false)} className="py-3 text-white/90">
              {t("manage")}
            </Link>
            <div className="mt-2 flex gap-2 pb-2">
              <Link href="/reservar" onClick={() => setOpen(false)} className="btn-primary flex-1">
                {t("book")}
              </Link>
              <a href={`tel:${BUSINESS.phone.replace(/\s/g, "")}`} className="btn-ghost">
                <Phone size={16} />
              </a>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
