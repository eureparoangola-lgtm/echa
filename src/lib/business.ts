// Facts about E.CHABANGO as published on echabango.com. Change them here, not in the pages.
export const BUSINESS = {
  name: "E.CHABANGO Rent-a-Car",
  shortName: "E.CHABANGO",
  phone: "+244 948 000 940",
  whatsapp: "244948000940",
  email: "ecprestacaodeservicos@gmail.com",
  address: "Largo Serpa Pinto, Mutamba, Luanda, Angola",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=Largo+Serpa+Pinto+Mutamba+Luanda",
  founded: 2018,
  fleetSize: "24+",
  customers: "1000+",
  officeHours: { pt: "Segunda a sexta, 8h às 18h", en: "Monday to Friday, 8am to 6pm" },
} as const;

/** Driver fee per day in Kz, or null while it is to be confirmed. Server only. */
export function driverFeePerDay(): number | null {
  const raw = process.env.DRIVER_FEE_PER_DAY_KZ;
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}
