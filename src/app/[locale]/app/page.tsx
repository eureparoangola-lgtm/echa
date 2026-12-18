import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getCustomer } from "@/lib/auth";
import { getFleet } from "@/lib/fleet";
import { supabaseConfigured } from "@/lib/supabase/config";
import { AppWelcome } from "@/components/AppWelcome";

export const metadata: Metadata = { robots: { index: false } };

// Where the installed app starts (manifest start_url). Signed-in customers go straight to the app home;
// everyone else gets the welcome screen with phone sign-in / sign-up.
export default async function AppStart({ params }: PageProps<"/[locale]/app">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const me = await getCustomer();
  if (me) redirect({ href: "/", locale });

  const fleet = await getFleet();
  const picks = ["nissan-patrol-2025-preto", "mercedes-s500-2025", "novo-toyota-prado", "limousine", "hyundai-staria", "hyundai-creta", "land-cruiser-vxr"];
  const cars = picks
    .map((slug) => fleet.find((v) => v.slug === slug))
    .filter((v) => v != null)
    .map((v) => ({ slug: v.slug, name: v.name, image: v.image }));

  return <AppWelcome cars={cars.length ? cars : fleet.slice(0, 6)} authEnabled={supabaseConfigured()} />;
}
