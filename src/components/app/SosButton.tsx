"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { PhoneCall, MessageCircle, MessageSquare, X, Siren } from "lucide-react";
import { sendSos } from "@/lib/actions/trip";
import { BUSINESS } from "@/lib/business";
import { whatsappLink } from "@/lib/whatsapp";

const KINDS = ["flat_tyre", "accident", "breakdown", "replacement", "other"] as const;

function position(): Promise<{ lat: number; lng: number } | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 },
    );
  });
}

/**
 * SOS 24/24: pick the problem; the app takes your location, alerts the dispatch desk and opens
 * WhatsApp with the plate, booking and a map link. Calling and SMS work without mobile data.
 */
export function SosButton({ bookingId, reference, plate, vehicle, defaultOpen = false }: { bookingId?: string; reference?: string; plate?: string | null; vehicle?: string | null; defaultOpen?: boolean }) {
  const t = useTranslations("app.sos");
  const [open, setOpen] = useState(defaultOpen);
  const [busy, setBusy] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const report = async (kind: (typeof KINDS)[number]) => {
    setBusy(kind);
    const pos = await position();
    const map = pos ? `https://maps.google.com/?q=${pos.lat.toFixed(5)},${pos.lng.toFixed(5)}` : t("noLocation");
    const text = [
      `SOS E.CHABANGO — ${t(`kinds.${kind}`)}`,
      reference && `${t("reference")}: ${reference}`,
      (plate || vehicle) && `${t("vehicle")}: ${[vehicle, plate].filter(Boolean).join(" · ")}`,
      `${t("location")}: ${map}`,
    ]
      .filter(Boolean)
      .join("\n");
    // Record it and alert staff (3 seconds at most), then WhatsApp opens whatever happened.
    await Promise.race([
      sendSos({ kind, lat: pos?.lat ?? null, lng: pos?.lng ?? null, bookingId: bookingId ?? null }).catch(() => undefined),
      new Promise((r) => setTimeout(r, 3000)),
    ]);
    setSent(true);
    setBusy(null);
    location.href = whatsappLink(text);
  };

  const phone = BUSINESS.phone.replace(/\s/g, "");
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 rounded-full border border-red-300/50 bg-red-600 px-4 py-2 text-sm font-black text-white shadow-lg shadow-red-900/40"
      >
        <Siren size={18} /> SOS 24/24
      </button>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-end bg-black/60 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="SOS 24/24" onClick={() => setOpen(false)}>
          <div className="mx-auto w-full max-w-lg rounded-t-[2rem] border-t border-red-400/30 bg-night p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-xl font-black text-red-300"><Siren /> {t("title")}</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label={t("close")} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10"><X size={18} /></button>
            </div>
            <p className="mt-1 text-sm text-white/60">{t("text")}</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {KINDS.map((k) => (
                <button key={k} type="button" disabled={busy != null} onClick={() => report(k)} className={`rounded-2xl border border-white/10 bg-white/5 p-3 text-left text-sm font-bold active:scale-[0.98] ${k === "other" ? "col-span-2" : ""}`}>
                  {busy === k ? t("sending") : t(`kinds.${k}`)}
                </button>
              ))}
            </div>
            {sent && <p className="mt-3 rounded-2xl bg-emerald-400/15 p-3 text-sm text-emerald-200">{t("sent")}</p>}
            <div className="mt-4 grid grid-cols-3 gap-2">
              <a href={`tel:${phone}`} className="flex flex-col items-center gap-1 rounded-2xl bg-red-600 p-3 text-xs font-bold"><PhoneCall size={20} />{t("call")}</a>
              <a href={whatsappLink(t("whatsappText"))} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-1 rounded-2xl bg-[#25d366] p-3 text-xs font-bold"><MessageCircle size={20} />WhatsApp</a>
              <a href={`sms:${phone}?&body=${encodeURIComponent(`SOS E.CHABANGO ${reference ?? ""} ${plate ?? ""}`)}`} className="flex flex-col items-center gap-1 rounded-2xl bg-white/10 p-3 text-xs font-bold"><MessageSquare size={20} />SMS</a>
            </div>
            <p className="mt-3 text-center text-xs text-white/45">{t("offline", { phone: BUSINESS.phone })}</p>
          </div>
        </div>
      )}
    </>
  );
}
