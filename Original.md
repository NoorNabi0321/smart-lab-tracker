# Smart IoT Lab Chemical Tracking System
## Technical Implementation Plan
### Stack: React + TypeScript + Tailwind CSS · Node + Express + TypeScript · PostgreSQL

---

## Table of Contents

1. [System Overview](#system-overview)
2. [Tech Stack Reference](#tech-stack-reference)
3. [Phase 0 — Development Environment Setup](#phase-0--development-environment-setup)
4. [Phase 1 — Project Scaffold & Configuration](#phase-1--project-scaffold--configuration)
5. [Phase 2 — Database Schema & Migrations](#phase-2--database-schema--migrations)
6. [Phase 3 — Backend Core: Models, Auth & Middleware](#phase-3--backend-core-models-auth--middleware)
7. [Phase 4 — Backend API Routes](#phase-4--backend-api-routes)
8. [Phase 5 — MQTT & Real-time Layer](#phase-5--mqtt--real-time-layer)
9. [Phase 6 — Frontend Foundation](#phase-6--frontend-foundation)
10. [Phase 7 — Authentication Pages](#phase-7--authentication-pages)
11. [Phase 8 — Dashboard Page](#phase-8--dashboard-page)
12. [Phase 9 — Inventory Page](#phase-9--inventory-page)
13. [Phase 10 — Logs Page](#phase-10--logs-page)
14. [Phase 11 — Alerts Page](#phase-11--alerts-page)
15. [Phase 12 — Users Management Page](#phase-12--users-management-page)
16. [Phase 13 — Bottle Detail Page](#phase-13--bottle-detail-page)
17. [Phase 14 — Settings Page](#phase-14--settings-page)
18. [Phase 15 — AI / Analytics Microservice](#phase-15--ai--analytics-microservice)
19. [Phase 16 — Testing](#phase-16--testing)
20. [Phase 17 — Docker & Deployment](#phase-17--docker--deployment)
21. [Complete File Tree Reference](#complete-file-tree-reference)

---

## System Overview

A full-stack IoT web application that tracks lab chemical usage in real time.
ESP32 microcontrollers with RFID readers and load-cell weight sensors send
events to a backend via MQTT. The backend stores all data in PostgreSQL and
pushes live updates to a React dashboard via Socket.io.

**Data flow:**
```
ESP32 (RFID + Scale)
      │  MQTT publish  lab/events
      ▼
Mosquitto Broker
      │  subscribe
      ▼
Node.js / Express (TypeScript)
      │  INSERT / UPDATE
      ▼
PostgreSQL
      │  Socket.io emit
      ▼
React Dashboard (TypeScript + Tailwind)
```

---

## Tech Stack Reference

| Layer         | Technology                          | Version  |
|---------------|-------------------------------------|----------|
| Frontend      | React                               | 18.x     |
| Language      | TypeScript                          | 5.x      |
| Styling       | Tailwind CSS                        | 3.x      |
| Routing       | React Router                        | 6.x      |
| HTTP client   | Axios                               | 1.x      |
| Charts        | Recharts                            | 2.x      |
| Real-time     | socket.io-client                    | 4.x      |
| Backend       | Node.js + Express                   | 20 LTS   |
| ORM           | Prisma                              | 5.x      |
| Database      | PostgreSQL                          | 16.x     |
| MQTT          | Mosquitto + mqtt npm package        | 5.x      |
| Auth          | JSON Web Tokens (jsonwebtoken)      | 9.x      |
| Validation    | Zod                                 | 3.x      |
| Build tool    | Vite (frontend) + tsc (backend)     | —        |
| Dev server    | tsx (backend hot reload)            | —        |

---

## Phase 0 — Development Environment Setup

**Goal:** Install every tool needed before touching any project code.

### 0.1 Install Core Tools

#### Node.js (v20 LTS)
Download from **https://nodejs.org** — choose "LTS" version.

Verify:
```bash
node --version   # should print v20.x.x
npm --version    # should print 10.x.x
```

#### PostgreSQL 16
- **Windows:** Download installer from https://www.postgresql.org/download/windows/
  - During install: set a password for the `postgres` user, keep port `5432`
- **macOS:** `brew install postgresql@16 && brew services start postgresql@16`
- **Linux (Ubuntu):** `sudo apt install postgresql postgresql-contrib`

Verify:
```bash
psql --version   # should print psql (PostgreSQL) 16.x
```

#### Git
- Download from https://git-scm.com/downloads if not already installed.

Verify:
```bash
git --version
```

#### VS Code (Recommended Editor)
- Download from https://code.visualstudio.com

**Recommended Extensions (install from Extensions panel):**
- ESLint
- Prettier - Code formatter
- Prisma
- Tailwind CSS IntelliSense
- TypeScript Vue Plugin (Volar) — skip if not using Vue
- REST Client (for testing API without Postman)

### 0.2 Install Mosquitto MQTT Broker

- **Windows:** https://mosquitto.org/download/ → Windows installer
- **macOS:** `brew install mosquitto && brew services start mosquitto`
- **Linux:** `sudo apt install mosquitto mosquitto-clients`

Verify:
```bash
mosquitto --version
```

### 0.3 Create PostgreSQL Database

Open a terminal and run:
```bash
psql -U postgres
```
Then inside psql:
```sql
CREATE DATABASE smart_lab;
CREATE USER lab_user WITH ENCRYPTED PASSWORD 'your_password_here';
GRANT ALL PRIVILEGES ON DATABASE smart_lab TO lab_user;
\q
```

### 0.4 Install Global npm Tools
```bash
npm install -g typescript tsx prisma
```

---

## Phase 1 — Project Scaffold & Configuration

**Goal:** Create the monorepo folder structure, initialise both projects, and
wire up TypeScript + Tailwind. After this phase both dev servers start without errors.

### 1.1 Create Root Folder
```bash
mkdir smart-lab-tracker
cd smart-lab-tracker
git init
```

### 1.2 Scaffold the Backend

```bash
mkdir server
cd server
npm init -y
```

Install dependencies:
```bash
npm install express cors helmet morgan dotenv bcrypt jsonwebtoken \
            @prisma/client mqtt socket.io zod express-rate-limit

npm install -D typescript tsx @types/node @types/express @types/cors \
              @types/morgan @types/bcrypt @types/jsonwebtoken \
              @typescript-eslint/parser @typescript-eslint/eslint-plugin \
              eslint prettier
```

#### Files to Create:
```
server/
├── tsconfig.json
├── .env
├── .env.example
├── .eslintrc.json
├── .prettierrc
└── src/
    └── index.ts          ← entry point (empty for now)
```

**`server/tsconfig.json`**
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "CommonJS",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

**`server/package.json` scripts section** (add these):
```json
"scripts": {
  "dev":   "tsx watch src/index.ts",
  "build": "tsc",
  "start": "node dist/index.js"
}
```

### 1.3 Scaffold the Frontend

From the root `smart-lab-tracker/` folder:
```bash
npm create vite@latest client -- --template react-ts
cd client
npm install
```

Install additional dependencies:
```bash
npm install axios react-router-dom socket.io-client recharts zod
npm install -D tailwindcss postcss autoprefixer @types/node
npx tailwindcss init -p
```

#### Files to Create / Update:
```
client/
├── tailwind.config.js     ← update content paths
├── tsconfig.json          ← already created by Vite, minor tweaks
├── .env
├── .env.example
└── src/
    ├── main.tsx           ← already created by Vite
    └── index.css          ← replace with Tailwind directives
```

**`client/tailwind.config.js`**
```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#1D9E75',
          dark:    '#0F6E56',
          light:   '#D1FAE5',
        },
      },
    },
  },
  plugins: [],
};
```

**`client/src/index.css`** (replace entire file)
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

### 1.4 Create Root `.gitignore`

At `smart-lab-tracker/.gitignore`:
```
# Node
node_modules/
dist/
build/

# Env
.env
.env.local
.env.*.local

# OS
.DS_Store
Thumbs.db

# Vite
.vite/

# Prisma
*.db

# Logs
*.log
```

### ✅ Phase 1 Done When:
- `cd server && npm run dev` starts without errors
- `cd client && npm run dev` opens a Vite page at `http://localhost:5173`

---

## Phase 2 — Database Schema & Migrations

**Goal:** Define all database tables using Prisma. After this phase, all tables
exist in PostgreSQL and Prisma Client is ready to use in backend code.

### 2.1 Initialise Prisma

Inside `server/`:
```bash
npx prisma init
```
This creates:
```
server/
├── prisma/
│   └── schema.prisma    ← define all your models here
└── .env                 ← DATABASE_URL added automatically
```

### 2.2 Set the Database URL

In `server/.env`:
```
DATABASE_URL="postgresql://lab_user:your_password_here@localhost:5432/smart_lab"
```

### 2.3 Write the Schema

#### File to Update: `server/prisma/schema.prisma`

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  ADMIN
  LAB_STAFF
  VIEWER
}

enum AlertType {
  UNAUTHORIZED_ACCESS
  LOW_STOCK
  NOT_RETURNED
  LEAKAGE
  ANOMALY
}

enum AlertSeverity {
  INFO
  WARNING
  DANGER
}

model User {
  id                  String        @id @default(cuid())
  name                String
  email               String        @unique
  password            String
  rfidTag             String?       @unique
  role                Role          @default(LAB_STAFF)
  isActive            Boolean       @default(true)
  department          String?
  phone               String?
  lastLogin           DateTime?
  lastRfidScan        DateTime?
  failedLoginAttempts Int           @default(0)
  lockedUntil         DateTime?
  createdAt           DateTime      @default(now())
  updatedAt           DateTime      @updatedAt

  transactions        Transaction[]

  @@index([rfidTag])
  @@index([role, isActive])
}

model Bottle {
  id             String        @id @default(cuid())
  rfidTag        String        @unique
  chemicalName   String
  description    String?
  unit           String        @default("ml")
  initialQty     Float
  currentQty     Float
  lowStockPct    Int           @default(20)
  location       String?
  supplier       String?
  isActive       Boolean       @default(true)
  createdAt      DateTime      @default(now())
  updatedAt      DateTime      @updatedAt

  transactions   Transaction[]

  @@index([rfidTag])
  @@index([isActive])
}

model Transaction {
  id             String    @id @default(cuid())
  userId         String
  bottleId       String
  initialWeight  Float
  finalWeight    Float?
  quantityUsed   Float?
  timeTaken      DateTime  @default(now())
  timeReturned   DateTime?
  notes          String?
  isOverdue      Boolean   @default(false)
  createdAt      DateTime  @default(now())
  updatedAt      DateTime  @updatedAt

  user           User      @relation(fields: [userId], references: [id])
  bottle         Bottle    @relation(fields: [bottleId], references: [id])

  @@index([userId])
  @@index([bottleId])
  @@index([timeTaken])
}

model Alert {
  id          String        @id @default(cuid())
  type        AlertType
  severity    AlertSeverity @default(WARNING)
  message     String
  userId      String?
  bottleId    String?
  isResolved  Boolean       @default(false)
  resolvedAt  DateTime?
  resolvedBy  String?
  createdAt   DateTime      @default(now())

  @@index([isResolved])
  @@index([createdAt])
}

model Setting {
  id        String   @id @default(cuid())
  key       String   @unique
  value     String
  updatedAt DateTime @updatedAt
}
```

### 2.4 Run the Migration

```bash
cd server
npx prisma migrate dev --name init
npx prisma generate
```

This creates the actual tables in PostgreSQL.

### 2.5 Seed Initial Data (Optional but Recommended)

#### File to Create: `server/prisma/seed.ts`

```typescript
import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // Create default admin user
  const hash = await bcrypt.hash('admin123', 12);
  await prisma.user.upsert({
    where:  { email: 'admin@smartlab.com' },
    update: {},
    create: {
      name:     'Lab Admin',
      email:    'admin@smartlab.com',
      password: hash,
      role:     Role.ADMIN,
    },
  });

  // Create default settings
  const defaults = [
    { key: 'ALERT_OVERDUE_MINUTES', value: '30' },
    { key: 'ALERT_LOW_STOCK_PCT',   value: '20' },
    { key: 'ALERT_LEAKAGE_GRAMS',   value: '50' },
  ];

  for (const s of defaults) {
    await prisma.setting.upsert({
      where:  { key: s.key },
      update: {},
      create: s,
    });
  }

  console.log('Seed complete.');
}

main().catch(console.error).finally(() => prisma.$disconnect());
```

Add to `server/package.json`:
```json
"prisma": {
  "seed": "tsx prisma/seed.ts"
}
```

Run:
```bash
npx prisma db seed
```

### ✅ Phase 2 Done When:
- `npx prisma studio` opens and shows all 5 tables with seed data
- Running `npx prisma migrate status` shows "Database schema is up to date"

---

## Phase 3 — Backend Core: Models, Auth & Middleware

**Goal:** Build the Express app skeleton with all shared middleware, the auth
system, and typed helpers. No routes yet — just the foundation every route will use.

### Files to Create:

```
server/src/
├── index.ts                     ← Express + Socket.io boot
├── config/
│   ├── db.ts                    ← Prisma client singleton
│   ├── mqtt.ts                  ← MQTT broker connection
│   └── env.ts                   ← Zod-validated env vars
├── middleware/
│   ├── auth.ts                  ← JWT verify middleware
│   ├── validate.ts              ← Zod request body validator
│   ├── errorHandler.ts          ← Global error handler
│   └── rateLimiter.ts           ← express-rate-limit config
├── services/
│   ├── socketService.ts         ← Socket.io emit helpers
│   ├── mqttService.ts           ← MQTT message handler
│   └── alertService.ts          ← Smart alert rules
├── types/
│   ├── express.d.ts             ← Extend Express Request type
│   └── index.ts                 ← Shared TypeScript types
└── utils/
    ├── jwt.ts                   ← Sign / verify JWT helpers
    ├── password.ts              ← bcrypt hash / compare helpers
    └── response.ts              ← Standard API response shape
```

### Key Implementation Notes:

**`server/src/config/env.ts`** — Validate all env vars at startup with Zod.
If any required variable is missing, the process exits with a clear error
message instead of crashing later with a cryptic undefined reference.
```typescript
import { z } from 'zod';

const envSchema = z.object({
  PORT:         z.string().default('5000'),
  NODE_ENV:     z.enum(['development', 'staging', 'production']).default('development'),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET:   z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('7d'),
  MQTT_BROKER:  z.string().default('mqtt://localhost:1883'),
  MQTT_USER:    z.string().default(''),
  MQTT_PASSWORD:z.string().default(''),
  CLIENT_URL:   z.string().default('http://localhost:5173'),
  ANALYTICS_URL:z.string().optional(),
  ALERT_OVERDUE_MINUTES: z.coerce.number().default(30),
  ALERT_LOW_STOCK_PCT:   z.coerce.number().default(20),
  ALERT_LEAKAGE_GRAMS:   z.coerce.number().default(50),
});

export const env = envSchema.parse(process.env);
```

**`server/src/types/express.d.ts`** — Extend `Request` so TypeScript knows
`req.user` exists after the auth middleware runs:
```typescript
import { User } from '@prisma/client';

declare global {
  namespace Express {
    interface Request {
      user?: Omit<User, 'password'>;
    }
  }
}
```

**`server/src/utils/response.ts`** — Standardise every API response shape:
```typescript
export const ok   = (res, data, meta?) => res.json({ success: true, data, meta });
export const fail = (res, status, message) =>
  res.status(status).json({ success: false, error: message });
```

### ✅ Phase 3 Done When:
- `npm run dev` boots Express, connects to PostgreSQL via Prisma, and connects to MQTT
- `GET /api/health` returns `{ status: "ok", db: "connected" }`
- TypeScript compiles with zero errors (`npx tsc --noEmit`)

---

## Phase 4 — Backend API Routes

**Goal:** Implement every REST endpoint the frontend will call. Build and test
each route group one at a time.

### Files to Create:

```
server/src/
└── routes/
    ├── index.ts            ← mount all routers here
    ├── auth.ts             ← POST /api/auth/login, POST /api/auth/me
    ├── events.ts           ← POST /api/events  (ESP32 payload receiver)
    ├── inventory.ts        ← GET/POST/PATCH/DELETE /api/inventory
    ├── logs.ts             ← GET /api/logs  (filterable transaction history)
    ├── alerts.ts           ← GET/PATCH /api/alerts
    ├── users.ts            ← CRUD /api/users  + RFID assign
    └── settings.ts         ← GET/PATCH /api/settings
```

### Route Summary Table:

| Method | Endpoint                      | Auth | Description                          |
|--------|-------------------------------|------|--------------------------------------|
| POST   | `/api/auth/login`             | ✗    | Email + password → JWT               |
| GET    | `/api/auth/me`                | ✓    | Get current user from token          |
| POST   | `/api/events`                 | ✗*   | Receive ESP32 MQTT-over-HTTP payload  |
| GET    | `/api/inventory`              | ✓    | List all bottles + quantity levels   |
| POST   | `/api/inventory`              | ✓    | Add new bottle                       |
| PATCH  | `/api/inventory/:id`          | ✓    | Update bottle info                   |
| DELETE | `/api/inventory/:id`          | ✓    | Deactivate bottle                    |
| GET    | `/api/inventory/:id`          | ✓    | Single bottle + usage history        |
| GET    | `/api/logs`                   | ✓    | Transaction history with filters     |
| GET    | `/api/logs/export`            | ✓    | Download logs as CSV                 |
| GET    | `/api/alerts`                 | ✓    | List alerts (filter by resolved)     |
| PATCH  | `/api/alerts/:id/resolve`     | ✓    | Mark alert as resolved               |
| GET    | `/api/users`                  | ✓    | List all users                       |
| POST   | `/api/users`                  | ✓    | Create user                          |
| PATCH  | `/api/users/:id`              | ✓    | Update user                          |
| PATCH  | `/api/users/:id/rfid`         | ✓    | Assign RFID tag to user              |
| DELETE | `/api/users/:id`              | ✓    | Deactivate user                      |
| GET    | `/api/settings`               | ✓    | Get all settings                     |
| PATCH  | `/api/settings`               | ✓    | Update one or more settings          |

> `*` The `/api/events` route uses an API key (`x-device-key` header) instead of JWT.

### Zod Validation Schemas

Create `server/src/schemas/` with one file per resource:

```
server/src/schemas/
├── auth.schema.ts
├── event.schema.ts
├── bottle.schema.ts
├── user.schema.ts
└── settings.schema.ts
```

Each schema validates the request body before it reaches the handler.
Example for the ESP32 event:
```typescript
// event.schema.ts
export const eventSchema = z.object({
  rfidUser:   z.string().min(1),
  rfidBottle: z.string().min(1),
  weight:     z.number().positive(),
  event:      z.enum(['taken', 'returned']),
  deviceId:   z.string().optional(),
});
```

### ✅ Phase 4 Done When:
- All routes respond correctly when tested in Postman or VS Code REST Client
- `POST /api/auth/login` with seed admin credentials returns a JWT
- `GET /api/inventory` with the JWT returns an empty array (no bottles yet)
- TypeScript compiles with zero errors

---

## Phase 5 — MQTT & Real-time Layer

**Goal:** Wire the Mosquitto broker to the backend so ESP32 events are processed
automatically, and Socket.io pushes those events to the React dashboard live.

### Files to Update / Create:

```
server/src/
├── config/
│   └── mqtt.ts              ← CONNECT to broker, subscribe to topics
├── services/
│   ├── mqttService.ts       ← HANDLE incoming lab/events messages
│   ├── socketService.ts     ← EMIT events to React via Socket.io
│   └── alertService.ts      ← EVALUATE smart alert rules after each event
└── index.ts                 ← Wire socket.io into the HTTP server
```

### MQTT Topics Used:

| Topic         | Direction              | Published by     | Subscribed by      |
|---------------|------------------------|------------------|--------------------|
| `lab/events`  | ESP32 → Broker → Node  | ESP32            | Node.js backend    |
| `lab/alerts`  | Node → Broker → ESP32  | Node.js backend  | ESP32              |
| `lab/status`  | ESP32 → Broker → Node  | ESP32            | Node.js backend    |
| `$SYS/#`      | Broker → Node          | Mosquitto broker | Node.js backend    |

### Socket.io Events Emitted to React:

| Event name         | Payload                  | Triggered when                   |
|--------------------|--------------------------|----------------------------------|
| `new_event`        | transaction object       | ESP32 scan processed             |
| `alert_triggered`  | alert object             | New alert created                |
| `inventory_update` | bottle object            | Bottle quantity changes          |
| `user_scan`        | `{ userId, timestamp }`  | User scans their RFID card       |

### Alert Rules (in `alertService.ts`):

| Rule              | Condition                                     | Severity  |
|-------------------|-----------------------------------------------|-----------|
| NOT_RETURNED      | `timeReturned` null after N minutes           | WARNING   |
| LOW_STOCK         | `currentQty` < `lowStockPct`% of `initialQty` | WARNING   |
| LEAKAGE           | Weight drop > `ALERT_LEAKAGE_GRAMS` in one reading | DANGER |
| UNAUTHORIZED      | RFID tag not found in Users table             | DANGER    |
| ANOMALY           | `quantityUsed` > 2× user's rolling average    | INFO      |

### ✅ Phase 5 Done When:
- Using `mosquitto_pub` from terminal sends a test event that appears in the DB
- The React app (even just `console.log`) receives the socket event in the browser
- An overdue transaction automatically creates an Alert record after N minutes

---

## Phase 6 — Frontend Foundation

**Goal:** Build all shared frontend infrastructure — routing, auth context,
API service, shared components, and layout — before building any page.

### Files to Create:

```
client/src/
├── App.tsx                      ← Router + layout + protected routes
├── main.tsx                     ← ReactDOM entry (update imports)
├── index.css                    ← Tailwind directives (already done Phase 1)
│
├── types/
│   └── index.ts                 ← Shared TypeScript interfaces
│
├── context/
│   ├── AuthContext.tsx           ← User state, login/logout, JWT storage
│   └── SocketContext.tsx         ← Socket.io connection, event subscription
│
├── services/
│   └── api.ts                   ← Axios instance + interceptors
│
├── hooks/
│   ├── useAuth.ts               ← Consume AuthContext
│   ├── useSocket.ts             ← Consume SocketContext
│   └── useAlerts.ts             ← Fetch + poll unresolved alerts
│
└── components/
    ├── layout/
    │   ├── Sidebar.tsx          ← Nav links, user info, logout
    │   ├── Topbar.tsx           ← Page title, alert badge
    │   └── PageShell.tsx        ← Sidebar + Topbar + <Outlet />
    └── ui/
        ├── Button.tsx           ← Variant: primary | secondary | danger | ghost
        ├── Badge.tsx            ← Severity colours: info | warning | danger
        ├── Card.tsx             ← Wrapper with shadow + rounded corners
        ├── StatCard.tsx         ← KPI metric card (number + label + trend)
        ├── QuantityBar.tsx      ← Coloured progress bar (full/medium/low)
        ├── Table.tsx            ← Reusable sortable table
        ├── Modal.tsx            ← Portal-based modal dialog
        ├── Spinner.tsx          ← Loading spinner
        ├── EmptyState.tsx       ← Illustration + message for empty lists
        └── Input.tsx            ← Controlled input with error display
```

### TypeScript Interfaces (in `client/src/types/index.ts`):

```typescript
export interface User {
  id: string;
  name: string;
  email: string;
  rfidTag: string | null;
  role: 'ADMIN' | 'LAB_STAFF' | 'VIEWER';
  isActive: boolean;
  department: string | null;
  lastLogin: string | null;
  lastRfidScan: string | null;
}

export interface Bottle {
  id: string;
  rfidTag: string;
  chemicalName: string;
  unit: string;
  initialQty: number;
  currentQty: number;
  lowStockPct: number;
  location: string | null;
  isActive: boolean;
  qtyLevel: 'full' | 'medium' | 'low';  // computed on frontend
}

export interface Transaction {
  id: string;
  userId: string;
  bottleId: string;
  initialWeight: number;
  finalWeight: number | null;
  quantityUsed: number | null;
  timeTaken: string;
  timeReturned: string | null;
  isOverdue: boolean;
  user: Pick<User, 'id' | 'name'>;
  bottle: Pick<Bottle, 'id' | 'chemicalName'>;
}

export interface Alert {
  id: string;
  type: 'UNAUTHORIZED_ACCESS' | 'LOW_STOCK' | 'NOT_RETURNED' | 'LEAKAGE' | 'ANOMALY';
  severity: 'INFO' | 'WARNING' | 'DANGER';
  message: string;
  isResolved: boolean;
  createdAt: string;
}
```

### Route Structure in `App.tsx`:

```
/login                  → LoginPage      (public)
/                       → Dashboard      (protected)
/inventory              → InventoryPage  (protected)
/inventory/:id          → BottleDetail   (protected)
/logs                   → LogsPage       (protected)
/alerts                 → AlertsPage     (protected)
/users                  → UsersPage      (protected, ADMIN only)
/settings               → SettingsPage   (protected, ADMIN only)
*                       → 404 NotFound
```

### ✅ Phase 6 Done When:
- App renders without TypeScript errors
- Navigating to `/` redirects to `/login` (not logged in)
- Logging in with seed admin stores the JWT and redirects to `/`
- Sidebar navigation links all work
- Logout clears the token and returns to `/login`

---

## Phase 7 — Authentication Pages

**Goal:** Build the Login page and auth flow end to end.

### Files to Create:

```
client/src/pages/
└── LoginPage.tsx         ← Email + password form with validation
```

### UI Elements:
- Centred card layout (not sidebar — no shell on login page)
- SmartLab logo / name at top
- Email input + Password input
- "Sign in" button (shows spinner while loading)
- Error message on wrong credentials (red text, not an alert popup)
- Auto-redirect to `/` if already logged in

### Auth Flow:
1. User submits form → `POST /api/auth/login`
2. On success → store JWT in `localStorage` → set user in `AuthContext` → navigate to `/`
3. On failure → show error message inline, clear password field

### ✅ Phase 7 Done When:
- Login with `admin@smartlab.com` / `admin123` works
- Wrong credentials shows error message
- Browser refresh on any protected page keeps the user logged in (JWT re-read from localStorage)
- Expired or invalid JWT logs the user out automatically

---

## Phase 8 — Dashboard Page

**Goal:** Build the main overview page with live data and real-time updates.

### Files to Create:

```
client/src/
├── pages/
│   └── DashboardPage.tsx
└── components/
    └── dashboard/
        ├── LiveFeed.tsx          ← Scrolling list of recent events
        ├── UsageChart.tsx        ← Bar chart: chemical usage by day (Recharts)
        └── ActiveSessions.tsx    ← Currently checked-out bottles
```

### UI Sections:

#### Row 1 — KPI Cards (4 across):
| Card | Value | Colour |
|------|-------|--------|
| Bottles Out | Count of unreturned transactions | Blue |
| Active Users | Users with open transactions today | Green |
| Low Stock | Bottles below threshold | Amber |
| Open Alerts | Unresolved alert count | Red |

#### Row 2 — Live Feed + Usage Chart (side by side):
- **Live Feed (left):** Scrolling list of last 20 events. Each item shows user
  avatar initial, chemical name, action (taken/returned), time ago.
  New items slide in from top via CSS transition when Socket.io emits `new_event`.
- **Usage Chart (right):** Recharts `BarChart` — last 7 days on X axis,
  quantity used on Y axis. One bar per chemical (stacked or grouped).

#### Row 3 — Active Sessions Table:
Bottles currently checked out. Columns: User · Chemical · Time taken · Duration ·
Status (on-time or overdue in red).

### Socket.io Integration:
```typescript
// Inside DashboardPage.tsx
const { on } = useSocket();

useEffect(() => {
  const unsub = on('new_event', (tx: Transaction) => {
    setLiveFeed(prev => [tx, ...prev].slice(0, 20));
    setKpis(prev => recalculate(prev, tx));
  });
  return unsub;
}, []);
```

### ✅ Phase 8 Done When:
- All 4 KPI cards show correct numbers from the API
- When a test MQTT event is published, the Live Feed updates within 1 second
- Usage chart renders with 7 days of data (empty bars if no data yet)

---

## Phase 9 — Inventory Page

**Goal:** Show all chemicals with quantity levels; allow adding and editing bottles.

### Files to Create:

```
client/src/
├── pages/
│   └── InventoryPage.tsx
└── components/
    └── inventory/
        ├── BottleCard.tsx          ← Grid card view of one bottle
        ├── BottleTable.tsx         ← Table row view of one bottle
        ├── AddBottleModal.tsx      ← Form: chemical name, RFID, qty, unit
        └── EditBottleModal.tsx     ← Same form pre-filled for editing
```

### UI Features:

- **View toggle:** Grid view (cards) ↔ Table view (rows) — user preference stored in `localStorage`
- **Search bar:** Filter by chemical name in real time (client-side, no API call)
- **Filter tabs:** All · Low Stock · Currently Out · Inactive
- **Sort:** By name, quantity %, last used
- **Each bottle shows:** Chemical name, RFID tag, quantity bar (green/amber/red),
  current qty + unit, last used time, status badge (In Lab / Checked Out)
- **Add Bottle button** (ADMIN only): Opens `AddBottleModal`
- **Click any bottle:** Navigate to `/inventory/:id` (Bottle Detail page)

### Quantity Bar Colours:
```
> 50% remaining  → green  (full)
20–50% remaining → amber  (medium)
< 20% remaining  → red    (low)
```

### ✅ Phase 9 Done When:
- Inventory loads from `GET /api/inventory`
- Search filters bottles in real time
- Add Bottle form submits and new bottle appears in the list
- Quantity bars show correct colours based on thresholds

---

## Phase 10 — Logs Page

**Goal:** Show complete transaction history with filtering, search, and CSV export.

### Files to Create:

```
client/src/
├── pages/
│   └── LogsPage.tsx
└── components/
    └── logs/
        ├── LogsFilter.tsx        ← Filter panel: user, bottle, date range, status
        └── LogsTable.tsx         ← Paginated table of transactions
```

### Table Columns:
| Column | Content |
|--------|---------|
| # | Row number |
| User | User name |
| Chemical | Chemical name |
| Taken | Date + time |
| Returned | Date + time or "—" if still out |
| Duration | Time between taken and returned |
| Used | Quantity used (with unit) |
| Status | Returned · Overdue · Active |

### Filter Panel:
- User dropdown (all users)
- Bottle/Chemical dropdown
- Date range: From → To (date pickers)
- Status: All · Active · Returned · Overdue

### Other Features:
- **Pagination:** 25 rows per page, page controls at bottom
- **Export CSV:** `GET /api/logs/export` with same filters applied
- **Click a row:** Expand inline to show notes field

### ✅ Phase 10 Done When:
- Logs load and paginate correctly
- Date range filter applies correctly
- CSV download returns a well-formed file that opens in Excel

---

## Phase 11 — Alerts Page

**Goal:** Show all system alerts with severity, allow resolving them.

### Files to Create:

```
client/src/
├── pages/
│   └── AlertsPage.tsx
└── components/
    └── alerts/
        ├── AlertCard.tsx          ← Single alert with badge + resolve button
        └── AlertsFilter.tsx       ← Filter by type, severity, resolved
```

### UI Features:

- **Filter tabs:** All · Unresolved · Resolved
- **Filter by type:** Unauthorized · Low Stock · Not Returned · Leakage · Anomaly
- **Filter by severity:** All · Info · Warning · Danger
- **Each Alert Card shows:**
  - Severity badge (colour coded)
  - Alert type label
  - Message text
  - Time ago ("2 hours ago")
  - Resolve button (ADMIN only) — triggers `PATCH /api/alerts/:id/resolve`
  - Green "Resolved" badge if already resolved

- **Real-time:** New alerts slide in at top of list when Socket.io emits `alert_triggered`
- **Unresolved count badge** visible in Sidebar nav item

### Badge Colours:
| Severity | Background | Text |
|----------|-----------|------|
| INFO     | blue-100  | blue-700 |
| WARNING  | amber-100 | amber-700 |
| DANGER   | red-100   | red-700 |

### ✅ Phase 11 Done When:
- Alerts load from API
- Real-time alert arrives when triggered by a test event
- Resolving an alert updates the UI immediately (optimistic update)
- Unresolved count in Sidebar updates when alerts change

---

## Phase 12 — Users Management Page

**Goal:** Allow ADMIN to manage lab users and assign RFID cards.

### Files to Create:

```
client/src/
├── pages/
│   └── UsersPage.tsx
└── components/
    └── users/
        ├── UserRow.tsx           ← Table row: avatar, name, role, rfid status
        ├── AddUserModal.tsx      ← Form: name, email, password, role, dept
        ├── EditUserModal.tsx     ← Same form pre-filled
        └── AssignRfidModal.tsx   ← Input field to type/scan RFID hex value
```

### Table Columns:
| Column | Content |
|--------|---------|
| Avatar | Initials circle, colour by role |
| Name | Full name |
| Email | Email address |
| Role | Badge: Admin / Lab Staff / Viewer |
| RFID | Tag value or "Not assigned" |
| Status | Active / Inactive |
| Last Scan | Time of last RFID scan |
| Actions | Edit · Assign RFID · Deactivate |

### Role Badge Colours:
| Role | Colour |
|------|--------|
| ADMIN | purple |
| LAB_STAFF | green |
| VIEWER | blue |

### Access Control:
- Only `ADMIN` role can access this page (redirect others to `/`)
- Only `ADMIN` can create/edit/deactivate users
- A user cannot deactivate themselves

### ✅ Phase 12 Done When:
- User list loads from `GET /api/users`
- Add User form creates a user and shows them in the table
- Assign RFID saves the tag and updates the row
- Viewer role user trying to visit `/users` is redirected

---

## Phase 13 — Bottle Detail Page

**Goal:** Deep-dive view for one bottle — full usage history and depletion trend.

### Files to Create:

```
client/src/
├── pages/
│   └── BottleDetailPage.tsx
└── components/
    └── bottles/
        ├── DepletionChart.tsx    ← Recharts LineChart: qty over time
        └── TransactionList.tsx   ← Scrollable list of all transactions for this bottle
```

### Page Sections:

#### Header:
- Chemical name (large)
- RFID tag
- Location · Supplier
- Edit button (ADMIN only)

#### Stats Row (3 cards):
- Current Quantity with progress bar
- Total Uses (transaction count)
- Average Use (mean quantity per transaction)

#### Depletion Chart:
- Recharts `AreaChart` — X axis is date, Y axis is remaining quantity
- Shows the bottle depleting over time as a smooth downward curve
- Reference line at the low-stock threshold

#### Transaction History:
- Table of every transaction: User · Taken · Returned · Used
- Sorted by most recent first

### ✅ Phase 13 Done When:
- Navigating to `/inventory/:id` loads the correct bottle
- Depletion chart renders (even with only 1–2 data points)
- Transaction history is accurate

---

## Phase 14 — Settings Page

**Goal:** Allow ADMIN to configure system-wide alert thresholds and view system status.

### Files to Create:

```
client/src/
└── pages/
    └── SettingsPage.tsx
```

### Page Sections:

#### Alert Thresholds (form with Save button):
| Setting | Description | Input type |
|---------|-------------|------------|
| Overdue After | Minutes before "not returned" alert | Number |
| Low Stock At | % remaining that triggers low stock | Number (0–100) |
| Leakage Threshold | Gram drop that triggers leakage alert | Number |

#### System Status (read-only):
- Database: Connected ✓
- MQTT Broker: Connected ✓ / Disconnected ✗
- Connected Devices: N (from `$SYS/broker/clients/connected`)
- Server Uptime

#### Account:
- Change password form for the current user
- Current session info (login time, IP)

### ✅ Phase 14 Done When:
- Settings load from `GET /api/settings`
- Changing a threshold saves and the alert service uses the new value on next check
- System status shows live connection states

---

## Phase 15 — AI / Analytics Microservice

**Goal:** Add usage prediction and anomaly detection via a lightweight Python
FastAPI service. This is optional and the main app works without it.

### Setup:

```bash
mkdir analytics
cd analytics
python -m venv venv
source venv/bin/activate     # Windows: venv\Scripts\activate
pip install fastapi uvicorn scikit-learn pandas pymongo python-dotenv
```

### Files to Create:

```
analytics/
├── main.py           ← FastAPI app, routes
├── predictor.py      ← Linear regression: predict depletion date
├── anomaly.py        ← Z-score anomaly detection on usage history
├── schemas.py        ← Pydantic request/response models
├── requirements.txt
└── .env
```

### API Endpoints:

| Method | Endpoint            | Description                                |
|--------|---------------------|--------------------------------------------|
| POST   | `/predict/depletion`| Given bottle ID → returns days until empty |
| POST   | `/detect/anomaly`   | Given transaction → flags if abnormal      |
| GET    | `/health`           | Service health check                       |

### Node.js Integration:

In `server/src/services/alertService.ts`, call the Python service after processing
each transaction:
```typescript
const res = await axios.post(`${env.ANALYTICS_URL}/detect/anomaly`, {
  bottleId, userId, quantityUsed
}, { timeout: 5000 });

if (res.data.isAnomaly) {
  // create ANOMALY alert
}
```

The call is wrapped in a try/catch so if the Python service is down,
the Node.js backend continues working normally.

### Frontend Integration:

In `DashboardPage.tsx` and `BottleDetailPage.tsx`, add a predictions panel
behind the `VITE_ENABLE_ANALYTICS=true` feature flag.

### ✅ Phase 15 Done When:
- `POST /predict/depletion` returns a sensible number of days for a bottle with history
- `VITE_ENABLE_ANALYTICS=true` shows predictions in the dashboard
- Node server handles analytics service being offline gracefully

---

## Phase 16 — Testing

**Goal:** Add automated tests for the most critical code paths.

### Files to Create:

```
server/src/
└── __tests__/
    ├── auth.test.ts          ← Login, token verify, lockout
    ├── events.test.ts        ← ESP32 payload processing
    ├── inventory.test.ts     ← CRUD operations
    ├── alerts.test.ts        ← Alert creation and resolve
    └── alertService.test.ts  ← Rule engine logic

client/src/
└── __tests__/
    ├── QuantityBar.test.tsx  ← Colour threshold logic
    ├── Badge.test.tsx        ← Severity colour mapping
    └── LoginPage.test.tsx    ← Form validation
```

### Install Test Dependencies:

**Backend:**
```bash
cd server
npm install -D jest ts-jest @types/jest supertest @types/supertest
```

**Frontend:**
```bash
cd client
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
```

### ✅ Phase 16 Done When:
- `npm test` in server passes with ≥ 80% coverage on routes
- `npm test` in client passes for all UI components

---

## Phase 17 — Docker & Deployment

**Goal:** Containerise the entire system so it can be deployed anywhere with
a single command.

### Files to Create:

```
smart-lab-tracker/
├── docker-compose.yml
├── server/
│   └── Dockerfile
├── client/
│   └── Dockerfile
├── analytics/
│   └── Dockerfile
└── mosquitto/
    └── config/
        └── mosquitto.conf
```

### `docker-compose.yml` Services:

| Service     | Image / Build        | Port  | Depends on       |
|-------------|----------------------|-------|------------------|
| `db`        | postgres:16-alpine   | 5432  | —                |
| `mqtt`      | eclipse-mosquitto    | 1883, 9001 | —          |
| `server`    | ./server/Dockerfile  | 5000  | db, mqtt         |
| `client`    | ./client/Dockerfile  | 80    | server           |
| `analytics` | ./analytics/Dockerfile | 8000 | db             |

### `server/Dockerfile`
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
RUN npx prisma generate
EXPOSE 5000
CMD ["node", "dist/index.js"]
```

### `client/Dockerfile`
```dockerfile
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

### Database Migration on Deploy:

Add to `server/Dockerfile` or `docker-compose.yml` command:
```bash
npx prisma migrate deploy && node dist/index.js
```

### ✅ Phase 17 Done When:
- `docker-compose up --build` starts all services
- Opening `http://localhost` shows the login page
- The full system works end-to-end inside Docker

---

## Complete File Tree Reference

```
smart-lab-tracker/
│
├── .gitignore
├── docker-compose.yml
│
├── mosquitto/
│   └── config/
│       ├── mosquitto.conf
│       └── acl.conf
│
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env
│   ├── .env.example
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   └── src/
│       ├── index.ts
│       ├── config/
│       │   ├── db.ts
│       │   ├── mqtt.ts
│       │   └── env.ts
│       ├── middleware/
│       │   ├── auth.ts
│       │   ├── validate.ts
│       │   ├── errorHandler.ts
│       │   └── rateLimiter.ts
│       ├── routes/
│       │   ├── index.ts
│       │   ├── auth.ts
│       │   ├── events.ts
│       │   ├── inventory.ts
│       │   ├── logs.ts
│       │   ├── alerts.ts
│       │   ├── users.ts
│       │   └── settings.ts
│       ├── schemas/
│       │   ├── auth.schema.ts
│       │   ├── event.schema.ts
│       │   ├── bottle.schema.ts
│       │   ├── user.schema.ts
│       │   └── settings.schema.ts
│       ├── services/
│       │   ├── socketService.ts
│       │   ├── mqttService.ts
│       │   └── alertService.ts
│       ├── types/
│       │   ├── express.d.ts
│       │   └── index.ts
│       └── utils/
│           ├── jwt.ts
│           ├── password.ts
│           └── response.ts
│
├── client/
│   ├── package.json
│   ├── tsconfig.json
│   ├── tailwind.config.js
│   ├── vite.config.ts
│   ├── .env
│   ├── .env.example
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── index.css
│       ├── types/
│       │   └── index.ts
│       ├── context/
│       │   ├── AuthContext.tsx
│       │   └── SocketContext.tsx
│       ├── services/
│       │   └── api.ts
│       ├── hooks/
│       │   ├── useAuth.ts
│       │   ├── useSocket.ts
│       │   └── useAlerts.ts
│       ├── pages/
│       │   ├── LoginPage.tsx
│       │   ├── DashboardPage.tsx
│       │   ├── InventoryPage.tsx
│       │   ├── BottleDetailPage.tsx
│       │   ├── LogsPage.tsx
│       │   ├── AlertsPage.tsx
│       │   ├── UsersPage.tsx
│       │   └── SettingsPage.tsx
│       └── components/
│           ├── layout/
│           │   ├── Sidebar.tsx
│           │   ├── Topbar.tsx
│           │   └── PageShell.tsx
│           ├── ui/
│           │   ├── Button.tsx
│           │   ├── Badge.tsx
│           │   ├── Card.tsx
│           │   ├── StatCard.tsx
│           │   ├── QuantityBar.tsx
│           │   ├── Table.tsx
│           │   ├── Modal.tsx
│           │   ├── Spinner.tsx
│           │   ├── EmptyState.tsx
│           │   └── Input.tsx
│           ├── dashboard/
│           │   ├── LiveFeed.tsx
│           │   ├── UsageChart.tsx
│           │   └── ActiveSessions.tsx
│           ├── inventory/
│           │   ├── BottleCard.tsx
│           │   ├── BottleTable.tsx
│           │   ├── AddBottleModal.tsx
│           │   └── EditBottleModal.tsx
│           ├── logs/
│           │   ├── LogsFilter.tsx
│           │   └── LogsTable.tsx
│           ├── alerts/
│           │   ├── AlertCard.tsx
│           │   └── AlertsFilter.tsx
│           ├── users/
│           │   ├── UserRow.tsx
│           │   ├── AddUserModal.tsx
│           │   ├── EditUserModal.tsx
│           │   └── AssignRfidModal.tsx
│           └── bottles/
│               ├── DepletionChart.tsx
│               └── TransactionList.tsx
│
└── analytics/
    ├── main.py
    ├── predictor.py
    ├── anomaly.py
    ├── schemas.py
    ├── requirements.txt
    └── .env
```

---

## Quick Phase Checklist

| # | Phase | Estimated Time | Depends on |
|---|-------|---------------|------------|
| 0 | Environment Setup | 1–2 hours | — |
| 1 | Project Scaffold | 1–2 hours | 0 |
| 2 | Database Schema | 1–2 hours | 1 |
| 3 | Backend Core | 2–3 hours | 2 |
| 4 | Backend API Routes | 3–4 hours | 3 |
| 5 | MQTT & Real-time | 2–3 hours | 4 |
| 6 | Frontend Foundation | 3–4 hours | 1 |
| 7 | Auth Pages | 1–2 hours | 6 |
| 8 | Dashboard Page | 3–4 hours | 5, 7 |
| 9 | Inventory Page | 2–3 hours | 6, 4 |
| 10 | Logs Page | 2–3 hours | 6, 4 |
| 11 | Alerts Page | 2–3 hours | 5, 6 |
| 12 | Users Page | 2–3 hours | 6, 4 |
| 13 | Bottle Detail Page | 2–3 hours | 9 |
| 14 | Settings Page | 1–2 hours | 6, 4 |
| 15 | AI Analytics | 3–4 hours | 4, 8 |
| 16 | Testing | 3–4 hours | All |
| 17 | Docker & Deploy | 2–3 hours | All |

**Total estimate:** 35–50 hours (part-time) · 2–3 weeks

---

*Generated for Smart IoT Lab Chemical Tracking System*
*Stack: React + TypeScript + Tailwind · Node + Express + TypeScript · PostgreSQL · Prisma · MQTT · Socket.io*
