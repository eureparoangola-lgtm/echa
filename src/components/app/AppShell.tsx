"use client";
import { useEffect } from "react";
import { useRouter } from "@/i18n/navigation";
import { getRegistration } from "@/lib/pwa";

/**
 * Work done while the splash plays: prefetch the main screens and ask the service worker to cache
 * the fleet photos, so the app opens instantly next time and copes with weak mobile data.
 */
export function AppShell({ images }: { images: string[] }) {
  const router = useRouter();
  useEffect(() => {
    for (const href of ["/app/inicio", "/app/frota", "/app/eventos", "/app/viagens", "/app/perfil"] as const) {
      router.prefetch(href);
    }
    let cancelled = false;
    (async () => {
      const reg = await getRegistration().catch(() => null);
      const sw = reg?.active ?? (await navigator.serviceWorker?.ready.catch(() => null))?.active;
      if (!cancelled && sw) sw.postMessage({ type: "precache", urls: ["/brand/logo.webp", "/offline.html", ...images] });
    })();
    return () => {
      cancelled = true;
    };
  }, [router, images]);
  return null;
}
