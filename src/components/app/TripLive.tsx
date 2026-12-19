"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { CarFront } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { TripMap } from "./TripMap";

/** Map, ETA pill and a gentle refresh every 15 s while the car is on its way or rented. */
export function TripLive({
  driver,
  stage,
  live,
  sos,
}: {
  driver: { lat: number; lng: number } | null;
  stage: "booked" | "en_route" | "on_trip" | "done";
  live: boolean;
  sos: React.ReactNode;
}) {
  const t = useTranslations("app.trip");
  const router = useRouter();
  const [eta, setEta] = useState<number | null>(null);

  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 15000);
    return () => clearInterval(id);
  }, [live, router]);

  return (
    <div className="relative">
      <TripMap driver={driver} showDriver={stage === "en_route" || stage === "on_trip"} onEta={setEta} />
      <div className="pointer-events-none absolute inset-x-0 top-3 z-[500] flex items-start justify-between gap-2 px-4">
        <span className="pointer-events-auto flex items-center gap-2 rounded-full border border-cyan/40 bg-night/90 px-3.5 py-2 text-sm font-bold shadow-lg backdrop-blur">
          <CarFront size={16} className="text-cyan" />
          {t(`pill.${stage}`)}
          {stage === "en_route" && eta != null && <span className="text-cyan">· ~{eta} min</span>}
        </span>
        <span className="pointer-events-auto">{sos}</span>
      </div>
    </div>
  );
}
