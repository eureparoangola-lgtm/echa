# E.CHABANGO Rent-a-Car — booking app

Bilingual (Português / English) booking app for E.CHABANGO Rent-a-Car, Luanda. It works on phones and desktop and can be installed to the home screen (PWA). Built with Next.js 16, Supabase and Tailwind CSS 4, hosted on Vercel.

## What works today

- **Home, fleet, vehicle pages, services, company, contacts** in PT (default, `/`) and EN (`/en`). Visitors whose browser asks for English get English automatically.
- **Fleet of 26 vehicles** with prices and photos from echabango.com/frota, filters by category and "self-drive only".
- **Phone sign-up with SMS code**, read automatically on Android and offered by the keyboard on iPhone. A verified number is needed to book.
- **Install banner** for the home screen, and **push notifications** for staff (new bookings) and customers (status changes).
- **Booking request** for the five services: self-drive, with driver, executive transfer, weddings and events, protocol service. It includes delivery address or airport with flight number, special requests, company NIF and a live price estimate.
- **Booking reference** (`ECH-XXXXXX`) and a confirmation page.
- **My account** (`/conta`): the customer's bookings and notification switch.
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

## Phone sign-in (SMS code)

Customers sign in with their phone number and a 6-digit SMS code; a verified number is needed to send a booking.
The code fills in by itself on Android (Chrome reads the SMS) and is offered above the keyboard on iPhone, then it is submitted automatically.

1. Run `supabase/migrations/20261219000000_customers_push.sql` in the SQL Editor (new query), like the first migration.
2. **Authentication → Sign In / Providers → Phone**: turn it on and choose an SMS provider. Use **Twilio** (Programmable Messaging) or MessageBird/Vonage, **not Twilio Verify**: Verify writes its own message, which breaks the automatic reading of the code.
3. Set the **SMS message** to exactly this, with the domain the app runs on (the address bar without `https://`):
   ```
   O seu código E.CHABANGO: {{ .Code }}

   @echabango.com #{{ .Code }}
   ```
   Android only fills the code in when that last line matches the site's domain. While the app is on a Vercel address, use that one (e.g. `@echa.vercel.app #{{ .Code }}`) and change it when echabango.com points to Vercel.
4. To try it without paying for SMS, add a **test phone number** with a fixed code on the same page.
5. **Authentication → URL Configuration**: set the Site URL to the app's address.

Notes: SMS to Angola (+244) costs per message, and the provider may ask to register a sender name such as "ECHABANGO". Supabase limits how often codes can be sent; the app waits 60 seconds before offering to resend.

## Notifications and the installable app

- **Keys:** sign in at `/admin` as an admin. While notifications are not set up, the page shows **Generate keys**. Copy both values into Vercel as `NEXT_PUBLIC_VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`, then **redeploy**. Keep the private key secret, and keep the same pair afterwards: a new pair cancels every existing subscription.
- **Staff:** each staff member opens `/admin` on their phone or computer and taps **Ativar notificações** to be alerted of every new booking.
- **Customers:** they turn notifications on after booking or in **A minha conta**, and are notified when a booking is confirmed, paid, in progress, completed or cancelled.
- **Install:** phones get a banner inviting them to install the app. Android shows an Install button. iPhone has no install button (Apple's rule), so the banner shows the two Share-menu steps.
- **iPhone:** notifications work on iOS 16.4 or newer, and only after the app is added to the Home Screen and opened from its icon. The app explains this on iPhone.

## The installed app

When opened from the home screen, the site switches to an app look:

- **Launch:** the logo in the centre on navy (from the phone's own launch screen: the manifest on Android, launch images on iPhone), then a short animation: a car drives in along a road and turns its headlights on. It plays once per launch.
- **Start:** the app opens at `/app`. Customers who are not signed in see the welcome screen (the fleet driving past, and phone sign-in / sign-up in a bottom sheet). Signed-in customers go straight to the app home.
- **Look:** a compact top bar (language, WhatsApp), a bottom tab bar (Início, Frota, Reservar, Serviços, Conta), compact page headers and fade transitions. The website menu, footer and floating WhatsApp button are hidden. Layout respects the iPhone notch and home bar.
- **Preview on a computer:** open any page with `?app=1` to see the app look in a normal browser tab (`?app=0` to go back).

Phones that installed the app before this version keep the old start address until the app is removed and installed again (Android may update it by itself within a day).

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
   | `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Push public key (see Notifications) |
   | `VAPID_PRIVATE_KEY` | Push private key (server only, keep secret) |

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
