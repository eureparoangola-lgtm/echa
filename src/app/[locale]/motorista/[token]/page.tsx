import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { MapPin, Phone, MessageCircle, Plane, Snowflake, Music, GlassWater, Languages, Shirt } from "lucide-react";
import { bookingForDriver } from "@/lib/driver";
import { signedUrls } from "@/lib/files";
import { serviceClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";
import { whatsappTo } from "@/lib/whatsapp";
import { driverInspection } from "@/lib/actions/trip";
import { DriverConsole } from "@/components/DriverConsole";
import { InspectionCapture, type InspectionPhoto } from "@/components/app/InspectionCapture";

export const metadata: Metadata = { title: "Motorista", robots: { index: false, follow: false } };

/** Page the driver opens from the link staff send them. No account: the link is the key. */
export default async function DriverPage({ params }: PageProps<"/[locale]/motorista/[token]">) {
  const { locale, token } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const b = await bookingForDriver(token);

  if (!b) {
    return (
      <main className="flex min-h-dvh flex-1 flex-col items-center justify-center bg-night px-6 text-center text-white">
        <Image src="/brand/logo.webp" alt="E.CHABANGO" width={80} height={96} />
        <p className="mt-6 text-white/70">{t("driver.invalid")}</p>
      </main>
    );
  }

  const { data: rows } = await serviceClient().from("inspections").select("stage, shot, path, taken_by, created_at").eq("booking_id", b.id).order("created_at");
  const urls = await signedUrls((rows ?? []).map((r) => r.path));
  const photos: InspectionPhoto[] = (rows ?? []).map((r, i) => ({ stage: r.stage, shot: r.shot, url: urls[i], at: r.created_at, by: r.taken_by }));
  const p = b.preferences;
  const where = `${t(`locations.${b.pickup_location}`)}${b.pickup_address ? ` — ${b.pickup_address}` : ""}`;

  return (
    <main className="min-h-dvh flex-1 bg-night px-5 pb-10 pt-[calc(env(safe-area-inset-top)+1rem)] text-white">
      <div className="mx-auto max-w-lg">
        <header className="flex items-center gap-3">
          <Image src="/brand/logo.webp" alt="" width={34} height={40} />
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-cyan">{t("driver.title")}</p>
            <p className="font-mono text-lg font-black">{b.reference}</p>
          </div>
        </header>

        <section className="a-card mt-5 p-4">
          <p className="text-lg font-black">{b.customer_name}</p>
          <div className="mt-2 flex gap-2">
            <a href={`tel:${b.customer_phone}`} className="a-btn-ghost flex-1 py-2 text-sm"><Phone size={16} />{t("common.call")}</a>
            <a href={whatsappTo(b.customer_phone, `E.CHABANGO ${b.reference}`)} target="_blank" rel="noreferrer" className="btn-whatsapp flex-1 py-2 text-sm"><MessageCircle size={16} />WhatsApp</a>
          </div>
          <p className="mt-3 flex gap-2 text-sm"><MapPin size={16} className="mt-0.5 shrink-0 text-cyan" />{where}</p>
          {b.flight_number && <p className="mt-1 flex gap-2 text-sm"><Plane size={16} className="shrink-0 text-cyan" />{b.flight_number}</p>}
          <p className="mt-1 text-sm text-white/60">{formatDateTime(b.start_at, locale)} → {formatDateTime(b.end_at, locale)}</p>
          <p className="mt-1 text-sm text-white/60">{b.convoy?.length ? b.convoy.map((c) => `${c.qty}× ${c.name}`).join(", ") : b.vehicle_name}{b.vehicle_plate ? ` · ${b.vehicle_plate}` : ""}</p>
          {b.notes && <p className="mt-3 rounded-2xl bg-white/5 p-3 text-sm text-white/80">{b.notes}</p>}
        </section>

        {p && (
          <section className="a-card mt-3 p-4 text-sm">
            <p className="a-label">{t("app.prefs.title")}</p>
            <ul className="grid grid-cols-2 gap-2">
              {p.ac != null && <li className="flex items-center gap-2"><Snowflake size={16} className="text-cyan" />{p.ac}°C</li>}
              {p.music && <li className="flex items-center gap-2"><Music size={16} className="text-cyan" />{t(`app.prefs.musicOptions.${p.music}`)}</li>}
              {p.water && <li className="flex items-center gap-2"><GlassWater size={16} className="text-cyan" />{t("app.prefs.water")}</li>}
              {p.language && <li className="flex items-center gap-2"><Languages size={16} className="text-cyan" />{t(`app.prefs.languages.${p.language}`)}</li>}
              {p.dress && <li className="flex items-center gap-2"><Shirt size={16} className="text-cyan" />{t(`app.prefs.dressOptions.${p.dress}`)}</li>}
            </ul>
          </section>
        )}

        <section className="mt-5">
          <DriverConsole token={token} stage={b.trip_stage ?? null} closed={b.status === "completed" || b.status === "cancelled"} />
        </section>

        <section className="a-card mt-5 p-4">
          <p className="mb-3 font-bold">{t("app.inspection.title")}</p>
          <InspectionCapture action={driverInspection} fields={{ token }} photos={photos} />
        </section>
      </div>
    </main>
  );
}
