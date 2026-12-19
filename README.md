# E.CHABANGO Rent-a-Car — booking app

Bilingual (Português / English) booking app for E.CHABANGO Rent-a-Car, Luanda. It works on phones and desktop and can be installed to the home screen (PWA). Built with Next.js 16, Supabase and Tailwind CSS 4, hosted on Vercel.

## What works today

- **Home, fleet, vehicle pages, services, company, contacts** in PT (default, `/`) and EN (`/en`). Portuguese is always the starting language, whatever the phone's language; English is one tap away in the language switch.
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
   Then run the other migrations, **each in its own new query, in this order**:
   - `20261219000000_customers_push.sql`: customer profiles, phone sign-in and notifications.
   - `20261220000000_app_features.sql`: live trips, inspections, SOS, documents and the private `private-files` storage bucket. It needs the file before it.

   Every file is safe to run again.
   With the Supabase CLI instead: `supabase link --project-ref <ref>` then `supabase db push` and run the seed.
3. Make yourself the first admin (once the app is deployed and phone sign-in works):
   - Open `/admin` on the site, choose **Telefone**, and sign in with your own phone number.
   - The page says the account has no access yet and shows one line of SQL with your account in it. Tap **Copiar**.
   - In Supabase, open **SQL Editor → New query**, paste the line, press **Run**, then reload `/admin`.
   - Add more staff the same way: they sign in at `/admin` and send you their line. Change `'admin'` to `'agent'` (bookings) or `'driver'` before running it.
   - Without phone sign-in, you can instead create an email user in **Authentication → Users → Add user → Create new user** (tick **Auto Confirm User**), sign in at `/admin` with **Email**, and run the line it shows.
4. Copy **Project URL**, **anon key** and **service_role key** from **Project Settings → API** into the environment variables below.

## Phone sign-in (code by WhatsApp)

Customers and staff sign in with their phone number and a 6-digit code. The code goes **by WhatsApp**, with a "Receber por SMS" link as a backup. If WhatsApp cannot be sent at all (for example, not set up yet), the app sends an SMS by itself, so sign-in keeps working.
In WhatsApp the customer taps **Copiar código** and comes back; the code goes in with the **Colar código** button, or by itself on phones that already allow it, and is submitted automatically. By SMS, the code fills in by itself on Android and is offered above the keyboard on iPhone.

Supabase can send WhatsApp codes only through **Twilio**. Set it up once:

1. Run `supabase/migrations/20261219000000_customers_push.sql` in the SQL Editor (new query), like the first migration.
2. Create a Twilio account (twilio.com) and add credit.
3. **Easiest: Twilio Verify.** In Twilio: **Verify → Services → Create**, name it "E.CHABANGO", and turn on the **WhatsApp** and **SMS** channels. Twilio writes the WhatsApp message itself (an approved "authentication" message with a Copy code button). Twilio may ask you to connect a WhatsApp Business number for E.CHABANGO to the service; follow its steps.
4. In Supabase: **Authentication → Sign In / Providers → Phone**: turn it on, choose **Twilio Verify**, and paste the **Account SID**, **Auth Token** and **Verify Service SID** from Twilio. Save.
5. To try it without paying, add a **test phone number** with a fixed code on the same Supabase page.
6. **Authentication → URL Configuration**: set the Site URL to the app's address.

