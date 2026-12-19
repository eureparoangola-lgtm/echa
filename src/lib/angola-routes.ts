/** Curated trips from Luanda ("Roteiros em Angola"), each paired with suitable vehicles. */
export type AngolaRoute = {
  slug: string;
  /** Translation key under app.routes.<slug>. */
  duration: "day" | "weekend" | "multi";
  road: "asphalt" | "mixed" | "offroad";
  vehicles: string[];
  /** Two colours for the card artwork. */
  colors: [string, string];
};

export const ANGOLA_ROUTES: AngolaRoute[] = [
  { slug: "miradouro-da-lua", duration: "day", road: "asphalt", vehicles: ["jetour-t2", "novo-toyota-prado", "hyundai-staria"], colors: ["#c2410c", "#071d4f"] },
  { slug: "cabo-ledo", duration: "weekend", road: "mixed", vehicles: ["novo-toyota-prado", "land-cruiser-lc300", "hyundai-h1"], colors: ["#0891b2", "#071d4f"] },
  { slug: "kissama", duration: "day", road: "offroad", vehicles: ["land-cruiser-lc300", "toyota-prado-txl", "lexus-jeep-570"], colors: ["#4d7c0f", "#071d4f"] },
  { slug: "kalandula", duration: "weekend", road: "mixed", vehicles: ["land-cruiser-vxr", "nissan-patrol-2025-preto", "toyota-hiace"], colors: ["#0e7490", "#052e16"] },
  { slug: "serra-da-leba", duration: "multi", road: "mixed", vehicles: ["land-cruiser-lc300", "nissan-patrol-2025-preto", "novo-toyota-prado"], colors: ["#7c2d12", "#1e1b4b"] },
];
