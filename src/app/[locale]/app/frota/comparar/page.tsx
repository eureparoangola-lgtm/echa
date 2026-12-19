import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getFleet } from "@/lib/fleet";
import { formatKz } from "@/lib/format";
import { roadGrade } from "@/lib/vehicle-profile";
import { LuggageFit } from "@/components/app/LuggageFit";

/** Side by side: seats, luggage, road grade, driver options and daily price of up to three vehicles. */
export default async function Compare({ params, searchParams }: PageProps<"/[locale]/app/frota/comparar">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations();
  const fleet = await getFleet();
  const slugs = String(sp.v ?? "").split(",").slice(0, 3);
  const cars = slugs.map((s) => fleet.find((v) => v.slug === s)).filter((v) => v != null);
  const cheapest = Math.min(...cars.map((v) => v.pricePerDay ?? Infinity));
  const roomiest = Math.max(...cars.map((v) => v.bags));

  const rows: [string, (v: (typeof cars)[number]) => React.ReactNode][] = [
    [t("app.compare.price"), (v) => (
      <span className={v.pricePerDay === cheapest ? "font-black text-cyan" : "font-bold"}>
        {v.pricePerDay != null ? formatKz(v.pricePerDay, locale) : t("common.onRequest")}
      </span>
    )],
    [t("app.compare.category"), (v) => t(`categories.${v.category}`)],
    [t("app.compare.seats"), (v) => v.seats],
    [t("app.compare.luggage"), (v) => (
      <span className={v.bags === roomiest ? "text-cyan" : ""}>
        <LuggageFit bags={v.bags} small />
      </span>
    )],
    [t("app.compare.road"), (v) => t(`app.grade.${roadGrade(v)}`)],
    [t("app.compare.transmission"), (v) => t(`common.${v.transmission}`)],
    [t("app.compare.driver"), (v) => (v.selfDrive ? t("common.selfDriveOk") : t("common.withDriverOnly"))],
  ];

  return (
    <div className="px-5 pt-[calc(env(safe-area-inset-top)+1rem)]">
      <div className="flex items-center gap-3">
        <Link href="/app/frota" aria-label={t("app.back")} className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5">
          <ArrowLeft size={18} />
        </Link>
        <h1 className="text-2xl font-black">{t("app.compare.title")}</h1>
      </div>
      {cars.length < 2 ? (
        <p className="py-16 text-center text-white/60">{t("app.compare.pickTwo")}</p>
      ) : (
        <div className="a-card mt-5 overflow-hidden">
          <div className="grid" style={{ gridTemplateColumns: `6.5rem repeat(${cars.length}, minmax(0, 1fr))` }}>
            <div />
            {cars.map((v) => (
              <Link key={v.slug} href={`/app/frota/${v.slug}`} className="border-l border-white/10 p-2 text-center">
                <Image src={v.image} alt={v.name} width={200} height={120} unoptimized className="h-14 w-full object-contain" />
                <p className="mt-1 text-xs font-bold leading-tight">{v.name}</p>
              </Link>
            ))}
            {rows.map(([label, cell]) => (
              <div key={label} className="contents">
                <div className="border-t border-white/10 p-2.5 text-xs text-white/55">{label}</div>
                {cars.map((v) => (
                  <div key={v.slug} className="border-l border-t border-white/10 p-2.5 text-center text-xs">{cell(v)}</div>
                ))}
              </div>
            ))}
            <div className="border-t border-white/10" />
            {cars.map((v) => (
              <div key={v.slug} className="border-l border-t border-white/10 p-2">
                <Link href={{ pathname: "/app/reservar", query: { vehicle: v.slug } }} className="a-btn w-full px-2 py-2 text-xs">{t("app.book")}</Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
