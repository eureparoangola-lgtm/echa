"use client";
import { useTranslations } from "next-intl";
import { Home, CarFront, CalendarPlus, LayoutGrid, UserRound } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";

const TABS = [
  { href: "/", key: "home", Icon: Home },
  { href: "/frota", key: "fleet", Icon: CarFront },
  { href: "/reservar", key: "book", Icon: CalendarPlus, primary: true },
  { href: "/servicos", key: "services", Icon: LayoutGrid },
  { href: "/conta", key: "account", Icon: UserRound },
] as const;

/** Bottom tab bar of the installed app (hidden in the browser). */
export function AppTabBar() {
  const t = useTranslations("tabs");
  const pathname = usePathname();
  if (pathname === "/app") return null;
  const active = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <nav
      aria-label="App"
      className="fixed inset-x-0 bottom-0 z-50 hidden border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur app:block"
    >
      <ul className="mx-auto grid h-16 max-w-lg grid-cols-5">
        {TABS.map(({ href, key, Icon, ...rest }) => {
          const on = active(href);
          if ("primary" in rest) {
            return (
              <li key={href} className="flex justify-center">
                <Link
                  href={href}
                  aria-current={on ? "page" : undefined}
                  className="-mt-6 flex flex-col items-center gap-1 text-[11px] font-semibold text-navy"
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-lg shadow-brand/40 ring-4 ring-white transition active:scale-95">
                    <Icon size={24} />
                  </span>
                  {t(key)}
                </Link>
              </li>
            );
          }
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={on ? "page" : undefined}
                className={`flex h-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition active:scale-95 ${
                  on ? "text-brand" : "text-slate-500"
                }`}
              >
                <Icon size={22} strokeWidth={on ? 2.4 : 1.8} />
                {t(key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
