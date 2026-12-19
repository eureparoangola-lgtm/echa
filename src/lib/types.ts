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
  user_id?: string | null;
  payment_method?: PaymentMethod | null;
  trip_mode?: TripMode | null;
  convoy?: ConvoyItem[] | null;
  preferences?: Preferences | null;
  driver_name?: string | null;
  driver_phone?: string | null;
  vehicle_plate?: string | null;
  trip_stage?: TripStage | null;
  driver_lat?: number | null;
  driver_lng?: number | null;
  driver_seen_at?: string | null;
  handover_code?: string | null;
  handed_over_at?: string | null;
};

export const PAYMENT_METHODS = ["mcx_express", "mcx_reference", "card", "transfer"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const TRIP_MODES = ["leisure", "executive", "events", "tourism"] as const;
export type TripMode = (typeof TRIP_MODES)[number];

export const TRIP_STAGES = ["en_route", "delivered", "returned"] as const;
export type TripStage = (typeof TRIP_STAGES)[number];

export type ConvoyItem = { slug: string; name: string; qty: number };

export const MUSIC = ["silence", "soft", "kizomba", "radio"] as const;
export const LANGUAGES = ["pt", "en", "fr"] as const;
export const DRESS = ["formal", "smart"] as const;
export type Preferences = {
  ac?: number;
  music?: (typeof MUSIC)[number];
  water?: boolean;
  language?: (typeof LANGUAGES)[number];
  dress?: (typeof DRESS)[number];
};
