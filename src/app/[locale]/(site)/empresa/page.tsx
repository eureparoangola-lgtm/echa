import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { BUSINESS } from "@/lib/business";

export async function generateMetadata({ params }: PageProps<"/[locale]/empresa">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "company" });
  return { title: t("title") };
}

export default async function CompanyPage({ params }: PageProps<"/[locale]/empresa">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <section className="bg-navy py-12 text-white app:py-5">
        <div className="container-x">
          <h1 className="text-4xl font-black app:text-2xl">{t("company.title")}</h1>
          <p className="mt-2 text-xl text-cyan">{t("company.lead")}</p>
        </div>
      </section>
      <section className="container-x grid gap-10 py-12 lg:grid-cols-2">
        <div className="space-y-4 text-lg text-slate-700">
          <p>{t("company.p1")}</p>
          <p>{t("company.p2")}</p>
          <dl className="grid grid-cols-2 gap-4 pt-4">
            {[
              [String(BUSINESS.founded), t("home.statsYear")],
              [BUSINESS.fleetSize, t("home.statsFleet")],
              [BUSINESS.customers, t("home.statsCustomers")],
              ["24/7", t("home.statsSupport")],
            ].map(([v, l]) => (
              <div key={l} className="card p-4">
                <dd className="text-2xl font-black text-brand">{v}</dd>
                <dt className="text-sm text-slate-600">{l}</dt>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <h2 className="text-2xl font-black text-navy">{t("company.valuesTitle")}</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="card p-5">
                <h3 className="font-bold text-navy">{t(`company.v${n}Title`)}</h3>
                <p className="mt-1 text-sm text-slate-600">{t(`company.v${n}`)}</p>
              </div>
            ))}
          </div>
          <Link href="/frota" className="btn-primary mt-8">{t("common.seeFleet")}</Link>
        </div>
      </section>
    </>
  );
}
