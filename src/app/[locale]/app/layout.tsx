import type { Metadata } from "next";
import { AppSplash } from "@/components/AppSplash";
import { AppShell } from "@/components/app/AppShell";
import { AppTabBar } from "@/components/app/AppTabBar";
import { FLEET } from "@/lib/fleet-data";

export const metadata: Metadata = { robots: { index: false } };

/** The app: dark navy screens, a splash on launch and the bottom tab bar. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh w-full flex-1 bg-night text-white">
      <AppSplash />
      <AppShell images={FLEET.map((v) => v.image)} />
      <div className="mx-auto w-full max-w-lg pb-[calc(5.5rem+env(safe-area-inset-bottom))]">{children}</div>
      <AppTabBar />
    </div>
  );
}
