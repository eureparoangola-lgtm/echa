/** Value for <input type="datetime-local">, in Luanda time (UTC+1, no daylight saving). */
export function toLuandaInput(d: Date): string {
  const shifted = new Date(d.getTime() + 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 16);
}

/** Parses a datetime-local value as Luanda time (UTC+1). */
export function fromLuandaInput(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const d = new Date(`${value}:00+01:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Tomorrow at 09:00 Luanda time, and the day after at 09:00. */
export function defaultRange(now = new Date()): { start: string; end: string } {
  const today = toLuandaInput(now).slice(0, 10);
  const base = new Date(`${today}T09:00:00+01:00`);
  const start = new Date(base.getTime() + 24 * 3600 * 1000);
  const end = new Date(start.getTime() + 24 * 3600 * 1000);
  return { start: toLuandaInput(start), end: toLuandaInput(end) };
}
