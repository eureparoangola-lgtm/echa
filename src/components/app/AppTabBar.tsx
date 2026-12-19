"use client";
import { useTranslations } from "next-intl";
import { Home, CarFront, CalendarHeart, MapPinned, UserRound } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";

const TABS = [
  { href: "/app/inicio", key: "home", Icon: Home },
  { href: "/app/frota", key: "fleet", Icon: CarFront },
  { href: "/app/eventos", key: "events", Icon: CalendarHeart },
  { href: "/app/viagens", key: "trips", Icon: MapPinned },
  { href: "/app/perfil", key: "profile", Icon: UserRound },
] as const;

/** Screens with their own bottom bar (or none): the tab bar steps aside. */
const HIDDEN = [/^\/app$/, /^\/app\/frota\/(?!comparar)[^/]+$/, /^\/app\/reservar/, /^\/app\/eventos\/cortejo/];

export function AppTabBar() {
  const t = useTranslations("tabs");
  const pathname = usePathname();
  if (HIDDEN.some((r) => r.test(pathname))) return null;

  return (
    <nav
      aria-label="App"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-night/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl"
    >
      <ul className="mx-auto grid h-16 max-w-lg grid-cols-5">
        {TABS.map(({ href, key, Icon }) => {
          const on = pathname.startsWith(href);
          return (
            <li key={href} className="relative">
              {on && <span className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-gradient-to-r from-brand to-cyan" />}
              <Link
                href={href}
                aria-current={on ? "page" : undefined}
                className={`flex h-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition active:scale-95 ${
                  on ? "text-cyan" : "text-white/50"
                }`}
              >
                <Icon size={22} strokeWidth={on ? 2.3 : 1.7} />
                {t(key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
