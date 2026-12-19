import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Building2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { SERVICES } from "@/lib/types";
import { SERVICE_ICONS } from "@/components/serviceIcons";
import { whatsappLink } from "@/lib/whatsapp";

export async function generateMetadata({ params }: PageProps<"/[locale]/servicos">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "servicesPage" });
  return { title: t("title") };
}

export default async function ServicesPage({ params }: PageProps<"/[locale]/servicos">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <section className="bg-navy py-12 text-white app:py-5">
        <div className="container-x">
          <h1 className="text-4xl font-black app:text-2xl">{t("servicesPage.title")}</h1>
          <p className="mt-2 text-white/80">{t("servicesPage.subtitle")}</p>
        </div>
      </section>
      <section className="container-x grid gap-6 py-12 md:grid-cols-2">
        {SERVICES.map((s) => {
          const Icon = SERVICE_ICONS[s];
          return (
            <article key={s} className="card flex flex-col p-6">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand/10 text-brand"><Icon size={24} /></span>
              <h2 className="mt-4 text-xl font-bold text-navy">{t(`services.${s}`)}</h2>
              <p className="mt-2 flex-1 text-slate-600">{t(`serviceDescriptions.${s}`)}</p>
              <Link href={{ pathname: "/reservar", query: { service: s } }} className="btn-primary mt-6 self-start">
                {t("servicesPage.cta")}
              </Link>
            </article>
          );
        })}
        <article className="flex flex-col rounded-2xl bg-navy p-6 text-white">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-cyan"><Building2 size={24} /></span>
          <h2 className="mt-4 text-xl font-bold">{t("servicesPage.corporateTitle")}</h2>
          <p className="mt-2 flex-1 text-white/80">{t("servicesPage.corporateText")}</p>
          <a href={whatsappLink(`${t("servicesPage.corporateTitle")} — E.CHABANGO`)} target="_blank" rel="noreferrer" className="btn-whatsapp mt-6 self-start">
            {t("common.whatsapp")}
          </a>
        </article>
      </section>
    </>
  );
}
