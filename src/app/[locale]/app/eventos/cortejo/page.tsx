import { setRequestLocale } from "next-intl/server";
import { getFleet } from "@/lib/fleet";
import { CONVOY_PRESETS } from "@/lib/convoy";
import { ConvoyBuilder } from "@/components/app/ConvoyBuilder";

export default async function Cortege({ params, searchParams }: PageProps<"/[locale]/app/eventos/cortejo">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const preset = sp.preset === "protocol" ? "protocol" : "wedding";
  const fleet = await getFleet();
  const initial = Object.fromEntries(CONVOY_PRESETS[preset].map((i) => [i.slug, i.qty]));
  return <ConvoyBuilder fleet={fleet} preset={preset} initial={initial} />;
}