Other choice: **Twilio (Programmable Messaging)** with your own WhatsApp sender and an approved WhatsApp *authentication* template, whose SID goes in Supabase's **Twilio Content SID** field. Choose this if you also want SMS codes to fill in by themselves on Android; then set the SMS message to:
```
O seu código E.CHABANGO: {{ .Code }}

@echabango.com #{{ .Code }}
```
(the last line must match the site's domain; while on Vercel, use that address, e.g. `@echa.vercel.app #{{ .Code }}`).

To send codes by SMS first instead of WhatsApp, set `NEXT_PUBLIC_OTP_CHANNEL=sms` in Vercel and redeploy.

Notes: WhatsApp and SMS codes to Angola (+244) are paid per message by Twilio. Supabase limits how often codes can be sent; the app waits 60 seconds before offering to resend.

## Notifications and the installable app

- **Keys:** sign in at `/admin` as an admin. While notifications are not set up, the page shows **Generate keys**. Copy both values into Vercel as `NEXT_PUBLIC_VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`, then **redeploy**. Keep the private key secret, and keep the same pair afterwards: a new pair cancels every existing subscription.
- **Staff:** each staff member opens `/admin` on their phone or computer and taps **Ativar notificações** to be alerted of every new booking.
- **Customers:** they turn notifications on after booking or in **A minha conta**, and are notified when a booking is confirmed, paid, in progress, completed or cancelled.
- **Install:** phones get a banner inviting them to install the app. Android shows an Install button. iPhone has no install button (Apple's rule), so the banner shows the two Share-menu steps.
- **iPhone:** notifications work on iOS 16.4 or newer, and only after the app is added to the Home Screen and opened from its icon. The app explains this on iPhone.

## The app (`/app`)

The installed app, and anyone who opens `/app`, gets a dark app in E.CHABANGO's navy and blue. The website (`/`, `/frota`, …) keeps its own light design. Once installed, a link to a website page opens the matching app screen instead.

- **Splash:** the crest and tagline, headlights that light up an SUV, and a loading bar while the fleet photos are cached. It plays once per launch.
- **Start:** the customer picks a trip mode (Particular & Lazer, Executivo & Protocolo, Casamentos & Eventos, Turismo em Angola), then signs in with their phone. The mode changes what the home screen highlights, and can be changed in Perfil.
- **Início:** delivery point (Mutamba by default, a saved address or the customer's current location), smart search, category chips, featured vehicles and quick links for the mode.
  - Smart search reads plain Portuguese or English, typed or spoken, for example "casamento 80 convidados sábado" or "Land Cruiser para Benguela". It suggests vehicles at low, middle and top budgets, or a cortege for weddings.
  - Smart search uses rules, not an outside AI service, so it costs nothing and works offline.
- **Frota:** chips for category and use (Com motorista, Off-road / províncias, 7+ lugares). Up to 3 vehicles can be compared side by side.
- **Vehicle page:**
  - Road grade (city, coast, provinces) and a luggage check.
  - Favourite heart.
  - Toggles for driver, Wi-Fi, decoration and escort, with a live price.
  - A WhatsApp button that asks the team for 360° photos or video.
- **Checkout:**
  - Payment choice: Multicaixa Express, Multicaixa reference, Visa / Mastercard, or bank transfer. Payment itself is still arranged by the team; the choice tells them how.
  - Company invoice with NIF, saved for next time.
  - Discount breakdown for longer rentals, free delivery and free cancellation.
- **Eventos:**
  - Weddings, with a cortege builder (for example S500 + 2 Land Cruiser LC300 plus guest vans). A cortege is always sent as a quote.
  - Protocol.
  - Tourism, with 5 routes from Luanda: Miradouro da Lua, Cabo Ledo, Kalandula, Benguela / Lobito and Serra da Leba.
- **Viagens:** the live trip, described in the next section, then booking history.
- **Perfil:**
  - Clube Chabango tier (Membro, Prata from 3 trips, Ouro from 10).
  - Trip mode; ID / passport / licence upload (checked by staff in `/admin`); company billing; saved addresses; driver preferences (temperature, music, language, dress); favourites; notifications.
- **Offline:** if the phone loses signal, an emergency card with call and SMS links opens.
- **Preview on a computer:** open `/app` in a normal browser tab.

## Live trips (driver link)

1. In `/admin`, open a booking and fill in **driver, driver phone and plate**. This creates a private driver link and a 6-digit handover code.
2. Tap **Enviar ao motorista**: WhatsApp opens with the link. The driver opens it on their phone (no account needed) and taps **A caminho**. The phone then shares its location while the page is open, and the customer sees the car on the map with an ETA.
3. **Vistoria digital:** the driver and the customer both take photos of the car (front, back, sides, odometer, fuel). Each photo is stamped with the date and time. Staff see them in `/admin`.
4. **Chave digital:** at handover the customer reads their code to the driver, who types it in. The trip then moves to "Em viagem" (status in progress). A wrong code is refused.
5. **SOS 24/24** (in Viagens, or the app icon's long-press menu):
   - Sends the problem, location, booking and plate to staff (a push notification, and a list in `/admin#sos`).
   - Then opens WhatsApp. Call and SMS links work without internet.

The map uses OpenStreetMap data with CARTO's dark tiles (free, no key; for heavy use, CARTO asks for a plan).

## Deploy on Vercel

1. **Add New → Project**, import this GitHub repository. Framework: Next.js (detected).
2. Environment variables:

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase service_role key (server only, keep secret) |
   | `NEXT_PUBLIC_SITE_URL` | e.g. `https://echabango.com` |
   | `NEXT_PUBLIC_OTP_CHANNEL` | Optional. `sms` to send codes by SMS first (default: WhatsApp) |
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
- Prices of the extras (Wi-Fi, decoration, escort and the rest show "a confirmar"); set them in `src/lib/extras.ts`.
- Clube Chabango tiers and perks (today: 3 and 10 trips, perks are wording only), road grades per vehicle (`src/lib/vehicle-profile.ts`, indicative) and the tourism routes (`src/lib/angola-routes.ts`).
- Terms and conditions text, payment details (IBAN, Multicaixa Express number), professional email address.
- Permission to use their logo, photos and testimonial (taken from echabango.com).

## Not real yet

These are shown as requests or left out on purpose, so nothing pretends to work:

- No payment is taken in the app. A real gateway (ProxyPay, AppyPay, EMIS) is needed for Multicaixa Express, references and cards, and for deposit holds or split payments.
- No 360° or AR view: the vehicle page asks the team for photos or video on WhatsApp.
- No flight-tracking API: the flight number is passed to the team.
- No automatic ID check: staff verify uploaded documents by hand.
- No monthly corporate billing: the NIF is put on each booking's invoice.
- The driver's location updates only while the driver page is open on their phone.

## Roadmap

1. **Now (MVP)**: booking requests, manage booking, back office. ✅
2. **Operations**: online payment (ProxyPay / AppyPay references, Multicaixa Express), WhatsApp notifications, fleet calendar and availability check, photo check-in / check-out with damage photos, deposit tracking.
3. **Growth**: company accounts with monthly invoices, diaspora card payments, loyalty points, wedding package builder, live driver tracking, SOS button, AI assistant (PT/EN).
4. **Production**: AGT-certified invoicing integration, App Store / Play Store builds.
