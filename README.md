# وادي النيل (Wadi El Nil)

<img src="public/brand/icon-512.png" width="88" align="left" hspace="14" alt="Wadi El Nil logo">

Full-stack admin system for hotels and tour operators (Arabic / English, responsive, light and dark mode), plus a small customer booking site that uses the same database.

The mark is a serif monogram N drawn inside a hairline frame, in ink on light surfaces and ivory on dark ones; the wordmark sets Wadi El Nil in Cinzel (Arabic وادي النيل in Amiri) with wide tracking over a small "HOTELS & TOURS" line. The app icon is the same monogram in ivory on deep pine (`#123027`). Fonts ship in `public/fonts/` (Cinzel Medium for the Latin wordmark, Amiri for the Arabic one, Poppins Medium for the small line). Brand files live in `public/brand/` (SVG mark, favicons, app icons, light, dark and stacked lockups, web manifest). The company name on invoices and emails comes from `COMPANY_NAME` (default `وادي النيل`).

<br clear="left">

**Stack:** Node.js 22 + Express, SQLite (built-in `node:sqlite`, no native build), vanilla JS front end, Chart.js. No build step.

## Run it

```bash
npm install              # add --omit=dev on a small device or a server
npm run seed             # demo data + 3 demo users (password Demo@12345)
#   or start empty instead of seeding:  npm run create-admin -- "Name" you@mail.com 'StrongPass123'
npm start                # http://localhost:3000   (customer site: http://localhost:3000/site/)
npm test                 # API tests (roles, overbooking, pricing, payments, crew clashes)
```

Demo users (delete or change them before real use): `admin@example.com`, `agent@example.com`, `accountant@example.com`, password `Demo@12345`.

### On a computer (VS Code, Windows or macOS)

1. Install **Node 24 LTS** (or 22.13 or newer) from nodejs.org. The app uses the SQLite that ships inside Node, so there is no database server to install and nothing to compile.
2. Get the project onto the machine: `git clone https://github.com/240991bbhi47-wq/hotel-trips-admin.git`, or open the folder you already have. In VS Code: **File -> Open Folder**.
3. **Terminal -> New Terminal** (it opens in the project folder) and run:

```bash
npm install        # first time only
npm run seed       # demo data, once. Skip it and use npm run create-admin instead for an empty database
npm start
```

4. Open <http://localhost:3000> for the admin, <http://localhost:3000/site/> for the customer site. Sign in with `admin@example.com` / `Demo@12345`.
5. `npm run dev` instead of `npm start` restarts the server on every save while you work.

Windows notes:

- Nothing needs a C++ compiler, Visual Studio Build Tools or Python: every dependency is pure JavaScript.
- PowerShell and the Command Prompt both work with the commands above.
- The first start may raise a Windows Firewall prompt. Allow it on private networks if you want to open the site from another device on the same Wi-Fi; it is not needed for localhost.
- If port 3000 is already taken, put `PORT=3100` in `.env` (or run `set PORT=3100` in the Command Prompt, `$env:PORT=3100` in PowerShell) and open that port instead.
- Keep the terminal open while the app runs; closing it or pressing `Ctrl+C` stops the server.
- If PowerShell refuses to run `npm` ("running scripts is disabled on this system"), either run the commands in the Command Prompt, or allow local scripts once with `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.
- Keep the project folder outside OneDrive, Dropbox and other sync folders. They lock the SQLite files while they sync, which shows up as random "database is locked" errors.

`npm run seed` only fills an empty database. On a database that already has users it stops and asks for `--force`, so re-running it never duplicates data.

### On a phone from GitHub (Codespaces)

The repo carries a dev container (`.devcontainer/devcontainer.json`), so GitHub can run the whole app for you in the browser - no install on the phone.

1. Open the repo on github.com, tap **Code -> Codespaces -> Create codespace on main**.
2. Wait for the container; it installs the packages and seeds the demo data by itself.
3. The server starts on port 3000 and the preview opens by itself; if not, open the **Ports** tab and tap the forwarded address.

That address works in the phone browser and can be shown to other people. It is private to your GitHub account until you change the port visibility, and it stops when the codespace stops. Codespaces has a free monthly quota on a personal account; stop the codespace when you are done so it does not keep using it.

### On a phone (Termux)


```bash
pkg install nodejs-lts          # Node 22.5 or newer is required (node:sqlite)
git clone https://github.com/240991bbhi47-wq/hotel-trips-admin
cd hotel-trips-admin
npm install --omit=dev
npm run seed
npm start
```

Then open `http://localhost:3000` on the phone. From another device on the same Wi-Fi, open `http://<phone-ip>:3000` (the server listens on all interfaces). Keep the Termux session open; `Ctrl+C` stops it.

