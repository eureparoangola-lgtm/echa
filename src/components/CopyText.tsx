"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";

/** A read-only block of text with a copy button. */
export function CopyText({ text }: { text: string }) {
  const t = useTranslations("admin");
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-xl border border-slate-200 bg-mist p-3">
      <pre className="whitespace-pre-wrap break-all font-mono text-xs text-navy">{text}</pre>
      <button
        type="button"
        className="btn-outline mt-2 py-1.5 text-sm"
        onClick={async () => {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? t("copied") : t("copy")}
      </button>
    </div>
  );
}
