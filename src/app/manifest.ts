import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "E.CHABANGO Rent-a-Car",
    short_name: "E.CHABANGO",
    description: "Aluguer de viaturas com e sem condutor em Luanda.",
    start_url: "/",
    display: "standalone",
    background_color: "#071d4f",
    theme_color: "#071d4f",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
