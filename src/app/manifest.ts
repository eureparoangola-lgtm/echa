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
    background_color: "#071d4f",
    theme_color: "#071d4f",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Reservar", short_name: "Reservar", url: "/reservar", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "As minhas reservas", short_name: "Reservas", url: "/conta", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
