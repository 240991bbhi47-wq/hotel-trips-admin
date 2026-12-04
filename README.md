# Hotels & Trips Admin

Full-stack admin system for hotels and tour operators (Arabic / English, responsive, light and dark mode), plus a small customer booking site that uses the same database.

**Stack:** Node.js 22 + Express, SQLite (built-in `node:sqlite`, no native build), vanilla JS front end, Chart.js. No build step.

## Run it

```bash
npm install
npm run seed            # demo data + 3 demo users (password Demo@12345)  OR  npm run create-admin -- "Name" you@mail.com 'StrongPass123'
npm start               # http://localhost:3000   (customer site: http://localhost:3000/site/)
npm test                # API tests (roles, overbooking, pricing, payments, crew clashes)
```

Demo users (delete or change them before real use): `admin@example.com`, `agent@example.com`, `accountant@example.com`, password `Demo@12345`.

Configuration is by environment variables, see `.env.example` (currency, company name, SMTP, cost ratio). Currency shown on screen is set in `public/js/config.js`.

## What is inside (mapped to the requirements)

| # | Requirement | Where |
|---|---|---|
| 1 | Dashboard: revenue, active/cancelled bookings, hotel occupancy, top trips, charts | `server/routes/dashboard.js`, `public/js/pages/dashboard.js` |
| 2 | Hotels and rooms CRUD, room types, images, specs, live price and free rooms | `routes/hotels.js`, `pages/hotels.js` |
| 3 | Trips: packages, dates, seats, prices | `routes/trips.js`, `pages/trips.js` |
| 4 | Bookings and customers: confirm / hold / cancel, customer history | `routes/bookings.js`, `routes/customers.js` |
| 5 | Payments (manual records) and financial reports | `routes/finance.js`, `pages/finance.js` |
| 6 | Database and ERD | `server/schema.sql`, `docs/erd.png`, below |
| 7 | Security and roles | `server/auth.js`, `routes/users.js` |
| 8 | Arabic + English, responsive | `public/js/core.js` (i18n), `public/css/style.css` |
| + | Search and filters, Excel export, printable PDF invoices | `routes/documents.js` |
| + | Coupons, seasonal pricing | `routes/extras.js`, `lib.js` (`priceDetail`) |
| + | Availability calendar, double-booking prevention | `lib.js`, `/api/calendar` |
| + | Guides, drivers, vehicles with clash detection | `routes/extras.js` |
| + | Reviews and complaints, in-app alerts, dark mode | `routes/extras.js`, `pages/extras.js` |
| + | Activity log, database backup | `/api/users/audit/log`, `/api/backup`, `npm run backup` |
| + | Customer booking site (AR/EN) and email notifications | `public/site/`, `server/mailer.js` |

## Roles

| Role | Can do |
|---|---|
| General manager (`admin`) | Everything, including staff, hotels, trips, pricing, backup |
| Booking agent (`booking_agent`) | Bookings, customers, crews, reviews. Read-only hotels, trips, payments |
| Accountant (`accountant`) | Payments and financial reports. Read-only bookings, customers, hotels, trips |

Permissions are enforced on the server for every API call, not only hidden in the UI.

## Security notes

- Passwords hashed with bcrypt; session in an `httpOnly`, `SameSite=Strict` cookie (set `COOKIE_SECURE=true` behind HTTPS); login rate limited; helmet security headers with a strict CSP; all SQL is parameterised; all output is escaped; uploads limited to 3 MB images and stored with random names.
- Put the app behind HTTPS (nginx, Caddy, or your host) before real use. Back up `data/app.db` (or use the Backup screen / `npm run backup`).

## Payments

Payments are manual records (cash, card, transfer, online) with status paid / pending / refunded. The `payments` table is ready for a gateway: add a webhook route that inserts a `paid` row with the gateway reference in `note`. No gateway is connected.

"Estimated cost / profit" in reports uses `COST_RATIO` (default 70% of sales) because bookings carry no cost data. Treat it as an estimate.

## Customer site and emails

The customer site at `/site/` lists active hotels and trips, shows live availability and price (with coupons), and creates `pending` bookings (source `website`) that appear in the admin and in the alerts bell. Emails (received / confirmed / cancelled) are sent only when `SMTP_HOST` is set; otherwise they are logged to the console.

## Database (ERD)

![ERD](docs/erd.png)

Availability rule: rooms are checked night by night (pending + confirmed bookings count); trip seats are checked per departure date. Prices: hotel nights and trip dates can be adjusted by seasonal rules (percent, stacked), then a coupon is applied to the subtotal.

## Deploying

Any Node 22+ host works (VPS, Render, Railway, Fly.io). Persist the `data/` folder (SQLite file and uploads). Set `COOKIE_SECURE=true` and your SMTP variables.
