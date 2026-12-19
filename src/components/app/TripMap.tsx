"use client";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Crosshair } from "lucide-react";
import "leaflet/dist/leaflet.css";
import { BASE, etaMinutes } from "@/lib/geo";

type Point = { lat: number; lng: number };

const pin = (html: string) => ({ html, className: "", iconSize: [0, 0] as [number, number] });

/**
 * Live map of a trip: the E.CHABANGO base, the car (from the driver's phone) and, if the customer
 * allows it, their own position with an estimated arrival time.
 */
export function TripMap({ driver, showDriver, onEta }: { driver: Point | null; showDriver: boolean; onEta?: (min: number | null) => void }) {
  const t = useTranslations("app.trip");
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<import("leaflet").Map | null>(null);
  const layers = useRef<import("leaflet").LayerGroup | null>(null);
  const [me, setMe] = useState<Point | null>(null);
  const [locError, setLocError] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const L = await import("leaflet");
      if (!alive || !box.current || map.current) return;
      map.current = L.map(box.current, { zoomControl: false, attributionControl: true }).setView([BASE.lat, BASE.lng], 13);
      L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
        maxZoom: 19,
        subdomains: "abcd",
        attribution: "© OpenStreetMap · © CARTO",
      }).addTo(map.current);
      layers.current = L.layerGroup().addTo(map.current);
      draw(L);
    })();
    return () => {
      alive = false;
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function draw(L: typeof import("leaflet")) {
    const g = layers.current;
    if (!g || !map.current) return;
    g.clearLayers();
    const pts: Point[] = [BASE];
    L.marker([BASE.lat, BASE.lng], {
      icon: L.divIcon(pin(`<div class="-translate-x-1/2 -translate-y-full flex flex-col items-center"><span class="rounded-full bg-night/90 px-2 py-0.5 text-[11px] font-bold text-white whitespace-nowrap">Mutamba</span><span class="mt-1 h-3 w-3 rounded-full border-2 border-white bg-brand"></span></div>`)),
    }).addTo(g);
    const car = showDriver ? driver : null;
    if (car) {
      pts.push(car);
      L.marker([car.lat, car.lng], {
        icon: L.divIcon(pin(`<div class="-translate-x-1/2 -translate-y-1/2 relative flex h-11 w-11 items-center justify-center"><span class="absolute inset-0 rounded-full bg-cyan/40" style="animation:pulse-ring 1.6s ease-out infinite"></span><span class="relative flex h-9 w-9 items-center justify-center rounded-full bg-cyan text-night shadow-lg shadow-cyan/50"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9L18 10l-2.7-3.6A1 1 0 0 0 14.5 6h-5a1 1 0 0 0-.8.4L6 10l-2.5 1.1C2.7 11.3 2 12.1 2 13v3c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/></svg></span></div>`)),
      }).addTo(g);
    }
    if (me) {
      pts.push(me);
      L.marker([me.lat, me.lng], {
        icon: L.divIcon(pin(`<div class="-translate-x-1/2 -translate-y-full flex flex-col items-center"><span class="rounded-full bg-night/90 px-2 py-0.5 text-[11px] font-bold text-cyan whitespace-nowrap">${t("you")}</span><span class="mt-1 h-4 w-4 rounded-full border-[3px] border-white bg-cyan shadow-[0_0_0_6px_rgba(0,157,255,0.25)]"></span></div>`)),
      }).addTo(g);
      if (car) L.polyline([[car.lat, car.lng], [me.lat, me.lng]], { color: "#009dff", weight: 4, opacity: 0.8, dashArray: "1 8", lineCap: "round" }).addTo(g);
    }
    if (pts.length > 1) map.current.fitBounds(L.latLngBounds(pts.map((p) => [p.lat, p.lng])), { padding: [48, 48], maxZoom: 15 });
  }

  useEffect(() => {
    (async () => draw(await import("leaflet")))();
    const car = showDriver ? driver : null;
    onEta?.(car && me ? etaMinutes(car, me) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [driver?.lat, driver?.lng, showDriver, me?.lat, me?.lng]);

  const locate = () => {
    setLocError(false);
    navigator.geolocation?.getCurrentPosition(
      (p) => setMe({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => setLocError(true),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  return (
    <div className="relative">
      <div ref={box} className="h-72 w-full bg-navy" aria-label={t("mapLabel")} role="img" />
      {!me && (
        <button type="button" onClick={locate} className="absolute bottom-3 right-3 z-[500] flex items-center gap-1.5 rounded-full bg-night/90 px-3 py-2 text-xs font-bold text-cyan shadow-lg">
          <Crosshair size={14} /> {locError ? t("locationDenied") : t("showMe")}
        </button>
      )}
    </div>
  );
}
