import { getTranslations, setRequestLocale } from "next-intl/server";
import { getFleet } from "@/lib/fleet";
import { CATEGORIES, type Category } from "@/lib/types";
import { FleetBrowser } from "@/components/app/FleetBrowser";

export default async function AppFleet({ params, searchParams }: PageProps<"/[locale]/app/frota">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations();
  const fleet = await getFleet();
  const categories = CATEGORIES.filter((c) => fleet.some((v) => v.category === c));
  const initial = CATEGORIES.includes(sp.cat as Category) ? (sp.cat as Category) : null;

  return (
    <div className="px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)]">
      <h1 className="text-3xl font-black">{t("app.fleet.title")}</h1>
      <p className="mt-1 text-sm text-cyan">{t("app.fleet.subtitle", { count: fleet.length })}</p>
      <FleetBrowser fleet={fleet} categories={categories} initialCategory={initial} />
    </div>
  );
}
