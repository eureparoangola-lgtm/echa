// "Diga o destino, n.º de pessoas ou ocasião": reads a request written (or spoken) in Portuguese or
// English and suggests vehicles or a combination of vehicles. Rule-based, runs in the browser,
// so it is instant and needs no external service.
import { roadGrade } from "./vehicle-profile.ts";
import type { Category, Service, Vehicle } from "./types.ts";

export const OCCASIONS = ["wedding", "protocol", "business", "airport", "tourism", "economy", "luxury"] as const;
export type Occasion = (typeof OCCASIONS)[number];

export type SearchIntent = {
  people: number | null;
  cars: number | null;
  occasion: Occasion | null;
  /** true: with a driver; false: self-drive; null: not said. */
  driver: boolean | null;
  when: "today" | "tomorrow" | "weekend" | null;
  offroad: boolean;
};

export type PackageItem = { vehicle: Vehicle; qty: number };
export type SearchPackage = { items: PackageItem[]; perDay: number | null; seats: number; service: Service };

const NUMBER_WORDS: Record<string, number> = {
  um: 1, uma: 1, one: 1, dois: 2, duas: 2, two: 2, "três": 3, tres: 3, three: 3, quatro: 4, four: 4,
  cinco: 5, five: 5, seis: 6, six: 6, sete: 7, seven: 7, oito: 8, eight: 8, nove: 9, nine: 9,
  dez: 10, ten: 10, onze: 11, eleven: 11, doze: 12, twelve: 12, quinze: 15, fifteen: 15,
  vinte: 20, twenty: 20, trinta: 30, thirty: 30,
};

const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

function countBefore(text: string, nouns: string): number | null {
  const num = `(\\d{1,3}|${Object.keys(NUMBER_WORDS).map(fold).join("|")})`;
  const m = new RegExp(`\\b${num}\\s+(?:\\w+\\s+)?(?:${nouns})\\b`).exec(text);
  if (!m) return null;
  const raw = m[1];
  const n = /^\d+$/.test(raw) ? Number(raw) : NUMBER_WORDS[raw];
  return n && n > 0 && n <= 200 ? n : null;
}

const has = (text: string, words: string[]) => words.some((w) => new RegExp(`\\b${w}`).test(text));

export function parseQuery(query: string): SearchIntent {
  const t = fold(query);
  const people = countBefore(t, "pessoas?|passageiros?|people|persons?|passengers?|convidados?|guests?|lugares|seats|pax");
  const cars = countBefore(t, "carros?|viaturas?|cars?|vehicles?|jipes?|suvs?|vans?|carrinhas?");

  let occasion: Occasion | null = null;
  if (has(t, ["casamento", "noiv", "wedding", "bride", "groom", "pedido de casamento", "cortejo"])) occasion = "wedding";
  else if (has(t, ["protocol", "embaixad", "embass", "ministeri", "ministr", "delegac", "delegation", "comitiva", "escolta", "escort"])) occasion = "protocol";
  else if (has(t, ["aeroporto", "airport", "voo", "flight", "transfer", "aiaan", "4 de fevereiro"])) occasion = "airport";
  else if (has(t, ["negocio", "business", "reuniao", "meeting", "conferencia", "conference", "executiv", "empresa", "corporate"])) occasion = "business";
  else if (has(t, ["turism", "tourism", "passeio", "roteiro", "ferias", "holiday", "kalandula", "kissama", "cabo ledo", "miradouro", "lubango", "benguela", "namibe", "huambo", "malanje", "leba", "safari"])) occasion = "tourism";
  else if (has(t, ["luxo", "luxury", "vip", "premium"])) occasion = "luxury";
  else if (has(t, ["barat", "economic", "cheap", "budget", "em conta"])) occasion = "economy";

  const offroad = has(t, ["provincia", "province", "off-road", "offroad", "4x4", "picada", "terra batida", "dirt", "mato", "interior", "kalandula", "kissama", "lubango", "huambo", "malanje", "leba", "safari"]);

  let driver: boolean | null = null;
  if (has(t, ["sem motorista", "sem condutor", "self drive", "self-drive", "eu conduzo", "i drive", "without driver"])) driver = false;
  else if (has(t, ["com motorista", "com condutor", "motorista", "condutor", "chauffeur", "driver"])) driver = true;

  const when = has(t, ["amanha", "tomorrow"]) ? "tomorrow" : has(t, ["hoje", "today", "agora", "now"]) ? "today" : has(t, ["fim de semana", "fim-de-semana", "weekend"]) ? "weekend" : null;

  return { people, cars, occasion, driver, when, offroad };
}

