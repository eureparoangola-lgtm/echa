import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { InstallBanner } from "@/components/InstallBanner";

/** The website: header, page, footer, WhatsApp button and the install offer for the app. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <WhatsAppFloat />
      <InstallBanner />
    </>
  );
}
