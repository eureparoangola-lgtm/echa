"use client";
import { useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Check, Loader2, Minus, Plus, Trash2, Upload } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { saveAddresses, saveBilling, savePreferences, saveTripMode, uploadDocument } from "@/lib/actions/account";
import { DRESS, LANGUAGES, MUSIC, TRIP_MODES, type Preferences, type TripMode } from "@/lib/types";
import type { BillingProfile, SavedAddress } from "@/lib/profile";
import { setModeCookie } from "./modeCookie";
import { shrinkPhoto } from "./shrink";

function Saved({ show }: { show: boolean }) {
  const t = useTranslations("app.profile");
  return show ? <span className="flex items-center gap-1 text-xs text-emerald-300"><Check size={14} />{t("saved")}</span> : null;
}

export function ModePicker({ initial }: { initial: TripMode }) {
  const t = useTranslations("app.modes");
  const router = useRouter();
  const [mode, setMode] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap gap-2">
      {TRIP_MODES.map((m) => (
        <button
          key={m}
          type="button"
          aria-pressed={mode === m}
          disabled={pending}
          onClick={() => {
            setMode(m);
            setModeCookie(m);
            start(async () => {
              await saveTripMode(m);
              router.refresh();
            });
          }}
          className={`a-chip ${mode === m ? "a-chip-on" : ""}`}
        >
          {t(`${m}.title`)}
        </button>
      ))}
    </div>
  );
}

export function AddressesForm({ initial }: { initial: SavedAddress[] }) {
  const t = useTranslations("app.profile");
  const [list, setList] = useState(initial);
  const [label, setLabel] = useState<SavedAddress["label"]>("home");
  const [address, setAddress] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const save = (next: SavedAddress[]) => {
    setList(next);
    start(async () => {
      const r = await saveAddresses(next);
      setSaved(r.ok);
    });
  };
  return (
    <div className="space-y-2">
      {list.map((a, i) => (
        <div key={i} className="flex items-center gap-3 rounded-2xl bg-white/5 p-3 text-sm">
          <span className="a-badge">{t(`addressLabels.${a.label}`)}</span>
          <span className="min-w-0 flex-1 truncate">{a.address}</span>
          <button type="button" aria-label={t("remove")} onClick={() => save(list.filter((_, j) => j !== i))} className="text-white/40"><Trash2 size={16} /></button>
        </div>
      ))}
      {list.length < 8 && (
        <div className="flex gap-2">
          <select value={label} onChange={(e) => setLabel(e.target.value as SavedAddress["label"])} className="a-field w-32 px-3" aria-label={t("addressLabel")}>
            {(["home", "office", "airport", "hotel", "other"] as const).map((l) => <option key={l} value={l}>{t(`addressLabels.${l}`)}</option>)}
          </select>
          <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder={t("addressPlaceholder")} className="a-field min-w-0 flex-1" maxLength={200} />
          <button
            type="button"
            disabled={pending || address.trim().length < 3}
            onClick={() => {
              save([...list, { label, address: address.trim() }]);
              setAddress("");
            }}
            aria-label={t("add")}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand disabled:opacity-40"
          >
            {pending ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />}
          </button>
        </div>
      )}
      <Saved show={saved && !pending} />
    </div>
  );
}

export function BillingForm({ initial }: { initial: BillingProfile[] }) {
  const t = useTranslations("app.profile");
  const [list, setList] = useState(initial);
  const [company, setCompany] = useState("");
  const [nif, setNif] = useState("");
  const [state, setState] = useState<"idle" | "saved" | "error">("idle");
  const [pending, start] = useTransition();
  const save = (next: BillingProfile[]) =>
    start(async () => {
      const r = await saveBilling(next);
      if (r.ok) setList(next);
      setState(r.ok ? "saved" : "error");
    });
  return (
    <div className="space-y-2">
      {list.map((b, i) => (
        <div key={i} className="flex items-center gap-3 rounded-2xl bg-white/5 p-3 text-sm">
          <span className="min-w-0 flex-1"><span className="block truncate font-bold">{b.company}</span><span className="text-white/55">NIF {b.nif}</span></span>
          <button type="button" aria-label={t("remove")} onClick={() => save(list.filter((_, j) => j !== i))} className="text-white/40"><Trash2 size={16} /></button>
        </div>
      ))}
      {list.length < 5 && (
        <div className="grid grid-cols-[1fr_7rem_auto] gap-2">
          <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder={t("company")} className="a-field min-w-0" maxLength={160} />
          <input value={nif} onChange={(e) => setNif(e.target.value)} placeholder="NIF" className="a-field min-w-0 px-3" maxLength={20} inputMode="numeric" />
          <button
            type="button"
            disabled={pending || company.trim().length < 2 || nif.trim().length < 5}
            onClick={() => {
              save([...list, { company: company.trim(), nif: nif.trim() }]);
              setCompany("");
              setNif("");
            }}
            aria-label={t("add")}
            className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand disabled:opacity-40"
          >
            {pending ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />}
          </button>
        </div>
      )}
      {state === "error" && <p className="text-xs text-red-300">{t("nifError")}</p>}
      <Saved show={state === "saved" && !pending} />
    </div>
  );
}

