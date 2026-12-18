"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";

const b64url = (buf: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

/** Creates a VAPID key pair in the browser (Web Crypto, P-256) for the Vercel settings. */
export function VapidGenerator() {
  const t = useTranslations("admin");
  const [keys, setKeys] = useState<{ pub: string; priv: string } | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const generate = async () => {
    const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const pub = b64url(await crypto.subtle.exportKey("raw", pair.publicKey));
    const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
    setKeys({ pub, priv: jwk.d! });
  };

  const row = (name: string, value: string) => (
    <div key={name}>
      <p className="font-mono text-xs font-bold text-navy">{name}</p>
      <div className="mt-1 flex gap-2">
        <input readOnly value={value} className="field font-mono text-xs" onFocus={(e) => e.currentTarget.select()} />
        <button
          type="button"
          className="btn-outline py-2"
          onClick={async () => {
            await navigator.clipboard.writeText(value);
            setCopied(name);
          }}
        >
          {copied === name ? t("copied") : t("copy")}
        </button>
      </div>
    </div>
  );

  return (
    <div className="card mb-6 border-amber-300 bg-amber-50 p-5">
      <h2 className="font-bold text-navy">{t("vapidTitle")}</h2>
      <p className="mt-1 text-sm text-slate-700">{t("vapidText")}</p>
      {!keys ? (
        <button type="button" className="btn-primary mt-4 py-2" onClick={generate}>{t("vapidGenerate")}</button>
      ) : (
        <div className="mt-4 space-y-3">
          {row("NEXT_PUBLIC_VAPID_PUBLIC_KEY", keys.pub)}
          {row("VAPID_PRIVATE_KEY", keys.priv)}
        </div>
      )}
    </div>
  );
}