### Settings

Copy `.env.example` to `.env` and edit it. The file is read automatically at startup (real environment variables win over it).

| Variable | What it does |
|---|---|
| `PORT` | Port to listen on, default `3000` |
| `COMPANY_NAME` | Name printed on invoices and emails, default `وادي النيل` |
| `COMPANY_PHONE` | Phone printed on invoices, empty by default |
| `CURRENCY` | Currency code on invoices, default `EGP` |
| `COOKIE_SECURE` | Set to `true` only when the site is served over HTTPS |
| `JWT_SECRET` | Optional; otherwise generated once into `data/.jwt_secret` |
| `DB_FILE` | Optional; database path, default `data/app.db` |
| `COST_RATIO` | Estimated cost share used in the profit estimate, default `0.7` |
| `SMTP_*`, `MAIL_FROM` | Customer confirmation email; leave `SMTP_HOST` empty to turn sending off |

Every variable the app reads is in `.env.example`, with no secrets in it. Screen currency and default dates are in `public/js/config.js`.

### Where the data lives

- `data/app.db` - the SQLite database (plus `-wal` / `-shm` while it runs)
- `data/uploads/` - hotel and trip photos uploaded from the admin
- `backups/` - `npm run backup` writes `backups/app-YYYY-MM-DD.db` and keeps the last 14

Back up `data/app.db` and `data/uploads/` together; copying just one loses either the bookings or the photos.

### Before real use

1. Delete the three demo users (or change their passwords) and create a real admin with `npm run create-admin`.
2. Set `COMPANY_NAME`, `CURRENCY` and the invoice details you need.
3. Put it behind HTTPS (Nginx or Caddy as a reverse proxy) and set `COOKIE_SECURE=true`.
4. Replace the demo hotels, rooms, trips and prices with real ones.

The app itself needs no external service: no CDN, no API key, no cloud database. Two cosmetic things are fetched from the internet when present - the Tajawal web font from Google Fonts and the site hero photo from Unsplash - and the page still works without them.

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
| + | Customer booking site (AR/EN), availability search, guest reviews | `public/site/`, `routes/public.js` |
| + | Front desk: check-in / check-out, housekeeping board, extra charges, meal plans | `routes/bookings.js`, `routes/hotels.js` |
| + | Hotel KPIs: ADR, RevPAR, occupancy rate, arrivals and departures today | `routes/dashboard.js` |
| + | Guest profile: nationality, ID/passport, VIP flag | `routes/customers.js` |
| + | Staff tasks per user, team workload board, per-user permission editor | `routes/tasks.js`, `routes/users.js` |

## Roles and per-user permissions

| Role | Can do |
|---|---|
| General manager (`admin`) | Everything, including staff, hotels, trips, pricing, backup |
| Operations manager (`manager`) | Everything day to day, including assigning tasks. No staff admin or backup |
| Booking agent (`booking_agent`) | Bookings, customers, crews, reviews. Read-only hotels, trips, payments |
| Reception (`reception`) | Check-in/out, bookings, customers, taking payments, housekeeping status |
| Housekeeping (`housekeeping`) | Room status (clean / dirty / maintenance) and their own tasks only |
| Accountant (`accountant`) | Payments and financial reports. Read-only bookings, customers, hotels, trips |
| Tour guide (`tour_guide`) | Read-only trips, departures and crews, plus their own tasks |

Every role is only a starting point: open **Staff & Roles -> Permissions** on any person and tick
exactly what they may do (view / edit / assign, per screen). The personal set replaces the role
defaults for that one user, and **Role defaults** puts them back. Permissions are enforced on the
server for every API call, not only hidden in the UI - an unticked screen returns 403.

## Staff tasks

Work can be assigned to a specific person instead of floating around in chat.

- **My tasks** (every employee): what is assigned to them, grouped by open / in progress / done,
  with priority, due date and the related booking, room or trip. They move it along with
  Start -> Done, and see overdue items in red.
