"use client";
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Bell, BellOff, BellRing } from "lucide-react";
import { getRegistration, isIOS, isStandalone, pushSupported, urlBase64ToUint8Array } from "@/lib/pwa";
import { deletePushSubscription, savePushSubscription, sendTestNotification } from "@/lib/actions/account";

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

type State = "loading" | "unsupported" | "ios-install" | "blocked" | "off" | "on";

/** Turns web push on or off for this device. Must be used by a signed-in user. */
export function NotificationToggle({ hint, showTest = false, dark = false }: { hint: "customer" | "staff"; showTest?: boolean; dark?: boolean }) {
  const t = useTranslations("notifications");
  const locale = useLocale();
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      if (!pushSupported()) {
        setState(isIOS() && !isStandalone() ? "ios-install" : "unsupported");
        return;
      }
      if (Notification.permission === "denied") return setState("blocked");
      const reg = await getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub && Notification.permission === "granted") {
        // Keep the server copy current (language, or a subscription created before sign-in).
        await savePushSubscription(sub.toJSON(), locale, navigator.userAgent);
        setState("on");
      } else setState("off");
    })().catch(() => setState("unsupported"));
  }, [locale]);

  if (!VAPID) return <p className={`text-sm ${dark ? "text-white/50" : "text-slate-500"}`}>{t("notConfigured")}</p>;

  const enable = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "blocked" : "off");
        return;
      }
      const reg = await getRegistration();
      if (!reg) throw new Error("no service worker");
      await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(VAPID) }));
      const { ok } = await savePushSubscription(sub.toJSON(), locale, navigator.userAgent);
      if (!ok) throw new Error("save failed");
      setState("on");
    } catch (e) {
      console.error("enable notifications:", e);
      setMessage(t("error"));
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    setBusy(true);
    const reg = await getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await deletePushSubscription(sub.endpoint);
      await sub.unsubscribe();
    }
    setState("off");
    setBusy(false);
  };

  return (
    <div className={dark ? "a-card p-4" : "rounded-xl border border-slate-200 bg-mist p-4"}>
      <div className="flex items-start gap-3">
        {state === "on" ? <BellRing className="shrink-0 text-brand" /> : state === "blocked" ? <BellOff className="shrink-0 text-slate-400" /> : <Bell className={`shrink-0 ${dark ? "text-cyan" : "text-navy"}`} />}
        <div className="min-w-0 flex-1 text-sm">
          <p className={`font-semibold ${dark ? "text-white" : "text-navy"}`}>{state === "on" ? t("enabled") : t("title")}</p>
          <p className={dark ? "text-white/60" : "text-slate-600"}>
            {state === "unsupported" ? t("unsupported") : state === "ios-install" ? t("iosInstall") : state === "blocked" ? t("blocked") : t(hint === "staff" ? "staffHint" : "customerHint")}
          </p>
          {message && <p role="alert" className={`mt-1 ${dark ? "text-red-400" : "text-red-600"}`}>{message}</p>}
        </div>
      </div>
      {(state === "off" || state === "on") && (
        <div className="mt-3 flex flex-wrap gap-2">
          {state === "off" ? (
            <button type="button" className={dark ? "a-btn py-2" : "btn-primary py-2"} disabled={busy} onClick={enable}>{t("enable")}</button>
          ) : (
            <>
              {showTest && (
                <button
                  type="button"
                  className={dark ? "a-btn py-2" : "btn-primary py-2"}
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    const { sent } = await sendTestNotification();
                    setMessage(sent > 0 ? t("testSent") : t("error"));
                    setBusy(false);
                  }}
                >
                  {t("test")}
                </button>
              )}
              <button type="button" className={dark ? "a-btn-ghost py-2" : "btn-outline py-2"} disabled={busy} onClick={disable}>{t("disable")}</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
