"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Mic, Sparkles, X, Users } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { parseQuery, recommend, type SearchPackage } from "@/lib/smart-search";
import { formatKz } from "@/lib/format";
import type { Vehicle } from "@/lib/types";

type SpeechRec = {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

/** Booking link for a suggestion: one vehicle, or a convoy of several. */
function hrefFor(p: SearchPackage, query: string, when: string | null) {
  const q: Record<string, string> = { service: p.service, note: query.slice(0, 300) };
  if (when) q.when = when;
  if (p.items.length === 1 && p.items[0].qty === 1) q.vehicle = p.items[0].vehicle.slug;
  else q.convoy = p.items.map((i) => `${i.vehicle.slug}:${i.qty}`).join(",");
  return { pathname: "/app/reservar" as const, query: q };
}

/** "Diga o destino, n.º de pessoas ou ocasião": type or speak, get vehicle suggestions at once. */
export function SmartSearch({ fleet }: { fleet: Vehicle[] }) {
  const t = useTranslations("app.search");
  const locale = useLocale();
  const [query, setQuery] = useState("");
  const [listening, setListening] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const rec = useRef<SpeechRec | null>(null);

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
    setCanSpeak(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);

  const intent = useMemo(() => (query.trim().length >= 3 ? parseQuery(query) : null), [query]);
  const results = useMemo(() => (intent ? recommend(intent, fleet) : []), [intent, fleet]);

  const speak = () => {
    const w = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
    const Rec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Rec) return;
    if (listening) {
      rec.current?.stop();
      return;
    }
    const r = new Rec();
    r.lang = locale === "en" ? "en-US" : "pt-PT";
    r.interimResults = true;
    r.onresult = (e) => {
      let text = "";
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
      setQuery(text);
    };
    r.onend = () => setListening(false);
    rec.current = r;
    setListening(true);
    r.start();
  };

  return (
    <div>
      <div className="flex items-center gap-3 rounded-3xl border border-cyan/40 bg-white/[0.05] px-4 py-3 shadow-[0_0_30px_rgba(0,157,255,0.15)] focus-within:border-cyan">
        <Sparkles size={20} className="shrink-0 text-cyan" />
        <label className="sr-only" htmlFor="smart-search">{t("placeholder")}</label>
        <input
          id="smart-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("placeholder")}
          className="min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-white/45"
          enterKeyHint="search"
          autoComplete="off"
        />
        {query && (
          <button type="button" onClick={() => setQuery("")} aria-label={t("clear")} className="text-white/50">
            <X size={18} />
          </button>
        )}
        {canSpeak && (
          <button
            type="button"
            onClick={speak}
            aria-label={t("speak")}
            aria-pressed={listening}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${listening ? "bg-red-500 text-white animate-pulse" : "bg-white/10 text-cyan"}`}
          >
            <Mic size={18} />
          </button>
        )}
      </div>

      {!query && (
        <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5">
          {[1, 2, 3].map((n) => (
            <button key={n} type="button" onClick={() => setQuery(t(`example${n}`))} className="shrink-0 rounded-full bg-white/5 px-3 py-1.5 text-xs text-white/60">
              “{t(`example${n}`)}”
            </button>
          ))}
        </div>
      )}

      {intent && (
        <div className="mt-4 space-y-3" aria-live="polite">
          <p className="flex flex-wrap gap-1.5 text-xs">
            {intent.people != null && <span className="a-badge"><Users size={12} />{t("people", { count: intent.people })}</span>}
            {intent.cars != null && <span className="a-badge">{t("cars", { count: intent.cars })}</span>}
            {intent.occasion && <span className="a-badge">{t(`occasion.${intent.occasion}`)}</span>}
            {intent.offroad && <span className="a-badge">4x4</span>}
            {intent.driver != null && <span className="a-badge">{intent.driver ? t("withDriver") : t("selfDrive")}</span>}
            {intent.when && <span className="a-badge">{t(`when.${intent.when}`)}</span>}
          </p>
          {results.length === 0 ? (
            <p className="a-card p-4 text-sm text-white/70">{t("noMatch")}</p>
          ) : (
            results.map((p, i) => (
              <Link key={i} href={hrefFor(p, query, intent.when)} className="a-card flex items-center gap-3 p-3 active:scale-[0.99]">
                <div className="flex -space-x-6">
                  {p.items.map(({ vehicle }) => (
                    <Image key={vehicle.slug} src={vehicle.image} alt="" width={96} height={60} unoptimized className="h-12 w-20 object-contain" />
                  ))}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">
                    {p.items.map((it) => `${it.qty > 1 ? `${it.qty}× ` : ""}${it.vehicle.name}`).join(" + ")}
                  </p>
                  <p className="text-xs text-white/55">{t("seatsTotal", { count: p.seats })}</p>
                </div>
                <p className="text-right text-sm font-black text-cyan">
                  {p.perDay != null ? formatKz(p.perDay, locale) : t("quote")}
                  {p.perDay != null && <span className="block text-[10px] font-medium text-white/50">/{t("day")}</span>}
                </p>
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
}
