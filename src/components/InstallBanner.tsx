"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Share, SquarePlus, X } from "lucide-react";
import { getRegistration, isIOS, isStandalone, type InstallEvent } from "@/lib/pwa";

const DISMISS_KEY = "ech-install-dismissed-until";
const DISMISS_DAYS = 7;
const SHOW_AFTER_MS = 2500;

/**
 * Registers the service worker and invites phone users to install the app:
 * a real "Install" button where the browser allows it (Android Chrome, Edge, Samsung Internet),
 * and the two Share-menu steps on iPhone and iPad, where Apple allows no install button.
 */
export function InstallBanner() {
  const t = useTranslations("pwa");
  const [mode, setMode] = useState<"none" | "prompt" | "ios">("none");
  const [event, setEvent] = useState<InstallEvent | null>(null);

  useEffect(() => {
    void getRegistration().catch((e) => console.error("service worker:", e));
    if (isStandalone()) return;
    const until = Number(localStorage.getItem(DISMISS_KEY) || 0);
    if (until > Date.now()) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const show = (m: "prompt" | "ios") => {
      timer = setTimeout(() => setMode(m), SHOW_AFTER_MS);
    };
    const onPrompt = () => {
      if (window.__bip) {
        setEvent(window.__bip);
        show("prompt");
      }
    };
    const onInstalled = () => setMode("none");

    if (window.__bip) onPrompt();
    else if (isIOS()) show("ios");
    window.addEventListener("bip", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("bip", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (mode === "none") return null;

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now() + DISMISS_DAYS * 24 * 3600 * 1000));
    setMode("none");
  };

  return (
    <div
      role="dialog"
      aria-label={mode === "ios" ? t("iosTitle") : t("install")}
      className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-md rounded-2xl bg-navy p-4 text-white shadow-2xl shadow-black/40 sm:bottom-5"
    >
      <button type="button" onClick={dismiss} aria-label={t("later")} className="absolute right-2 top-2 rounded-full p-1.5 hover:bg-white/10">
        <X size={18} />
      </button>
      <div className="flex gap-3 pr-6">
        <Image src="/icon-192.png" alt="" width={48} height={48} className="h-12 w-12 shrink-0 rounded-xl" />
        <div className="min-w-0">
          <p className="font-bold">{mode === "ios" ? t("iosTitle") : t("install")}</p>
          {mode === "ios" ? (
            <ol className="mt-1 space-y-1 text-sm text-white/85">
              <li>1. {t("iosStep1")} <Share size={16} className="ml-1 inline align-[-3px] text-cyan" aria-hidden /></li>
              <li>2. {t("iosStep2")} <SquarePlus size={16} className="ml-1 inline align-[-3px] text-cyan" aria-hidden /></li>
            </ol>
          ) : (
            <p className="mt-0.5 text-sm text-white/80">{t("installHint")}</p>
          )}
        </div>
      </div>
      {mode === "prompt" && (
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={dismiss} className="btn-ghost flex-1 py-2">{t("later")}</button>
          <button
            type="button"
            className="btn-primary flex-1 py-2"
            onClick={async () => {
              if (!event) return;
              await event.prompt();
              const { outcome } = await event.userChoice;
              window.__bip = undefined;
              if (outcome === "accepted") setMode("none");
              else dismiss();
            }}
          >
            {t("install")}
          </button>
        </div>
      )}
    </div>
  );
}
