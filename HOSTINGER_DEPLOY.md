# Deploying Oasis Resort Skardu from GitHub to Hostinger

Oasis Resort Skardu runs as a single full-stack Node.js process (`dist/server.mjs`) that serves the Express REST API (`/api/*`, `/uploads/*`), real-time Server-Sent Events (`/api/admin/notifications/stream`, `/api/admin/restaurant/stream`), and the compiled React + Vite SPA (`dist/`).

---

## 1. Connect GitHub Repository in Hostinger hPanel

1. Push your latest code to your GitHub repository (`main` branch).
2. Open **Hostinger hPanel → Websites → Add Website → Node.js Web App → Import Git Repository**.
3. Select your GitHub repository and branch (`main`), and configure these exact build settings:

| Hostinger Setting | Value |
| --- | --- |
| **Node.js Version** | **22 LTS** (`>=22.13.0`) or **24 LTS** *(Required for built-in `node:sqlite`)* |
| **Root Directory** | `/` |
| **Build Command** | `npm install && npm run build` |
| **Start Command** | `npm start` *(runs `NODE_ENV=production node dist/server.mjs`)* |
| **Entry File** *(if shown)* | `dist/server.mjs` |
| **Output Directory** *(if shown)* | `dist` |
| **Port** | Auto-injected via `process.env.PORT` (server binds `0.0.0.0:$PORT`) |

> **Auto-Redeploy from GitHub:** Once connected, every `git push` to `main` triggers Hostinger to rebuild (`npm run build`) and restart (`npm start`) automatically.

---

## 2. Hostinger Environment Variables

In **hPanel → Node.js Web App → Environment Variables**, configure your domain and storage:

### Core & Security
- `NODE_ENV=production`
- `APP_URL=https://yourdomain.com`
- `SITE_URL=https://yourdomain.com`
- `ADMIN_URL=https://yourdomain.com/admin`
- `CORS_ORIGINS=https://yourdomain.com`
- `COOKIE_SAME_SITE=lax`
- `JWT_SECRET=<random-64-hex-chars>` *(Generate with `openssl rand -hex 32`. If left unset on first boot, the server generates and persists a secret automatically so first deploy won't fail.)*
- `ADMIN_EMAIL=owner@yourdomain.com` *(Creates & locks your primary Super Admin account on startup; public admin registration is disabled in production.)*
- `ADMIN_PASSWORD=<strong-password-min-8-chars>`

### Persistent Database & Uploads (Choose Option A or Option B)

#### Option A — Hostinger Managed MySQL + Persistent `DATA_DIR` (Recommended)
1. Create a MySQL database in **hPanel → Databases → Management**.
2. Add these variables:
   - `DB_DIALECT=mysql`
   - `DB_HOST=127.0.0.1` *(or the MySQL host shown in hPanel)*
   - `DB_PORT=3306`
   - `DB_NAME=<your_db_name>`
   - `DB_USER=<your_db_user>`
   - `DB_PASSWORD=<your_db_password>`
   - `DATA_DIR=/home/<your-hostinger-user>/oasis-data`
   - `ALLOW_LOCAL_UPLOADS=true`

#### Option B — Built-in SQLite Stored Outside the Deploy Directory
Point `DATA_DIR` **outside** the Git deploy folder so GitHub pushes never wipe your database, uploads, or backups:
- `DB_DIALECT=sqlite`
- `DATA_DIR=/home/<your-hostinger-user>/oasis-data`
- `ALLOW_LOCAL_UPLOADS=true`

---

## 3. Enabling Email & Admin Notifications (SMTP)

You can configure SMTP **either** from the live Admin Panel UI **or** via Hostinger environment variables:

### Option 1 — Configure Directly in Admin Panel (No Redeploy Needed)
1. Sign in at `https://yourdomain.com/admin`.
2. Go to **System & Backups → Email & Admin Notifications (SMTP)**.
3. Enter your mail server details:
   - **Hostinger Email:** Host `smtp.hostinger.com`, Port `465`, SSL/TLS `ON`, Username `bookings@yourdomain.com`, Password `<your email password>`
   - **Gmail:** Host `smtp.gmail.com`, Port `465`, SSL/TLS `ON`, Username `you@gmail.com`, Password `<16-char Google App Password>`
4. Click **Save Email Settings**, then click **Send Test Email** to confirm instant inbox delivery.

### Option 2 — Configure via Hostinger Environment Variables
- `SMTP_HOST=smtp.hostinger.com`
- `SMTP_PORT=465`
- `SMTP_SECURE=true`
- `SMTP_USER=bookings@yourdomain.com`
- `SMTP_PASS=<your_smtp_password>`
- `MAIL_FROM=Oasis Resort Skardu <bookings@yourdomain.com>`
- `ADMIN_NOTIFY_EMAIL=owner@yourdomain.com,desk@yourdomain.com`

---

## 4. Post-Deploy Verification Checklist

1. Visit `https://yourdomain.com/api/health` → confirm HTTP `200` with `"ok": true` and `"db": "connected"`.
2. Visit `https://yourdomain.com/admin` → sign in with your configured `ADMIN_EMAIL` and `ADMIN_PASSWORD` (additional staff accounts can only be added inside **Admin → Staff & Roles**).
3. Test **System & Backups → Send Test Email** and place a test room booking / food order to confirm live bell alerts + email notifications arrive immediately.