- **All tasks** (manager / general manager): the whole team's tasks, filterable by person and
  status, with a **New task** form: title, details, type (front desk, housekeeping, finance,
  trips, sales, general), priority (low to urgent), due date and an optional link to a booking,
  room or trip.
- **Team** (manager / general manager): one card per employee with their open / late / done counts,
  a completion bar, their next tasks and a shortcut to assign more.
- Tasks also appear on the dashboard ("My tasks"), in the notification drawer when they are due
  today or overdue, and in the staff list as an open-task count.
- Only someone allowed to assign can hand work to another person; everyone else can create tasks
  for themselves and update the ones assigned to them.

## Security notes

- Passwords hashed with bcrypt; session in an `httpOnly`, `SameSite=Strict` cookie (set `COOKIE_SECURE=true` behind HTTPS); login rate limited; helmet security headers with a strict CSP; all SQL is parameterised; all output is escaped; uploads limited to 3 MB images and stored with random names.
- Put the app behind HTTPS (nginx, Caddy, or your host) before real use. Back up `data/app.db` (or use the Backup screen / `npm run backup`).

## Payments

Payments are manual records (cash, card, transfer, online) with status paid / pending / refunded. The `payments` table is ready for a gateway: add a webhook route that inserts a `paid` row with the gateway reference in `note`. No gateway is connected.

"Estimated cost / profit" in reports uses `COST_RATIO` (default 70% of sales) because bookings carry no cost data. Treat it as an estimate.

## Customer site and emails

The customer site at `/site/` has a hero with a date/guests search, hotel and trip cards, guest reviews and a booking modal that pre-fills the searched dates. Search results (`/api/public/search`) only return room types that are free for the whole stay, priced for those exact nights (seasonal rules included). Bookings are created as `pending` with source `website`, so they appear in the admin and in the alerts bell. Emails (received / confirmed / cancelled) are sent only when `SMTP_HOST` is set; otherwise they are logged to the console.

## Booking assistant (rule-based chat)

The customer site has a chat bubble ("مساعد الحجز" / "Booking assistant") that answers in Arabic and English with no external AI service and no API key: hotels and rates by city, room and tour prices, tonight's availability, how to book, invoices, cancelling a pending request, meal plans, reviews and contact details. Rules and replies live in `server/routes/public.js` (`POST /api/public/chat`); quick-reply chips come back with each answer. It reads the live database, so prices and availability match the admin. Extend it by adding keywords to the `has(...)` checks and a reply in `CHAT_T`.

## Customer accounts (site)

Customers can create an account on the customer site (`حسابي` / "My account" in the header): register with name, phone, email and a password (stored hashed with bcrypt), sign in, sign out, and see their own bookings with statuses, totals and paid amounts. They can cancel a booking while it is still `pending` and open/print its invoice. Bookings made while signed in attach to the account automatically. Customer accounts are separate from staff users: `customers.password_hash` plus a 30-day `ctoken` cookie; staff permissions are unchanged.

Notes: an existing guest profile with the same email can be claimed on first registration only if the phone matches (or it has no bookings). Email ownership is not verified because SMTP is optional; set `SMTP_HOST` if you want to add verification later. Passwords: minimum 8 characters.

## Front desk (check-in, housekeeping, charges)

- **Check-in / check-out**: a confirmed hotel booking can be checked in (records `checked_in_at`) and later checked out (`checked_out_at`, status becomes `completed`). Check-out flags the room type as `dirty` for housekeeping.
- **Housekeeping**: each room type has a status (clean / dirty / maintenance) changed from Hotels -> Rooms, by the manager or the front desk.
- **Extra charges**: restaurant, laundry, transfers and similar are posted on a booking (`charges` table) and add to the amount due shown on the booking.
- **Meal plans**: room only (RO), bed & breakfast (BB), half board (HB), full board (FB) - stored on the booking as a label.
- **KPIs**: the dashboard shows arrivals and departures for today plus ADR (average daily rate), RevPAR (revenue per available room) and occupancy over the last 30 days.

## Database (ERD)

![ERD](docs/erd.png)

Availability rule: rooms are checked night by night (pending + confirmed bookings count); trip seats are checked per departure date. Prices: hotel nights and trip dates can be adjusted by seasonal rules (percent, stacked), then a coupon is applied to the subtotal.

## Deploying

Any Node 22+ host works (VPS, Render, Railway, Fly.io). Persist the `data/` folder (SQLite file and uploads). Set `COOKIE_SECURE=true` and your SMTP variables.
