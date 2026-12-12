# Oasis Resort Skardu

Full-stack hospitality platform, direct room booking engine, in-room dining QR & Kitchen Display System (KDS), and staff operations portal for **Oasis Resort Skardu** (Katpana Cold Desert, Skardu).

## Project Structure

```text
.
├── server.ts                  # Unified Express + Vite/dist HTTP entrypoint (compiled to dist/server.mjs)
├── src/                       # React 19 + TypeScript + Tailwind CSS frontend SPA
│   ├── components/
│   │   ├── admin/             # Staff UI widgets (including live SSE AdminNotificationBell)
│   │   ├── guest/             # Guest-facing booking, weather, dining, and portal widgets
│   │   └── ui/                # Reusable Radix/Tailwind UI primitives
│   ├── context/               # AdminAuthContext & ThemeContext
│   ├── data/                  # Static resort copy & SEO metadata
│   ├── lib/                   # API client, SEO injector, Sentry client
│   ├── pages/
│   │   ├── admin/             # Operations desk, CMS, Restaurant POS/KDS, System & SMTP console
│   │   └── guest/             # Public resort pages, booking flow, guest OTP portal & dining
│   └── theme/                 # MUI & Tailwind theme tokens
├── backend/
│   └── src/
│       ├── config/            # Environment, Sequelize DB, node:sqlite dialect, RBAC roles
│       ├── data/              # Seed datasets (rooms, menu, facilities, experiences)
│       ├── db/                # Schema creation, auto-migrations & database seeding
│       ├── middleware/        # Auth JWT/cookies, CSRF, rate limits, upload, error handling
│       ├── models/            # Sequelize models (Reservation, RestaurantOrder, AdminNotification, Settings, ...)
│       ├── routes/            # Public, Guest Dining, Auth, Payment Claims, and Admin API routers
│       ├── scripts/           # CLI utilities (db-setup.js, mail-test.js, erd.js)
│       ├── services/          # Booking, Restaurant/KDS, Mail/SMTP, Notifications, Backups, OTA, WhatsApp
│       └── utils/             # Date, SQL, currency, IBAN, and validation helpers
├── public/                    # Static photos, favicons, PWA icons
├── tests/                     # Vitest unit/integration suites & Playwright E2E specs
├── .github/workflows/         # GitHub Actions CI/CD verification pipeline
├── HOSTINGER_DEPLOY.md        # Step-by-step GitHub -> Hostinger Node.js deployment guide
└── .env.example               # Production environment template
```

## Local Development

**Requirements:** Node.js `>= 22.13.0` (built-in `node:sqlite`)

```bash
npm install
cp .env.example .env   # Optional; defaults to local SQLite in ./oasis.sqlite
npm run dev            # Runs Express API + Vite frontend on http://localhost:3000
```

## Real-Time Admin Notifications & Email Alerts

- **Live In-App Bell & Toast Stream:** All new bookings, new client accounts, guest food orders, payment proofs, enquiries, and reviews push immediately to `/admin` via Server-Sent Events (`/api/admin/notifications/stream`) with an audio chime and unread counter.
- **SMTP Email Console:** Configure Hostinger Email (`smtp.hostinger.com:465`), Gmail App Passwords, or any SMTP relay directly inside **Admin → System & Backups** or via `.env`, and verify delivery with the built-in **Send Test Email** button or `npm run mail:test`.

## Verification & Production Build

```bash
npm run lint           # TypeScript typecheck (tsc --noEmit)
npm test               # Vitest unit & Supertest API integration suites
npm run build          # Builds dist/ frontend & dist/server.mjs backend bundle
npm start              # Boots production server on PORT (default 3000)
```

## Deployment (GitHub → Hostinger)

See [HOSTINGER_DEPLOY.md](./HOSTINGER_DEPLOY.md) for the complete Hostinger Node.js Web App + MySQL/SQLite + SMTP deployment checklist.
