export const CATEGORIES = ["luxury", "executive", "economy", "suv", "van", "limousine"] as const;
export type Category = (typeof CATEGORIES)[number];

export type Vehicle = {
  slug: string;
  name: string;
  category: Category;
  seats: number;
  bags: number;
  transmission: "automatic" | "manual";
  /** Crossed-out "was" price per day in Kz, if any. */
  listPricePerDay: number | null;
  /** Price per day in Kz. null means "on request". */
  pricePerDay: number | null;
  image: string;
  /** false: only rented with a driver. */
  selfDrive: boolean;
  featured: boolean;
  sortOrder: number;
};

export const SERVICES = ["self_drive", "with_driver", "transfer", "event", "protocol"] as const;
export type Service = (typeof SERVICES)[number];

export const LOCATIONS = ["office", "airport_aiaan", "airport_4fev", "address"] as const;
export type Location = (typeof LOCATIONS)[number];

export const BOOKING_STATUSES = [
  "requested",
  "confirmed",
  "paid",
  "in_progress",
  "completed",
  "cancelled",
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export type Booking = {
  id: string;
  reference: string;
  status: BookingStatus;
  service: Service;
  vehicle_slug: string | null;
  vehicle_name: string | null;
  start_at: string;
  end_at: string;
  pickup_location: Location;
  pickup_address: string | null;
  return_location: Location;
  return_address: string | null;
  flight_number: string | null;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  company_name: string | null;
  company_nif: string | null;
  extras: string[];
  notes: string | null;
  locale: string;
  days: number;
  estimated_total_kz: number | null;
  staff_notes: string | null;
  created_at: string;
};