export function PreferencesForm({ initial }: { initial: Preferences | null }) {
  const t = useTranslations("app.prefs");
  const [p, setP] = useState<Preferences>(initial ?? { ac: 21 });
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const set = <K extends keyof Preferences>(k: K, v: Preferences[K]) => {
    const next = { ...p, [k]: v };
    setP(next);
    setSaved(false);
    start(async () => setSaved((await savePreferences(next)).ok));
  };
  return (
    <div className="space-y-4 text-sm">
      <div className="flex items-center justify-between">
        <span>{t("ac")}</span>
        <span className="flex items-center gap-3">
          <button type="button" aria-label="-" onClick={() => set("ac", Math.max(16, (p.ac ?? 21) - 1))} className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10"><Minus size={14} /></button>
          <span className="w-10 text-center font-bold">{p.ac ?? 21}°C</span>
          <button type="button" aria-label="+" onClick={() => set("ac", Math.min(28, (p.ac ?? 21) + 1))} className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10"><Plus size={14} /></button>
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {MUSIC.map((m) => <button key={m} type="button" aria-pressed={p.music === m} onClick={() => set("music", m)} className={`a-chip py-1.5 text-xs ${p.music === m ? "a-chip-on" : ""}`}>{t(`musicOptions.${m}`)}</button>)}
      </div>
      <div className="flex flex-wrap gap-2">
        {LANGUAGES.map((l) => <button key={l} type="button" aria-pressed={p.language === l} onClick={() => set("language", l)} className={`a-chip py-1.5 text-xs ${p.language === l ? "a-chip-on" : ""}`}>{t(`languages.${l}`)}</button>)}
        {DRESS.map((d) => <button key={d} type="button" aria-pressed={p.dress === d} onClick={() => set("dress", d)} className={`a-chip py-1.5 text-xs ${p.dress === d ? "a-chip-on" : ""}`}>{t(`dressOptions.${d}`)}</button>)}
      </div>
      <label className="flex items-center justify-between">
        <span>{t("water")}</span>
        <input type="checkbox" checked={p.water ?? false} onChange={(e) => set("water", e.target.checked)} className="h-5 w-5 accent-cyan" />
      </label>
      <Saved show={saved && !pending} />
    </div>
  );
}

export function DocumentUpload({ kind, status }: { kind: "id_card" | "passport" | "licence"; status: "none" | "pending" | "verified" | "rejected" }) {
  const t = useTranslations("app.profile");
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const color = { none: "text-white/50", pending: "text-amber-300", verified: "text-emerald-300", rejected: "text-red-300" }[status];
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white/5 p-3">
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold">{t(`docs.${kind}`)}</span>
        <span className={`block text-xs ${color}`}>{t(`docStatus.${status}`)}</span>
        {error && <span className="block text-xs text-red-300">{t("uploadError")}</span>}
      </span>
      {status !== "verified" && (
        <button type="button" onClick={() => input.current?.click()} disabled={busy} className="flex items-center gap-1.5 rounded-full border border-cyan/50 px-3 py-1.5 text-xs font-bold text-cyan">
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
          {status === "none" ? t("upload") : t("replace")}
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          setBusy(true);
          setError(false);
          const fd = new FormData();
          fd.set("kind", kind);
          fd.set("photo", await shrinkPhoto(f));
          const r = await uploadDocument(fd).catch(() => ({ ok: false }));
          setBusy(false);
          setError(!r.ok);
          router.refresh();
        }}
      />
    </div>
  );
}
