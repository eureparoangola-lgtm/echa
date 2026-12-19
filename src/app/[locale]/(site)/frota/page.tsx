import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getFleet } from "@/lib/fleet";
import { CATEGORIES, type Category } from "@/lib/types";
import { VehicleCard } from "@/components/VehicleCard";

export async function generateMetadata({ params }: PageProps<"/[locale]/frota">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "fleet" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function FleetPage({ params, searchParams }: PageProps<"/[locale]/frota">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations();
  const category = CATEGORIES.includes(sp.category as Category) ? (sp.category as Category) : null;
  const selfDriveOnly = sp.selfDrive === "1";

  const fleet = await getFleet();
  const present = CATEGORIES.filter((c) => fleet.some((v) => v.category === c));
  const shown = fleet.filter(
    (v) => (!category || v.category === category) && (!selfDriveOnly || v.selfDrive),
  );

  const query = (c: Category | null, sd: boolean) => ({
    ...(c ? { category: c } : {}),
    ...(sd ? { selfDrive: "1" } : {}),
  });

  return (
    <>
      <section className="bg-navy py-12 text-white app:py-5">
        <div className="container-x">
          <h1 className="text-4xl font-black app:text-2xl">{t("fleet.title")}</h1>
          <p className="mt-2 max-w-2xl text-white/80 app:hidden">{t("fleet.subtitle")}</p>
        </div>
      </section>
      <section className="container-x py-8 app:py-4">
        <div className="flex flex-wrap items-center gap-2 app:-mx-4 app:flex-nowrap app:overflow-x-auto app:px-4 app:pb-1 app:[scrollbar-width:none]">
          <Link
            href={{ pathname: "/frota", query: query(null, selfDriveOnly) }}
            className={`chip shrink-0 ${!category ? "border-navy bg-navy text-white" : "border-slate-300 text-slate-700 hover:border-navy"}`}
          >
            {t("categories.all")}
          </Link>
          {present.map((c) => (
            <Link
              key={c}
              href={{ pathname: "/frota", query: query(c, selfDriveOnly) }}
              className={`chip shrink-0 ${category === c ? "border-navy bg-navy text-white" : "border-slate-300 text-slate-700 hover:border-navy"}`}
            >
              {t(`categories.${c}`)}
            </Link>
          ))}
          <Link
            href={{ pathname: "/frota", query: query(category, !selfDriveOnly) }}
            className={`chip ml-auto shrink-0 whitespace-nowrap ${selfDriveOnly ? "border-brand bg-brand text-white" : "border-slate-300 text-slate-700 hover:border-brand"}`}
            aria-pressed={selfDriveOnly}
          >
            {t("fleet.filterSelfDrive")}
          </Link>
        </div>
        <p className="mt-4 text-sm text-slate-500">{t("fleet.count", { count: shown.length })}</p>
        {shown.length === 0 ? (
          <p className="py-16 text-center text-slate-500">{t("fleet.empty")}</p>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((v, i) => (
              <VehicleCard key={v.slug} vehicle={v} priority={i < 3} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
