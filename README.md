# E.CHABANGO Rent-a-Car — booking app

Bilingual (Português / English) booking app for E.CHABANGO Rent-a-Car, Luanda. It works on phones and desktop and can be installed to the home screen (PWA). Built with Next.js 16, Supabase and Tailwind CSS 4, hosted on Vercel.

## What works today

- **Home, fleet, vehicle pages, services, company, contacts** in PT (default, `/`) and EN (`/en`). Visitors whose browser asks for English get English automatically.
- **Fleet of 26 vehicles** with prices and photos from echabango.com/frota, filters by category and "self-drive only".
- **Booking request** for the five services: self-drive, with driver, executive transfer, weddings and events, protocol service. It includes delivery address or airport with flight number, special requests, company NIF and a live price estimate.
- **Booking reference** (`ECH-XXXXXX`) and a confirmation page.
- **Manage booking**: the customer looks it up by reference and phone.
- **Back office** at `/admin` for staff: bookings list, status changes (requested → confirmed → paid → in progress → completed / cancelled), internal notes and a WhatsApp link to the customer. Every status change is logged.
- **Demo mode**: without Supabase keys, the fleet comes from `src/lib/fleet-data.ts` and booking requests are sent to E.CHABANGO by WhatsApp.

## Run locally

```bash
npm install
cp .env.example .env.local   # optional: fill in Supabase keys
npm run dev                  # http://localhost:3000
npm test                     # unit tests (pricing, validation, translations)
npm run build
```

## Connect Supabase

1. Create a project at supabase.com (region: closest to Angola, e.g. Frankfurt or London).
2. In **SQL Editor**, open a **new query**, paste `supabase/migrations/20261218000000_init.sql` and run it.
   Then open **another new query** (clear the editor first), paste `supabase/seed.sql` and run it.
   Both files are safe to run again. Check with `select count(*) from public.vehicles;` (expect 26).
   With the Supabase CLI instead: `supabase link --project-ref <ref>` then `supabase db push` and run the seed.
3. Create the first staff user: **Authentication → Users → Add user** (email + password), then in SQL Editor:
   ```sql
   insert into public.staff (user_id, full_name, role)
   select id, 'Nome do Admin', 'admin' from auth.users where email = 'admin@example.com';
   ```
4. Copy **Project URL**, **anon key** and **service_role key** from **Project Settings → API** into the environment variables below.

## Deploy on Vercel

1. **Add New → Project**, import this GitHub repository. Framework: Next.js (detected).
2. Environment variables:

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase service_role key (server only, keep secret) |
   | `NEXT_PUBLIC_SITE_URL` | e.g. `https://echabango.com` |
   | `DRIVER_FEE_PER_DAY_KZ` | Driver fee per day in Kz, or empty for "to be confirmed" |

3. Deploy. Then **Settings → Domains** to point echabango.com at it when E.CHABANGO is ready.

## Security model

- Row-level security is on for every table. Visitors can only read active vehicles.
- Booking requests are validated and priced on the server, then stored with the service-role key. Customers cannot read other bookings; "Manage booking" needs both reference and phone.
- Staff access the back office through Supabase Auth and the `staff` table (`admin`, `agent`, `driver`).

## To confirm with E.CHABANGO

- Driver fee per day, and transfer, event and protocol prices (today these show "to be confirmed" and the team sends a quote).
- Deposit (caução) amount and self-drive requirements (minimum age, licence years).
- Which vehicles are offered without a driver (the limousine and the 32-seat minibus are set to "with driver only").
- Terms and conditions text, payment details (IBAN, Multicaixa Express number), professional email address.
- Permission to use their logo, photos and testimonial (taken from echabango.com).

## Roadmap

1. **Now (MVP)**: booking requests, manage booking, back office. ✅
2. **Operations**: online payment (ProxyPay / AppyPay references, Multicaixa Express), WhatsApp notifications, fleet calendar and availability check, photo check-in / check-out with damage photos, deposit tracking.
3. **Growth**: company accounts with monthly invoices, diaspora card payments, loyalty points, wedding package builder, live driver tracking, SOS button, AI assistant (PT/EN).
4. **Production**: AGT-certified invoicing integration, App Store / Play Store builds.
