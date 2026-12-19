import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "E.CHABANGO Rent-a-Car",
    short_name: "E.CHABANGO",
    description: "Aluguer de viaturas com e sem condutor em Luanda.",
    id: "/app",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    lang: "pt-AO",
    categories: ["travel", "business"],
    background_color: "#030c24",
    theme_color: "#030c24",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Frota", short_name: "Frota", url: "/app/frota", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "As minhas viagens", short_name: "Viagens", url: "/app/viagens", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "SOS 24/24", short_name: "SOS", url: "/app/viagens?sos=1", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