function serviceFor(i: SearchIntent): Service {
  if (i.occasion === "wedding") return "event";
  if (i.occasion === "protocol") return "protocol";
  if (i.occasion === "airport") return "transfer";
  if (i.driver === false) return "self_drive";
  if (i.driver === true || i.occasion === "business" || i.occasion === "tourism") return "with_driver";
  return "self_drive";
}

const priced = (v: Vehicle) => v.pricePerDay != null;
const byPrice = (a: Vehicle, b: Vehicle) => (a.pricePerDay ?? Infinity) - (b.pricePerDay ?? Infinity);

function pkg(items: PackageItem[], service: Service): SearchPackage {
  let perDay: number | null = 0;
  let seats = 0;
  for (const { vehicle, qty } of items) {
    seats += vehicle.seats * qty;
    perDay = perDay == null || vehicle.pricePerDay == null ? null : perDay + vehicle.pricePerDay * qty;
  }
  return { items, perDay, seats, service };
}

/** Vans to carry n guests: the cheapest single van type that fits in the fewest vehicles. */
function guestVans(n: number, pool: Vehicle[]): PackageItem[] {
  if (n <= 0) return [];
  const vans = pool.filter((v) => v.category === "van");
  if (vans.length === 0) return [];
  // Priced vans first (instant estimate); the 32-seat bus (on request) only for very large groups.
  const options = vans.map((v) => ({ vehicle: v, qty: Math.ceil(n / v.seats) }));
  const cost = (o: PackageItem) => (o.vehicle.pricePerDay == null ? Infinity : o.vehicle.pricePerDay * o.qty);
  const pricedFit = options.filter((o) => o.vehicle.pricePerDay != null && o.qty <= 3).sort((a, b) => a.qty - b.qty || cost(a) - cost(b));
  if (pricedFit.length) return [pricedFit[0]];
  options.sort((a, b) => a.qty - b.qty || cost(a) - cost(b));
  return [options[0]];
}

const CATEGORY_FOR: Partial<Record<Occasion, Category[]>> = {
  business: ["executive", "luxury"],
  luxury: ["luxury", "executive", "limousine"],
  economy: ["economy"],
  airport: ["executive", "suv", "luxury"],
};

/** Up to three suggestions for a parsed request. */
export function recommend(intent: SearchIntent, fleet: Vehicle[]): SearchPackage[] {
  const service = serviceFor(intent);
  const pool = fleet.filter((v) => (service === "self_drive" ? v.selfDrive : true));
  const out: SearchPackage[] = [];

  if (intent.occasion === "wedding") {
    const mains = ["mercedes-s500-2025", "limousine", "porsche-panamera"]
      .map((s) => pool.find((v) => v.slug === s))
      .filter((v): v is Vehicle => v != null);
    const guests = intent.people != null ? Math.max(0, intent.people - 2) : 0;
    for (const main of mains) out.push(pkg([{ vehicle: main, qty: 1 }, ...guestVans(guests, pool)], service));
    return out.slice(0, 3);
  }

  const people = intent.people ?? (intent.cars ? intent.cars : 1);
  let cars = intent.cars ?? 1;
  // Large groups without a number of cars: vans.
  if (!intent.cars && people > 8) {
    const vans = pool.filter((v) => v.category === "van").sort(byPrice);
    for (const v of vans) out.push(pkg([{ vehicle: v, qty: Math.ceil(people / v.seats) }], service));
    out.sort((a, b) => a.items[0].qty - b.items[0].qty || (a.perDay ?? 9e15) - (b.perDay ?? 9e15));
    return out.slice(0, 3);
  }
  cars = Math.max(1, Math.min(cars, 10));
  const need = Math.ceil(people / cars);

  let candidates = pool.filter((v) => v.seats >= need);
  if (intent.offroad || intent.occasion === "tourism") {
    const tough = candidates.filter((v) => roadGrade(v) === "province");
    if (tough.length) candidates = tough;
  } else if (intent.occasion && CATEGORY_FOR[intent.occasion]) {
    const cats = CATEGORY_FOR[intent.occasion]!;
    const match = candidates.filter((v) => cats.includes(v.category));
    if (match.length) candidates = match;
  }
  candidates = candidates.filter(priced).sort(byPrice);
  // A spread of budgets: cheapest three for "economy"; otherwise low, middle and top of the range
  // (top first for luxury and business).
  let picks = candidates;
  if (intent.occasion !== "economy" && candidates.length > 3) {
    picks = [candidates[0], candidates[Math.floor(candidates.length / 2)], candidates[candidates.length - 1]];
  }
  picks = picks.slice(0, 3);
  if (intent.occasion === "luxury" || intent.occasion === "business") picks.reverse();

  for (const v of picks) out.push(pkg([{ vehicle: v, qty: cars }], service));
  return out;
}
