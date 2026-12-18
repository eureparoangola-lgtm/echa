import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { BUSINESS } from "@/lib/business";
import { SERVICES } from "@/lib/types";

export function Footer() {
  const t = useTranslations();
  const locale = useLocale() as "pt" | "en";
  return (
    <footer className="bg-navy-900 text-white/80 app:hidden">
      <div className="container-x grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Image src="/brand/logo.webp" alt={BUSINESS.name} width={72} height={86} />
          <p className="mt-4 text-sm">{t("company.lead")}</p>
        </div>
        <div>
          <h3 className="mb-3 font-bold text-white">{t("footer.navigate")}</h3>
          <ul className="space-y-2 text-sm">
            <li><Link href="/frota" className="hover:text-cyan">{t("nav.fleet")}</Link></li>
            <li><Link href="/servicos" className="hover:text-cyan">{t("nav.services")}</Link></li>
            <li><Link href="/empresa" className="hover:text-cyan">{t("nav.company")}</Link></li>
            <li><Link href="/reserva" className="hover:text-cyan">{t("nav.manage")}</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 font-bold text-white">{t("footer.services")}</h3>
          <ul className="space-y-2 text-sm">
            {SERVICES.map((s) => (
              <li key={s}>
                <Link href={{ pathname: "/reservar", query: { service: s } }} className="hover:text-cyan">
                  {t(`services.${s}`)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-3 font-bold text-white">{t("footer.contact")}</h3>
          <ul className="space-y-2 text-sm">
            <li><a href={`tel:${BUSINESS.phone.replace(/\s/g, "")}`} className="hover:text-cyan">{BUSINESS.phone}</a></li>
            <li><a href={`mailto:${BUSINESS.email}`} className="break-all hover:text-cyan">{BUSINESS.email}</a></li>
            <li><a href={BUSINESS.mapsUrl} target="_blank" rel="noreferrer" className="hover:text-cyan">{BUSINESS.address}</a></li>
            <li>{BUSINESS.officeHours[locale]}</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-white/60">
        © {new Date().getFullYear()} {BUSINESS.name}. {t("footer.rights")}
      </div>
    </footer>
  );
}
