export function formatKz(value: number, locale: string): string {
  const n = new Intl.NumberFormat(locale === "en" ? "en-US" : "pt-AO", {
    maximumFractionDigits: 0,
  }).format(value);
  return `${n} Kz`;
}

export function formatDateTime(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "pt-AO", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Luanda",
  }).format(new Date(iso));
}

/** Angolan numbers: accepts 9 digits (9XXXXXXXX) or +244 / 00244 prefixed; returns +2449XXXXXXXX. */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/[^\d+]/g, "");
  let d = digits.startsWith("+") ? digits.slice(1) : digits;
  if (d.startsWith("00")) d = d.slice(2);
  if (/^9\d{8}$/.test(d)) return `+244${d}`;
  if (/^2449\d{8}$/.test(d)) return `+${d}`;
  // International numbers (diaspora, visitors): 8 to 15 digits with a country code.
  if (digits.startsWith("+") || digits.startsWith("00")) {
    if (/^\d{8,15}$/.test(d)) return `+${d}`;
  }
  return null;
}
