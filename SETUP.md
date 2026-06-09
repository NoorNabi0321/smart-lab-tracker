# SmartLab — Setup Guide (Clone & Run on Any PC)

Step-by-step manual setup for the Smart Chemical Lab Tracking System.
Stack: **React + Vite** (client) · **Node + Express + Prisma** (server) · **PostgreSQL** (database).

> Commands are written for **Windows PowerShell** (the primary dev environment).
> macOS/Linux notes are added where they differ.

---

## 1. Prerequisites (install these first)

| Tool | Version | Download |
|------|---------|----------|
| **Node.js** | 20 LTS or newer | https://nodejs.org |
| **PostgreSQL** | 16 or newer (18 tested) | https://www.postgresql.org/download |
| **Git** | any recent | https://git-scm.com |
| **Mosquitto** (MQTT) | *optional* | https://mosquitto.org/download |

> **Mosquitto is optional.** Without it, live IoT/real-time events stay idle but
> the whole app still works (login, dashboards, inventory, scan via manual entry, etc.).

Verify the core tools:
```powershell
node --version    # v20+.x
npm --version
psql --version    # PostgreSQL 16+ (if 'psql' isn't found, add C:\Program Files\PostgreSQL\18\bin to PATH)
git --version
```

---

## 2. Clone the project

```powershell
git clone https://github.com/NoorNabi0321/smart-lab-tracker.git
cd smart-lab-tracker
```

---

## 3. Install dependencies

The repo is a monorepo with two apps. Install **both**:

```powershell
# Backend
cd server
npm install

# Frontend
cd ../client
npm install

cd ..
```

---

## 4. Set up the database

The app uses one PostgreSQL database named **`smart_lab`**.

### 4a. If the database does NOT exist yet → create it

**Option 1 — pgAdmin:** open pgAdmin → right-click **Databases** → **Create → Database…** → Name = `smart_lab` → Save.

**Option 2 — command line:**
```powershell
$env:PGPASSWORD='YOUR_POSTGRES_PASSWORD'
psql -U postgres -h localhost -c "CREATE DATABASE smart_lab;"
```

> Don't create any tables — Prisma builds them in step 6.

### 4b. If a `smart_lab` database ALREADY exists (from an old project) → delete & recreate

You have three ways. **Option 1 is the easiest and also re-seeds the demo data.**

**Option 1 — Let Prisma wipe & rebuild it (recommended).**
After you finish step 5 (`.env`), just run this instead of step 6:
```powershell
cd server
npx prisma migrate reset
```
This drops all tables, re-applies the schema, and re-seeds demo accounts in one command. (It keeps the database; it only clears its contents.)

**Option 2 — Drop & recreate the whole database via command line:**
```powershell
$env:PGPASSWORD='YOUR_POSTGRES_PASSWORD'
psql -U postgres -h localhost -c "DROP DATABASE IF EXISTS smart_lab WITH (FORCE);"
psql -U postgres -h localhost -c "CREATE DATABASE smart_lab;"
```
> `WITH (FORCE)` kicks off any active connections (PostgreSQL 13+). If you get
> *"database is being accessed by other users"*, close any open pgAdmin query
> tabs first, or right-click the server → **Disconnect**, then retry.

**Option 3 — pgAdmin:** right-click the `smart_lab` database → **Delete/Drop**
(disconnect first if it complains), then create a fresh one named `smart_lab`.

---

## 5. Create the server environment file

The **client needs no `.env`** (its API URL is built in). Only the **server** does.

Create a file at **`server/.env`** with this content:

```env
PORT=5000
NODE_ENV=development

# Format: postgresql://USER:PASSWORD@HOST:PORT/DATABASE
DATABASE_URL="postgresql://postgres:YOUR_POSTGRES_PASSWORD@localhost:5432/smart_lab"

# Must be at least 32 characters
JWT_SECRET=replace_with_a_long_random_string_at_least_32_chars
JWT_EXPIRES_IN=7d

# MQTT (optional — leave as-is if you don't run Mosquitto)
MQTT_BROKER=mqtt://localhost:1883
MQTT_USER=
MQTT_PASSWORD=

CLIENT_URL=http://localhost:5173

ALERT_OVERDUE_MINUTES=30
ALERT_LOW_STOCK_PCT=20
ALERT_LEAKAGE_GRAMS=50
```

Then edit two values:
1. **`DATABASE_URL`** → replace `YOUR_POSTGRES_PASSWORD` with your real Postgres password.
   (If your username/host/port differ, update those too.)
2. **`JWT_SECRET`** → generate a strong random value:
   ```powershell
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
   Copy the printed string and paste it as the `JWT_SECRET`.

> `.env` is git-ignored — it never gets committed or pushed. Each PC needs its own.

---

## 6. Create tables + seed demo data

```powershell
cd server
npx prisma migrate deploy   # creates all tables from the migration
npx prisma generate         # generates the typed Prisma client
npx prisma db seed          # inserts demo accounts + default settings
```

> If you used **step 4b Option 1** (`prisma migrate reset`), that already did all
> three — you can skip this step.

---

## 7. Run the app (two terminals)

**Terminal 1 — backend:**
```powershell
cd server
npm run dev
```
Wait for: `🚀  Server running on http://localhost:5000`
(An `⚠️ MQTT not available` line is normal if you didn't install Mosquitto.)

**Terminal 2 — frontend:**
```powershell
cd client
npm run dev
```
Wait for: `➜  Local: http://localhost:5173/`

Open **http://localhost:5173** in your browser.

---

## 8. Demo login accounts

| Portal | Login | Password |
|--------|-------|----------|
| **Admin** | `admin@smartlab.com` | `admin123` |
| **Lab Incharge** | `incharge@smartlab.com` | `incharge123` |
| **Student** | Roll No `21-CS-45` | `student123` |

---

## Quick reference

| Thing | Value |
|-------|-------|
| Database name | `smart_lab` |
| Backend URL | http://localhost:5000 |
| Frontend URL | http://localhost:5173 |
| API base | http://localhost:5000/api |
| Health check | http://localhost:5000/api/health |

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| **`password authentication failed for user "postgres"`** | Wrong password in `DATABASE_URL`. Fix it in `server/.env`. |
| **Server exits: "Missing or invalid environment variables"** | `JWT_SECRET` is under 32 chars, or `DATABASE_URL` is missing. Re-check `server/.env`. |
| **`Can't reach database server at localhost:5432`** | PostgreSQL service isn't running. Start it (Windows: `net start postgresql-x64-18` in an admin terminal). |
| **`Port 5000 already in use`** | Another process holds it. Find & stop it: `netstat -ano | findstr :5000` then `taskkill /PID <pid> /F`. |
| **Login page loads but login fails** | The backend isn't running, or the DB wasn't seeded. Check Terminal 1, then re-run step 6. |
| **`prisma generate` / client errors** | Run `npx prisma generate` again inside `server/`. |
| **Want to start the data over** | `cd server && npx prisma migrate reset` (wipes + re-seeds). |

---

*SmartLab — Smart Chemical Laboratory Management System*
