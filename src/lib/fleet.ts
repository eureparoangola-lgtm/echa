import "server-only";
import { FLEET } from "./fleet-data.ts";
import type { Vehicle } from "./types.ts";
import { supabaseConfigured } from "./supabase/config.ts";
import { createClient } from "@supabase/supabase-js";

type VehicleRow = {
  slug: string;
  name: string;
  category: Vehicle["category"];
  seats: number;
  bags: number;
  transmission: Vehicle["transmission"];
  list_price_per_day: number | null;
  price_per_day: number | null;
  image: string;
  self_drive: boolean;
  featured: boolean;
  sort_order: number;
};

function fromRow(r: VehicleRow): Vehicle {
  return {
    slug: r.slug,
    name: r.name,
    category: r.category,
    seats: r.seats,
    bags: r.bags,
    transmission: r.transmission,
    listPricePerDay: r.list_price_per_day,
    pricePerDay: r.price_per_day,
    image: r.image,
    selfDrive: r.self_drive,
    featured: r.featured,
    sortOrder: r.sort_order,
  };
}

/** Active fleet from Supabase, or the bundled list when Supabase is not configured or fails. */
export async function getFleet(): Promise<Vehicle[]> {
  if (supabaseConfigured()) {
    // Public data: an anonymous client without cookies, cached for 5 minutes, keeps pages fast.
    const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: { persistSession: false },
      global: { fetch: (input, init) => fetch(input, { ...init, next: { revalidate: 300, tags: ["fleet"] } }) },
    });
    const { data, error } = await db
      .from("vehicles")
      .select("*")
      .eq("active", true)
      .order("sort_order");
    if (!error && data && data.length > 0) return (data as VehicleRow[]).map(fromRow);
    if (error) console.error("getFleet: falling back to bundled fleet:", error.message);
  }
  return [...FLEET].sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function getVehicle(slug: string): Promise<Vehicle | null> {
  const fleet = await getFleet();
  return fleet.find((v) => v.slug === slug) ?? null;
}
