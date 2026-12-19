import { setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getCustomer } from "@/lib/auth";
import { getTripMode } from "@/lib/mode";
import { supabaseConfigured } from "@/lib/supabase/config";
import { Onboarding } from "@/components/app/Onboarding";

// Where the installed app starts (manifest start_url). Signed-in customers go straight to the home
// screen; everyone else picks a trip mode and signs in with their phone.
export default async function AppStart({ params }: PageProps<"/[locale]/app">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const me = await getCustomer();
  if (me) redirect({ href: "/app/inicio", locale });
  return <Onboarding authEnabled={supabaseConfigured()} initialMode={await getTripMode()} />;
}
