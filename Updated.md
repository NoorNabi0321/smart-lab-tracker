# Smart Chemical Laboratory Management System
## Updated Technical Implementation Plan (v2.0)
### Stack: React + TypeScript + Tailwind CSS · Node + Express + TypeScript · PostgreSQL

---

## 📋 WHAT CHANGED FROM v1.0 — SUMMARY

This section explains every modification made to the original plan.
Read this first before implementing anything new.

### ✅ What Was KEPT (Phases 0–8 already completed — do not redo)
- Phase 0 — Environment Setup
- Phase 1 — Project Scaffold
- Phase 2 — Database Schema *(modified — see below)*
- Phase 3 — Backend Core *(modified — see below)*
- Phase 4 — Backend API Routes *(modified — see below)*
- Phase 5 — MQTT & Real-time Layer
- Phase 6 — Frontend Foundation *(modified — see below)*
- Phase 7 — Authentication Pages *(modified — see below)*
- Phase 8 — Dashboard Page *(modified — see below)*

### 🔄 What Was MODIFIED
| Area | What Changed | Why |
|------|-------------|-----|
| Database | `User` model split into `Student`, `LabIncharge`, `Admin` | Three distinct portals with different data needs |
| Database | `Bottle` gets no change in structure | Chemical containers already tracked correctly |
| Database | `Transaction` gains `labInchargeId` field | Lab incharge scans both cards — must be recorded |
| Auth | Three separate JWT roles: `ADMIN`, `LAB_INCHARGE`, `STUDENT` | Each portal shows different data and permissions |
| Auth | Login page splits into role-aware portals | Students log in differently from admins |
| Users page | Renamed and split into Students + Lab Incharges management | Two separate user types need separate management |
| Dashboard | Now role-aware — different views per portal | Admin sees everything; student sees only own history |
| Inventory | Lab incharge can update stock; student cannot access | Permission-based access per role |

### ➕ What Was ADDED
| Addition | Where | Why |
|----------|-------|-----|
| `Student` model with rollNo, batch, department | Database | Students have specific academic fields |
| `LabIncharge` model | Database | Separate from generic User |
| RFID scan workflow (scan card → scan bottle → weigh) | Backend + Frontend | Core system workflow |
| Student Portal (read-only history) | New pages | Students need their own view |
| Lab Incharge Portal | Modified pages | Incharge manages daily scanning operations |
| `ScanSessionPage` | New page | The live RFID scan interface for lab incharge |
| Student detail page | New page | Admin views one student's full usage history |

### ❌ What Was REMOVED / REPLACED
| Removed | Replaced With | Reason |
|---------|--------------|--------|
| Generic `User` model with single role | Separate `Student` and `LabIncharge` models | Cleaner data, different fields per type |
| Single login page | Role-based login with portal selection | Three portals need separate entry points |
| `UsersPage` (generic) | `StudentsPage` + `LabInchargesPage` | Better separation of concerns |

---

## Table of Contents

1. [Updated System Overview](#updated-system-overview)
2. [Updated Data Flow](#updated-data-flow)
3. [Three Portals Explained](#three-portals-explained)
4. [Phase 2 — Database Schema (MODIFY EXISTING)](#phase-2--database-schema-modify-existing)
5. [Phase 3 — Backend Core (MODIFY EXISTING)](#phase-3--backend-core-modify-existing)
6. [Phase 4 — Backend API Routes (MODIFY EXISTING)](#phase-4--backend-api-routes-modify-existing)
7. [Phase 6 — Frontend Foundation (MODIFY EXISTING)](#phase-6--frontend-foundation-modify-existing)
8. [Phase 7 — Authentication (MODIFY EXISTING)](#phase-7--authentication-modify-existing)
9. [Phase 8 — Dashboard (MODIFY EXISTING)](#phase-8--dashboard-modify-existing)
10. [Phase 9 — Inventory Page (MODIFY EXISTING)](#phase-9--inventory-page-modify-existing)
11. [Phase 10 — Logs Page (MODIFY EXISTING)](#phase-10--logs-page-modify-existing)
12. [Phase 11 — Alerts Page — NO CHANGE](#phase-11--alerts-page--no-change)
13. [Phase 12 — NEW: Students Management Page](#phase-12--new-students-management-page)
14. [Phase 13 — NEW: Lab Incharges Management Page](#phase-13--new-lab-incharges-management-page)
15. [Phase 14 — NEW: Scan Session Page](#phase-14--new-scan-session-page)
16. [Phase 15 — NEW: Student Portal Pages](#phase-15--new-student-portal-pages)
17. [Phase 16 — Bottle Detail Page — MINOR CHANGE](#phase-16--bottle-detail-page--minor-change)
18. [Phase 17 — Settings Page — MINOR CHANGE](#phase-17--settings-page--minor-change)
19. [Phase 18 — AI Analytics — NO CHANGE](#phase-18--ai-analytics--no-change)
20. [Phase 19 — Testing](#phase-19--testing)
21. [Phase 20 — Docker & Deployment](#phase-20--docker--deployment)
22. [Complete Updated File Tree](#complete-updated-file-tree)
23. [Updated Phase Checklist](#updated-phase-checklist)

---

## Updated System Overview

A full-stack IoT web application for Smart Chemical Laboratory Management.
The system has three portals (Admin, Lab Incharge, Student) and uses
RFID technology with load-cell sensors for automated chemical tracking.

### Three Portals:

| Portal | Who Uses It | Access Level |
|--------|-------------|-------------|
| **Admin Portal** | Lab Administrator | Full system control |
| **Lab Incharge Portal** | Lab staff who physically operate the RFID scanner | Scan + manage daily operations |
| **Student Portal** | Students who use chemicals | Read-only personal history |

---

## Updated Data Flow

```
PHYSICAL WORKFLOW:
─────────────────
Student arrives at lab
        │
Lab Incharge scans STUDENT RFID card
        │
        ▼
Lab Incharge scans CHEMICAL BOTTLE RFID tag
        │
        ▼
Load Cell measures INITIAL weight
        │
        ▼
Student uses chemical for experiment
        │
        ▼
Lab Incharge scans BOTTLE again (return)
        │
        ▼
Load Cell measures FINAL weight
        │
System calculates: used = initial - final


DIGITAL WORKFLOW:
─────────────────
ESP32 (RFID Reader + Load Cell)
        │  MQTT publish: lab/events
        ▼
Mosquitto Broker
        │  subscribe
        ▼
Node.js / Express (TypeScript)
        │  validates student RFID + bottle RFID
        │  calculates quantity used
        │  INSERT transaction record
        ▼
PostgreSQL Database
        │  Socket.io emit: new_event
        ▼
React Dashboard (real-time update)
        ├── Admin sees: everything
        ├── Lab Incharge sees: today's activity + scan interface
        └── Student sees: own usage history only
```

---

## Three Portals Explained

### Portal 1 — Admin Portal
**Who:** Lab Administrator (1 person)
**Login:** Email + password
**Can do:**
- Add, edit, delete chemicals (inventory management)
- Add, edit, deactivate students and lab incharges
- View ALL transaction logs across all students
- View ALL alerts and resolve them
- Configure system settings (thresholds, alerts)
- View complete dashboard with all stats
- Assign RFID cards to students
- View any student's personal usage history

### Portal 2 — Lab Incharge Portal
**Who:** Lab staff who operate the RFID scanner
**Login:** Email + password
**Can do:**
- Use the Scan Session interface (main daily tool)
- View today's activity log
- Manually update chemical stock quantities
- View alerts (cannot resolve — admin only)
- View usage history for chemicals they manage
- Cannot manage users or system settings

### Portal 3 — Student Portal
**Who:** Students who use lab chemicals
**Login:** Roll Number + password (or RFID scan)
**Can do:**
- View their OWN chemical usage history
- See which chemicals they used, when, and how much
- Cannot see other students' data
- Cannot edit or delete any records
- Cannot access inventory or alerts

---

## Phase 2 — Database Schema (MODIFY EXISTING)

**Status:** MODIFY — you must update `server/prisma/schema.prisma`

### WHY this change is needed:
The original plan had one generic `User` model for everyone. But students,
lab incharges, and admins have completely different data fields and permissions.
Students have `rollNo`, `batch`, `department` — fields that make no sense for
an admin. Splitting them gives cleaner data and simpler permission checks.

### File to Modify: `server/prisma/schema.prisma`

Replace the ENTIRE contents with this updated schema:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ─── Enums ────────────────────────────────────────────────────────────────────

enum Role {
  ADMIN
  LAB_INCHARGE
  STUDENT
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

enum TransactionStatus {
  ACTIVE       // chemical taken, not yet returned
  RETURNED     // returned on time
  OVERDUE      // not returned within allowed time
}

// ─── Admin ────────────────────────────────────────────────────────────────────
// System administrators — full access, manage everything

model Admin {
  id        String   @id @default(cuid())
  name      String
  email     String   @unique
  password  String
  isActive  Boolean  @default(true)
  lastLogin DateTime?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  resolvedAlerts Alert[] @relation("ResolvedBy")
}

// ─── LabIncharge ──────────────────────────────────────────────────────────────
// Lab staff who physically operate the RFID scanner and manage daily operations

model LabIncharge {
  id           String   @id @default(cuid())
  name         String
  email        String   @unique
  password     String
  employeeId   String?  @unique
  department   String?
  phone        String?
  isActive     Boolean  @default(true)
  lastLogin    DateTime?
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  transactions Transaction[]  // transactions they processed

  @@index([email])
}

// ─── Student ──────────────────────────────────────────────────────────────────
// Students who come to collect chemicals for experiments

model Student {
  id           String   @id @default(cuid())
  name         String
  rollNo       String   @unique   // e.g. "21-CS-45"
  email        String?  @unique
  password     String
  batch        String             // e.g. "2021-2025"
  department   String             // e.g. "Computer Science"
  phone        String?
  rfidTag      String?  @unique   // RFID card UID assigned to student
  isActive     Boolean  @default(true)
  lastLogin    DateTime?
  lastRfidScan DateTime?
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  transactions Transaction[]

  @@index([rfidTag])
  @@index([rollNo])
  @@index([department, batch])
}

// ─── Bottle (Chemical Container) ─────────────────────────────────────────────
// Each physical chemical bottle in the lab with its RFID tag

model Bottle {
  id             String   @id @default(cuid())
  rfidTag        String   @unique   // RFID tag attached to bottle
  chemicalName   String
  description    String?
  unit           String   @default("ml")   // ml, g, L, kg
  initialQty     Float    // original full quantity
  currentQty     Float    // current remaining quantity
  lowStockPct    Int      @default(20)   // alert when below this %
  location       String?  // shelf/cabinet location in lab
  supplier       String?
  isActive       Boolean  @default(true)
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  transactions   Transaction[]

  @@index([rfidTag])
  @@index([isActive])
}

// ─── Transaction ──────────────────────────────────────────────────────────────
// Every chemical usage event: student takes and returns a bottle

model Transaction {
  id              String            @id @default(cuid())
  studentId       String
  bottleId        String
  labInchargeId   String            // who processed this transaction
  initialWeight   Float             // weight when taken (from load cell)
  finalWeight     Float?            // weight when returned (from load cell)
  quantityUsed    Float?            // calculated: initialWeight - finalWeight
  timeTaken       DateTime          @default(now())
  timeReturned    DateTime?
  status          TransactionStatus @default(ACTIVE)
  notes           String?
  purpose         String?           // reason for chemical use (experiment name)
  createdAt       DateTime          @default(now())
  updatedAt       DateTime          @updatedAt

  student         Student     @relation(fields: [studentId],     references: [id])
  bottle          Bottle      @relation(fields: [bottleId],       references: [id])
  labIncharge     LabIncharge @relation(fields: [labInchargeId], references: [id])

  @@index([studentId])
  @@index([bottleId])
  @@index([labInchargeId])
  @@index([timeTaken])
  @@index([status])
}

// ─── Alert ────────────────────────────────────────────────────────────────────

model Alert {
  id          String        @id @default(cuid())
  type        AlertType
  severity    AlertSeverity @default(WARNING)
  message     String
  studentId   String?       // student involved (if applicable)
  bottleId    String?       // bottle involved (if applicable)
  isResolved  Boolean       @default(false)
  resolvedAt  DateTime?
  resolvedBy  String?       // Admin id who resolved
  createdAt   DateTime      @default(now())

  admin       Admin?        @relation("ResolvedBy", fields: [resolvedBy], references: [id])

  @@index([isResolved])
  @@index([createdAt])
  @@index([type])
}

// ─── Setting ──────────────────────────────────────────────────────────────────

model Setting {
  id        String   @id @default(cuid())
  key       String   @unique
  value     String
  updatedAt DateTime @updatedAt
}
```

### After updating schema, run:
```bash
cd server
npx prisma migrate dev --name add_student_incharge_portals
npx prisma generate
```

### Also update `server/prisma/seed.ts`:

```typescript
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const hash = await bcrypt.hash('admin123', 12);

  // Admin user
  await prisma.admin.upsert({
    where:  { email: 'admin@smartlab.com' },
    update: {},
    create: { name: 'Lab Admin', email: 'admin@smartlab.com', password: hash },
  });

  // Sample Lab Incharge
  const inchargeHash = await bcrypt.hash('incharge123', 12);
  await prisma.labIncharge.upsert({
    where:  { email: 'incharge@smartlab.com' },
    update: {},
    create: {
      name:       'Dr. Ahmed',
      email:      'incharge@smartlab.com',
      password:   inchargeHash,
      employeeId: 'EMP-001',
      department: 'Chemistry',
    },
  });

  // Sample Student
  const studentHash = await bcrypt.hash('student123', 12);
  await prisma.student.upsert({
    where:  { rollNo: '21-CS-45' },
    update: {},
    create: {
      name:       'Ali Hassan',
      rollNo:     '21-CS-45',
      email:      'ali@student.com',
      password:   studentHash,
      batch:      '2021-2025',
      department: 'Computer Science',
    },
  });

  // Settings
  const defaults = [
    { key: 'ALERT_OVERDUE_MINUTES', value: '30' },
    { key: 'ALERT_LOW_STOCK_PCT',   value: '20' },
    { key: 'ALERT_LEAKAGE_GRAMS',   value: '50' },
  ];
  for (const s of defaults) {
    await prisma.setting.upsert({
      where: { key: s.key }, update: {}, create: s,
    });
  }

  console.log('Seed complete.');
}

main().catch(console.error).finally(() => prisma.$disconnect());
```

---

## Phase 3 — Backend Core (MODIFY EXISTING)

**Status:** MODIFY — update auth types and JWT payload

### WHY: JWT now needs to carry `role` as one of three values, and the
`req.user` type needs to reflect the three separate user models.

### File to Modify: `server/src/types/express.d.ts`

Replace with:
```typescript
declare global {
  namespace Express {
    interface Request {
      user?: {
        id:    string;
        name:  string;
        email: string;
        role:  'ADMIN' | 'LAB_INCHARGE' | 'STUDENT';
      };
    }
  }
}
export {};
```

### File to Modify: `server/src/utils/jwt.ts`

Replace with:
```typescript
import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export interface JwtPayload {
  userId: string;
  email:  string;
  role:   'ADMIN' | 'LAB_INCHARGE' | 'STUDENT';
  name:   string;
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  } as jwt.SignOptions);
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, env.JWT_SECRET) as JwtPayload;
}
```

### File to Modify: `server/src/middleware/auth.ts`

Replace with:
```typescript
import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/jwt';
import { db } from '../config/db';
import { fail } from '../utils/response';

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) { fail(res, 401, 'No token provided'); return; }

  const token = header.split(' ')[1];
  try {
    const payload = verifyToken(token);

    // Look up user in the correct table based on role
    let user = null;
    if (payload.role === 'ADMIN') {
      user = await db.admin.findUnique({ where: { id: payload.userId } });
    } else if (payload.role === 'LAB_INCHARGE') {
      user = await db.labIncharge.findUnique({ where: { id: payload.userId } });
    } else if (payload.role === 'STUDENT') {
      user = await db.student.findUnique({ where: { id: payload.userId } });
    }

    if (!user || !user.isActive) { fail(res, 401, 'User not found or inactive'); return; }

    req.user = { id: user.id, name: user.name, email: user.email || '', role: payload.role };
    next();
  } catch {
    fail(res, 401, 'Invalid or expired token');
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (req.user?.role !== 'ADMIN') { fail(res, 403, 'Admin access required'); return; }
  next();
}

export function requireLabIncharge(req: Request, res: Response, next: NextFunction): void {
  if (!['ADMIN', 'LAB_INCHARGE'].includes(req.user?.role ?? '')) {
    fail(res, 403, 'Lab Incharge access required');
    return;
  }
  next();
}

export function requireStudent(req: Request, res: Response, next: NextFunction): void {
  if (req.user?.role !== 'STUDENT') { fail(res, 403, 'Student access required'); return; }
  next();
}
```

---

## Phase 4 — Backend API Routes (MODIFY EXISTING)

**Status:** MODIFY — add new routes, update existing ones

### WHY: New portals need new endpoints. Students need their own history
endpoint. Lab incharge needs a scan endpoint. Admin needs to manage
students and incharges separately.

### New Routes to Add:

Create these NEW files in `server/src/routes/`:

```
server/src/routes/
├── auth.ts           ← MODIFY: handle all 3 role logins
├── students.ts       ← NEW: student CRUD + RFID assign
├── incharges.ts      ← NEW: lab incharge CRUD
├── scan.ts           ← NEW: RFID scan session endpoint
└── myHistory.ts      ← NEW: student's own usage history
```

### Updated Route Table:

| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/login` | All | Login for all roles (role in body) |
| GET | `/api/auth/me` | All | Get current user info |
| POST | `/api/scan/start` | LAB_INCHARGE | Start scan: student card + bottle tag |
| POST | `/api/scan/complete` | LAB_INCHARGE | Complete return: bottle tag + weight |
| GET | `/api/inventory` | ADMIN, LAB_INCHARGE | List all chemicals |
| POST | `/api/inventory` | ADMIN | Add new chemical bottle |
| PATCH | `/api/inventory/:id` | ADMIN, LAB_INCHARGE | Update bottle/stock |
| DELETE | `/api/inventory/:id` | ADMIN | Deactivate bottle |
| GET | `/api/logs` | ADMIN, LAB_INCHARGE | All transaction history |
| GET | `/api/logs/export` | ADMIN | Download CSV |
| GET | `/api/alerts` | ADMIN, LAB_INCHARGE | View alerts |
| PATCH | `/api/alerts/:id/resolve` | ADMIN | Resolve alert |
| GET | `/api/students` | ADMIN | List all students |
| POST | `/api/students` | ADMIN | Add student |
| PATCH | `/api/students/:id` | ADMIN | Edit student |
| PATCH | `/api/students/:id/rfid` | ADMIN | Assign RFID card |
| DELETE | `/api/students/:id` | ADMIN | Deactivate student |
| GET | `/api/students/:id/history` | ADMIN | One student's full history |
| GET | `/api/incharges` | ADMIN | List lab incharges |
| POST | `/api/incharges` | ADMIN | Add lab incharge |
| PATCH | `/api/incharges/:id` | ADMIN | Edit incharge |
| DELETE | `/api/incharges/:id` | ADMIN | Deactivate incharge |
| GET | `/api/my/history` | STUDENT | Own usage history |
| GET | `/api/my/profile` | STUDENT | Own profile info |
| GET | `/api/settings` | ADMIN | Get settings |
| PATCH | `/api/settings` | ADMIN | Update settings |

### File to Modify: `server/src/routes/auth.ts`

The login route must now check which table to look in based on the `role` field
sent in the request body:

```typescript
import { Router } from 'express';
import { db } from '../config/db';
import { verifyPassword } from '../utils/password';
import { signToken } from '../utils/jwt';
import { ok, fail } from '../utils/response';
import { authenticate } from '../middleware/auth';

const router = Router();

// POST /api/auth/login
// Body: { email, password, role: 'ADMIN' | 'LAB_INCHARGE' | 'STUDENT' }
// For students, they can also login with rollNo instead of email
router.post('/login', async (req, res) => {
  const { email, rollNo, password, role } = req.body;

  if (!role || !password) {
    return fail(res, 400, 'Role and password are required');
  }

  try {
    let user: any = null;

    if (role === 'ADMIN') {
      if (!email) return fail(res, 400, 'Email required for admin login');
      user = await db.admin.findUnique({ where: { email } });
    } else if (role === 'LAB_INCHARGE') {
      if (!email) return fail(res, 400, 'Email required');
      user = await db.labIncharge.findUnique({ where: { email } });
    } else if (role === 'STUDENT') {
      // Students can log in with either rollNo or email
      if (rollNo) {
        user = await db.student.findUnique({ where: { rollNo } });
      } else if (email) {
        user = await db.student.findUnique({ where: { email } });
      } else {
        return fail(res, 400, 'Roll number or email required for student login');
      }
    } else {
      return fail(res, 400, 'Invalid role');
    }

    if (!user || !user.isActive) return fail(res, 401, 'Invalid credentials');

    const valid = await verifyPassword(password, user.password);
    if (!valid) return fail(res, 401, 'Invalid credentials');

    // Update last login
    if (role === 'ADMIN')        await db.admin.update({ where: { id: user.id }, data: { lastLogin: new Date() } });
    if (role === 'LAB_INCHARGE') await db.labIncharge.update({ where: { id: user.id }, data: { lastLogin: new Date() } });
    if (role === 'STUDENT')      await db.student.update({ where: { id: user.id }, data: { lastLogin: new Date() } });

    const token = signToken({ userId: user.id, email: user.email || '', role, name: user.name });

    return ok(res, {
      token,
      user: { id: user.id, name: user.name, email: user.email, role,
              ...(role === 'STUDENT' && { rollNo: user.rollNo, batch: user.batch, department: user.department }) }
    });
  } catch (err) {
    return fail(res, 500, 'Login failed');
  }
});

// GET /api/auth/me
router.get('/me', authenticate, (req, res) => {
  ok(res, req.user);
});

export default router;
```

### New File: `server/src/routes/scan.ts`

```typescript
import { Router } from 'express';
import { db } from '../config/db';
import { authenticate, requireLabIncharge } from '../middleware/auth';
import { ok, fail } from '../utils/response';
import { emitEvent, SOCKET_EVENTS } from '../services/socketService';
import { checkAlerts } from '../services/alertService';

const router = Router();

// POST /api/scan/start
// Called when lab incharge scans student card + bottle tag
// Body: { studentRfid, bottleRfid, initialWeight }
router.post('/start', authenticate, requireLabIncharge, async (req, res) => {
  const { studentRfid, bottleRfid, initialWeight } = req.body;

  if (!studentRfid || !bottleRfid || initialWeight === undefined) {
    return fail(res, 400, 'studentRfid, bottleRfid, and initialWeight are required');
  }

  try {
    // 1. Verify student by RFID
    const student = await db.student.findUnique({ where: { rfidTag: studentRfid } });
    if (!student || !student.isActive) {
      // Unauthorized access alert
      await db.alert.create({ data: {
        type: 'UNAUTHORIZED_ACCESS', severity: 'DANGER',
        message: `Unknown RFID card scanned: ${studentRfid}`,
      }});
      return fail(res, 404, 'Student RFID not recognized');
    }

    // 2. Verify bottle by RFID
    const bottle = await db.bottle.findUnique({ where: { rfidTag: bottleRfid } });
    if (!bottle || !bottle.isActive) {
      return fail(res, 404, 'Chemical bottle RFID not recognized');
    }

    // 3. Update student last scan time
    await db.student.update({
      where: { id: student.id },
      data:  { lastRfidScan: new Date() },
    });

    // 4. Create transaction record (ACTIVE status)
    const transaction = await db.transaction.create({
      data: {
        studentId:     student.id,
        bottleId:      bottle.id,
        labInchargeId: req.user!.id,
        initialWeight,
        status:        'ACTIVE',
      },
      include: {
        student:    { select: { id: true, name: true, rollNo: true, department: true } },
        bottle:     { select: { id: true, chemicalName: true, unit: true, currentQty: true } },
        labIncharge:{ select: { id: true, name: true } },
      },
    });

    // 5. Emit real-time event to dashboard
    emitEvent(SOCKET_EVENTS.NEW_EVENT, transaction);

    return ok(res, { transaction, student, bottle });
  } catch (err) {
    return fail(res, 500, 'Scan failed');
  }
});

// POST /api/scan/complete
// Called when student returns the bottle
// Body: { transactionId, finalWeight, notes?, purpose? }
router.post('/complete', authenticate, requireLabIncharge, async (req, res) => {
  const { transactionId, finalWeight, notes, purpose } = req.body;

  if (!transactionId || finalWeight === undefined) {
    return fail(res, 400, 'transactionId and finalWeight are required');
  }

  try {
    const existing = await db.transaction.findUnique({ where: { id: transactionId } });
    if (!existing) return fail(res, 404, 'Transaction not found');
    if (existing.status !== 'ACTIVE') return fail(res, 400, 'Transaction already completed');

    const quantityUsed = existing.initialWeight - finalWeight;

    // Update transaction
    const transaction = await db.transaction.update({
      where: { id: transactionId },
      data: {
        finalWeight,
        quantityUsed,
        timeReturned: new Date(),
        status:       'RETURNED',
        notes,
        purpose,
      },
      include: {
        student: { select: { id: true, name: true, rollNo: true } },
        bottle:  { select: { id: true, chemicalName: true, unit: true } },
      },
    });

    // Update bottle current quantity
    const updatedBottle = await db.bottle.update({
      where: { id: existing.bottleId },
      data:  { currentQty: { decrement: quantityUsed } },
    });

    // Check for low stock alert
    await checkAlerts(updatedBottle, transaction);

    emitEvent(SOCKET_EVENTS.INVENTORY_UPDATE, updatedBottle);
    emitEvent(SOCKET_EVENTS.NEW_EVENT, transaction);

    return ok(res, { transaction, quantityUsed, remainingQty: updatedBottle.currentQty });
  } catch (err) {
    return fail(res, 500, 'Complete scan failed');
  }
});

export default router;
```

### New File: `server/src/routes/students.ts`

```typescript
import { Router } from 'express';
import { db } from '../config/db';
import { authenticate, requireAdmin } from '../middleware/auth';
import { ok, fail } from '../utils/response';
import { hashPassword } from '../utils/password';

const router = Router();

// GET /api/students — list all students
router.get('/', authenticate, requireAdmin, async (req, res) => {
  const { search, department, batch, isActive } = req.query;

  const students = await db.student.findMany({
    where: {
      isActive:   isActive !== undefined ? isActive === 'true' : undefined,
      department: department as string || undefined,
      batch:      batch as string || undefined,
      OR: search ? [
        { name:   { contains: search as string, mode: 'insensitive' } },
        { rollNo: { contains: search as string, mode: 'insensitive' } },
        { email:  { contains: search as string, mode: 'insensitive' } },
      ] : undefined,
    },
    select: {
      id: true, name: true, rollNo: true, email: true, batch: true,
      department: true, phone: true, rfidTag: true, isActive: true,
      lastLogin: true, lastRfidScan: true, createdAt: true,
      _count: { select: { transactions: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  ok(res, students);
});

// GET /api/students/:id/history — one student's full transaction history
router.get('/:id/history', authenticate, requireAdmin, async (req, res) => {
  const transactions = await db.transaction.findMany({
    where: { studentId: req.params.id },
    include: {
      bottle:      { select: { chemicalName: true, unit: true } },
      labIncharge: { select: { name: true } },
    },
    orderBy: { timeTaken: 'desc' },
  });
  ok(res, transactions);
});

// POST /api/students — create student
router.post('/', authenticate, requireAdmin, async (req, res) => {
  const { name, rollNo, email, password, batch, department, phone } = req.body;
  try {
    const hashed = await hashPassword(password || rollNo); // default password = rollNo
    const student = await db.student.create({
      data: { name, rollNo, email, password: hashed, batch, department, phone },
    });
    const { password: _, ...safe } = student;
    ok(res, safe);
  } catch (err: any) {
    if (err.code === 'P2002') return fail(res, 409, 'Roll number or email already exists');
    fail(res, 500, 'Failed to create student');
  }
});

// PATCH /api/students/:id — update student info
router.patch('/:id', authenticate, requireAdmin, async (req, res) => {
  const { name, email, batch, department, phone, isActive } = req.body;
  try {
    const student = await db.student.update({
      where: { id: req.params.id },
      data:  { name, email, batch, department, phone, isActive },
    });
    const { password: _, ...safe } = student;
    ok(res, safe);
  } catch {
    fail(res, 500, 'Failed to update student');
  }
});

// PATCH /api/students/:id/rfid — assign RFID card to student
router.patch('/:id/rfid', authenticate, requireAdmin, async (req, res) => {
  const { rfidTag } = req.body;
  try {
    const student = await db.student.update({
      where: { id: req.params.id },
      data:  { rfidTag: rfidTag.toUpperCase().trim() },
    });
    ok(res, { id: student.id, rfidTag: student.rfidTag });
  } catch (err: any) {
    if (err.code === 'P2002') return fail(res, 409, 'This RFID tag is already assigned to another student');
    fail(res, 500, 'Failed to assign RFID');
  }
});

// DELETE /api/students/:id — deactivate (soft delete)
router.delete('/:id', authenticate, requireAdmin, async (req, res) => {
  await db.student.update({ where: { id: req.params.id }, data: { isActive: false } });
  ok(res, { message: 'Student deactivated' });
});

export default router;
```

### New File: `server/src/routes/myHistory.ts` (Student self-service)

```typescript
import { Router } from 'express';
import { db } from '../config/db';
import { authenticate, requireStudent } from '../middleware/auth';
import { ok } from '../utils/response';

const router = Router();

// GET /api/my/history — student sees only their own records
router.get('/history', authenticate, requireStudent, async (req, res) => {
  const transactions = await db.transaction.findMany({
    where: { studentId: req.user!.id },
    include: {
      bottle:      { select: { chemicalName: true, unit: true, location: true } },
      labIncharge: { select: { name: true } },
    },
    orderBy: { timeTaken: 'desc' },
    take: 100,
  });
  ok(res, transactions);
});

// GET /api/my/profile
router.get('/profile', authenticate, requireStudent, async (req, res) => {
  const student = await db.student.findUnique({
    where: { id: req.user!.id },
    select: {
      id: true, name: true, rollNo: true, email: true,
      batch: true, department: true, phone: true,
      lastLogin: true, lastRfidScan: true,
      _count: { select: { transactions: true } },
    },
  });
  ok(res, student);
});

export default router;
```

### File to Modify: `server/src/routes/index.ts`

Add the new routes:
```typescript
import { Router } from 'express';
import authRoutes      from './auth';
import eventRoutes     from './events';
import inventoryRoutes from './inventory';
import logRoutes       from './logs';
import alertRoutes     from './alerts';
import studentRoutes   from './students';
import inchargeRoutes  from './incharges';
import scanRoutes      from './scan';
import myHistoryRoutes from './myHistory';
import settingsRoutes  from './settings';

const router = Router();

router.use('/auth',      authRoutes);
router.use('/events',    eventRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/logs',      logRoutes);
router.use('/alerts',    alertRoutes);
router.use('/students',  studentRoutes);
router.use('/incharges', inchargeRoutes);
router.use('/scan',      scanRoutes);
router.use('/my',        myHistoryRoutes);
router.use('/settings',  settingsRoutes);

export default router;
```

---

## Phase 6 — Frontend Foundation (MODIFY EXISTING)

**Status:** MODIFY — update types and routing for three portals

### File to Modify: `client/src/types/index.ts`

Replace with updated types:

```typescript
export type UserRole = 'ADMIN' | 'LAB_INCHARGE' | 'STUDENT';

export interface AuthUser {
  id:         string;
  name:       string;
  email:      string;
  role:       UserRole;
  rollNo?:    string;   // students only
  batch?:     string;   // students only
  department?:string;   // students only
}

export interface Student {
  id:          string;
  name:        string;
  rollNo:      string;
  email:       string | null;
  batch:       string;
  department:  string;
  phone:       string | null;
  rfidTag:     string | null;
  isActive:    boolean;
  lastLogin:   string | null;
  lastRfidScan:string | null;
  createdAt:   string;
  _count?:     { transactions: number };
}

export interface LabIncharge {
  id:         string;
  name:       string;
  email:      string;
  employeeId: string | null;
  department: string | null;
  phone:      string | null;
  isActive:   boolean;
  lastLogin:  string | null;
}

export interface Bottle {
  id:          string;
  rfidTag:     string;
  chemicalName:string;
  description: string | null;
  unit:        string;
  initialQty:  number;
  currentQty:  number;
  lowStockPct: number;
  location:    string | null;
  supplier:    string | null;
  isActive:    boolean;
  qtyLevel:    'full' | 'medium' | 'low';
}

export interface Transaction {
  id:            string;
  studentId:     string;
  bottleId:      string;
  labInchargeId: string;
  initialWeight: number;
  finalWeight:   number | null;
  quantityUsed:  number | null;
  timeTaken:     string;
  timeReturned:  string | null;
  status:        'ACTIVE' | 'RETURNED' | 'OVERDUE';
  notes:         string | null;
  purpose:       string | null;
  student?:      Pick<Student, 'id' | 'name' | 'rollNo' | 'department'>;
  bottle?:       Pick<Bottle, 'id' | 'chemicalName' | 'unit'>;
  labIncharge?:  Pick<LabIncharge, 'id' | 'name'>;
}

export interface Alert {
  id:         string;
  type:       'UNAUTHORIZED_ACCESS' | 'LOW_STOCK' | 'NOT_RETURNED' | 'LEAKAGE' | 'ANOMALY';
  severity:   'INFO' | 'WARNING' | 'DANGER';
  message:    string;
  isResolved: boolean;
  createdAt:  string;
}
```

### File to Modify: `client/src/App.tsx`

Update routes to reflect three portals:

```typescript
// Route structure:
//
// PUBLIC:
//   /login                  → LoginPage
//
// ADMIN routes:
//   /                       → AdminDashboard
//   /inventory              → InventoryPage
//   /inventory/:id          → BottleDetailPage
//   /logs                   → LogsPage
//   /alerts                 → AlertsPage
//   /students               → StudentsPage        ← RENAMED from UsersPage
//   /students/:id           → StudentDetailPage   ← NEW
//   /incharges              → InchargesPage        ← NEW
//   /settings               → SettingsPage
//
// LAB_INCHARGE routes:
//   /                       → LabDashboard         ← NEW (or same Dashboard with less data)
//   /scan                   → ScanSessionPage      ← NEW (main daily tool)
//   /inventory              → InventoryPage        (read + update qty only)
//   /logs                   → LogsPage             (view only)
//
// STUDENT routes:
//   /                       → StudentDashboard     ← NEW
//   /my-history             → MyHistoryPage        ← NEW
//   /my-profile             → MyProfilePage        ← NEW
```

---

## Phase 7 — Authentication (MODIFY EXISTING)

**Status:** MODIFY — login page needs portal selection

### File to Modify: `client/src/pages/LoginPage.tsx`

The login page must let users select which portal they are logging into.

**UI Layout:**
```
┌─────────────────────────────────────────┐
│           🔬 SmartLab System            │
│                                         │
│  Select your portal:                    │
│  ┌──────────┐ ┌──────────┐ ┌─────────┐ │
│  │  Admin   │ │   Lab    │ │ Student │ │
│  │  Portal  │ │Incharge  │ │ Portal  │ │
│  └──────────┘ └──────────┘ └─────────┘ │
│                                         │
│  [Selected: Lab Incharge]               │
│                                         │
│  Email: ___________________________     │
│  Password: ________________________     │
│                                         │
│  [For students: Roll No. instead        │
│   of email if role = STUDENT]           │
│                                         │
│         [ Sign In ]                     │
└─────────────────────────────────────────┘
```

**Key logic:**
- When `STUDENT` is selected, show "Roll Number" field instead of "Email"
- Send `role` in the login request body
- After login, redirect based on role:
  - `ADMIN` → `/` (admin dashboard)
  - `LAB_INCHARGE` → `/scan` (scan session page)
  - `STUDENT` → `/my-history` (own history)

### File to Modify: `client/src/context/AuthContext.tsx`

Store the `role` in context and expose a helper:
```typescript
// Add to context:
const isAdmin      = user?.role === 'ADMIN';
const isLabIncharge= user?.role === 'LAB_INCHARGE';
const isStudent    = user?.role === 'STUDENT';
```

### New File: `client/src/components/layout/Sidebar.tsx` (MODIFY)

Show different nav links based on role:

```
ADMIN sidebar:
  Dashboard · Inventory · Logs · Alerts · Students · Lab Incharges · Settings

LAB INCHARGE sidebar:
  Dashboard · Scan Session · Inventory · Logs · Alerts

STUDENT sidebar:
  My Dashboard · My Usage History · My Profile
```

---

## Phase 8 — Dashboard (MODIFY EXISTING)

**Status:** MODIFY — three different dashboard views per role

### WHY: Admin needs full system stats. Lab incharge needs today's scan
activity. Students need only their own summary.

### File to Modify: `client/src/pages/DashboardPage.tsx`

Make it role-aware:
```typescript
const { user } = useAuth();

if (user?.role === 'ADMIN')        return <AdminDashboard />;
if (user?.role === 'LAB_INCHARGE') return <LabDashboard />;
if (user?.role === 'STUDENT')      return <StudentDashboard />;
```

### Create: `client/src/components/dashboard/AdminDashboard.tsx`

KPI row (4 cards):
- Total Chemicals | Active Students | Open Alerts | Transactions Today

Then: Live Feed + Usage Chart + Active Sessions table (same as original Phase 8)

### Create: `client/src/components/dashboard/LabDashboard.tsx`

KPI row (4 cards):
- Scans Today | Chemicals Out Now | Pending Returns | Alerts

Then:
- **Quick Scan button** → links to `/scan`
- Today's activity table (student name, chemical, time taken, status)

### Create: `client/src/components/dashboard/StudentDashboard.tsx`

- Welcome card: "Hello, [Student Name] | [Roll No] | [Department]"
- Stats: Total chemicals used | Total quantity | Last visit
- Recent 5 transactions table
- No charts needed — keep it simple

---

## Phase 9 — Inventory Page (MODIFY EXISTING)

**Status:** MINOR MODIFY — lab incharge cannot add/delete, only update qty

### Changes:
- Check `user.role` before showing Add/Delete buttons
- `ADMIN`: can add, edit, delete bottles
- `LAB_INCHARGE`: can only update `currentQty` (manual stock correction)
- `STUDENT`: cannot access inventory page (redirect to `/`)

No new files needed — just add role checks in `InventoryPage.tsx`.

---

## Phase 10 — Logs Page (MODIFY EXISTING)

**Status:** MODIFY — add student name + roll no columns, add incharge column

### Changes to `client/src/components/logs/LogsTable.tsx`:

Updated columns:
| Column | Content |
|--------|---------|
| Student | Name + Roll No |
| Department | Student's department |
| Chemical | Chemical name |
| Taken | Date + time |
| Returned | Date + time or "—" |
| Duration | Time between events |
| Used | Quantity + unit |
| Processed By | Lab Incharge name |
| Status | Active · Returned · Overdue |

### Changes to `client/src/components/logs/LogsFilter.tsx`:

Add filter by:
- Department
- Batch
- Lab Incharge

---

## Phase 11 — Alerts Page — NO CHANGE

The Alerts page works as designed in the original plan.
Only role access changes: `STUDENT` cannot see this page.

---

## Phase 12 — NEW: Students Management Page

**Status:** NEW — replaces the old generic `UsersPage`

### Why: Students have academic-specific fields (rollNo, batch, department)
that need dedicated UI. This replaces the old `UsersPage.tsx`.

### Files to Create:

```
client/src/
├── pages/
│   ├── StudentsPage.tsx          ← NEW (replaces UsersPage.tsx)
│   └── StudentDetailPage.tsx     ← NEW
└── components/
    └── students/
        ├── StudentRow.tsx         ← NEW
        ├── AddStudentModal.tsx    ← NEW
        ├── EditStudentModal.tsx   ← NEW
        └── AssignRfidModal.tsx    ← MOVE from users/
```

### `StudentsPage.tsx` — Table Columns:

| Column | Content |
|--------|---------|
| Avatar | Name initials |
| Name | Full name |
| Roll No | Roll number |
| Batch | Batch year range |
| Department | Department name |
| RFID Card | Assigned / Not Assigned badge |
| Total Uses | Transaction count |
| Last Scan | Last RFID scan time |
| Status | Active / Inactive |
| Actions | Edit · Assign RFID · View History · Deactivate |

### `StudentDetailPage.tsx` — route `/students/:id`

Sections:
1. Student info card (name, roll no, batch, dept, RFID status)
2. Stats (total uses, total quantity used, last visit)
3. Full transaction history table
4. Usage chart — chemicals used most frequently

---

## Phase 13 — NEW: Lab Incharges Management Page

**Status:** NEW

### Files to Create:

```
client/src/
├── pages/
│   └── InchargesPage.tsx         ← NEW
└── components/
    └── incharges/
        ├── InchargeRow.tsx        ← NEW
        ├── AddInchargeModal.tsx   ← NEW
        └── EditInchargeModal.tsx  ← NEW
```

### Table Columns:

| Column | Content |
|--------|---------|
| Name | Full name |
| Email | Email address |
| Employee ID | Staff ID |
| Department | Department |
| Transactions | Count of processed transactions |
| Status | Active / Inactive |
| Actions | Edit · Deactivate |

---

## Phase 14 — NEW: Scan Session Page

**Status:** NEW — most important new page for Lab Incharge

### WHY: This is the main tool the lab incharge uses every day.
It provides a step-by-step interface to scan student card, scan bottle,
record weight, and complete the transaction.

### Files to Create:

```
client/src/
├── pages/
│   └── ScanSessionPage.tsx           ← NEW
└── components/
    └── scan/
        ├── ScanStep.tsx               ← Step indicator (1, 2, 3, 4)
        ├── StudentCard.tsx            ← Displays student info after scan
        ├── BottleCard.tsx             ← Displays bottle info after scan
        └── WeightDisplay.tsx          ← Shows weight reading from load cell
```

### ScanSessionPage — Step-by-Step UI:

```
Step 1: Scan Student RFID Card
┌─────────────────────────────────┐
│  📡 Waiting for student card... │
│  [Enter RFID manually] _______  │
│                  [Scan]         │
└─────────────────────────────────┘
         ↓ after successful scan
Step 2: Student Identified
┌─────────────────────────────────┐
│  ✅ Student Found               │
│  Name:       Ali Hassan         │
│  Roll No:    21-CS-45           │
│  Department: Computer Science   │
│  Batch:      2021-2025          │
└─────────────────────────────────┘

Step 3: Scan Chemical Bottle RFID Tag
┌─────────────────────────────────┐
│  📡 Scan the chemical bottle... │
│  [Enter RFID manually] _______  │
└─────────────────────────────────┘
         ↓ after scan
Step 4: Bottle + Weight Confirmed
┌─────────────────────────────────┐
│  Chemical:  Hydrochloric Acid   │
│  Location:  Shelf B-3           │
│  Current Stock: 850 ml          │
│  Initial Weight: [reading] g    │
│  Purpose: ___________________   │
│                                 │
│         [ Confirm & Record ]    │
└─────────────────────────────────┘
```

**Return flow** (when student brings bottle back):
```
Step 1: Scan Student Card (same)
Step 2: Select open transaction from list
Step 3: Scan bottle again
Step 4: Final weight recorded → quantity used calculated → displayed
         [ Confirm Return ]
```

### Key notes:
- RFID can be scanned via real hardware OR manually typed in the input box
- Weight is either sent from ESP32 via MQTT/Socket.io OR manually entered
- All validation is done on the backend (`POST /api/scan/start`)

---

## Phase 15 — NEW: Student Portal Pages

**Status:** NEW — students have their own read-only portal

### Files to Create:

```
client/src/
└── pages/
    ├── MyHistoryPage.tsx    ← student's own transaction list
    └── MyProfilePage.tsx    ← student's own profile info
```

### `MyHistoryPage.tsx`

- Fetches from `GET /api/my/history`
- Shows table of own transactions only
- Columns: Chemical · Quantity Used · Purpose · Date Taken · Date Returned · Status
- Filter by: date range, chemical name, status
- No edit/delete buttons — read only

### `MyProfilePage.tsx`

- Fetches from `GET /api/my/profile`
- Shows: name, roll no, batch, department, RFID status
- Shows summary: total chemicals used, total transactions

---

## Phase 16 — Bottle Detail Page — MINOR CHANGE

**Status:** MINOR MODIFY

### Change in `client/src/pages/BottleDetailPage.tsx`:

Transaction history table now includes:
- Student Name + Roll No (instead of just "User")
- Lab Incharge who processed it
- Purpose of use

---

## Phase 17 — Settings Page — MINOR CHANGE

**Status:** MINOR MODIFY

Add one new section to `SettingsPage.tsx`:

**Portal Access section:**
- Default password policy for new students (e.g. default = roll number)
- Session timeout duration per role
- Whether students can log in with email or roll number only

---

## Phase 18 — AI Analytics — NO CHANGE

No changes needed. The analytics service works on transaction data
which still exists in the same format.

---

## Phase 19 — Testing

**Status:** UPDATE test files for new models

### Files to Update/Create:

```
server/src/__tests__/
├── auth.test.ts          ← test all 3 role logins
├── scan.test.ts          ← NEW: test scan/start and scan/complete
├── students.test.ts      ← NEW: test student CRUD + RFID assign
└── alertService.test.ts  ← no change needed
```

---

## Phase 20 — Docker & Deployment — NO CHANGE

Docker configuration remains the same as original Phase 17.

---

## Complete Updated File Tree

```
smart-lab-tracker/
│
├── .gitignore
├── docker-compose.yml
│
├── mosquitto/config/
│   ├── mosquitto.conf
│   └── acl.conf
│
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env / .env.example
│   ├── prisma/
│   │   ├── schema.prisma          ← MODIFIED
│   │   └── seed.ts                ← MODIFIED
│   └── src/
│       ├── index.ts
│       ├── config/
│       │   ├── db.ts
│       │   ├── mqtt.ts
│       │   └── env.ts
│       ├── middleware/
│       │   ├── auth.ts            ← MODIFIED
│       │   ├── validate.ts
│       │   ├── errorHandler.ts
│       │   └── rateLimiter.ts
│       ├── routes/
│       │   ├── index.ts           ← MODIFIED
│       │   ├── auth.ts            ← MODIFIED
│       │   ├── events.ts
│       │   ├── scan.ts            ← NEW
│       │   ├── inventory.ts
│       │   ├── logs.ts
│       │   ├── alerts.ts
│       │   ├── students.ts        ← NEW
│       │   ├── incharges.ts       ← NEW
│       │   ├── myHistory.ts       ← NEW
│       │   └── settings.ts
│       ├── schemas/
│       │   ├── auth.schema.ts     ← MODIFIED
│       │   ├── event.schema.ts
│       │   ├── scan.schema.ts     ← NEW
│       │   ├── bottle.schema.ts
│       │   ├── student.schema.ts  ← NEW (replaces user.schema.ts)
│       │   └── settings.schema.ts
│       ├── services/
│       │   ├── socketService.ts
│       │   ├── mqttService.ts
│       │   └── alertService.ts
│       ├── types/
│       │   ├── express.d.ts       ← MODIFIED
│       │   └── index.ts
│       └── utils/
│           ├── jwt.ts             ← MODIFIED
│           ├── password.ts
│           └── response.ts
│
├── client/
│   ├── package.json
│   ├── tsconfig.json
│   ├── tailwind.config.js
│   ├── .env / .env.example
│   └── src/
│       ├── main.tsx
│       ├── App.tsx                ← MODIFIED
│       ├── index.css
│       ├── types/
│       │   └── index.ts           ← MODIFIED
│       ├── context/
│       │   ├── AuthContext.tsx    ← MODIFIED
│       │   └── SocketContext.tsx
│       ├── services/
│       │   └── api.ts
│       ├── hooks/
│       │   ├── useAuth.ts
│       │   ├── useSocket.ts
│       │   └── useAlerts.ts
│       ├── pages/
│       │   ├── LoginPage.tsx      ← MODIFIED
│       │   ├── DashboardPage.tsx  ← MODIFIED
│       │   ├── InventoryPage.tsx  ← MINOR MODIFY
│       │   ├── BottleDetailPage.tsx ← MINOR MODIFY
│       │   ├── LogsPage.tsx       ← MODIFIED
│       │   ├── AlertsPage.tsx
│       │   ├── StudentsPage.tsx   ← NEW (replaces UsersPage)
│       │   ├── StudentDetailPage.tsx ← NEW
│       │   ├── InchargesPage.tsx  ← NEW
│       │   ├── ScanSessionPage.tsx ← NEW
│       │   ├── MyHistoryPage.tsx  ← NEW
│       │   ├── MyProfilePage.tsx  ← NEW
│       │   └── SettingsPage.tsx   ← MINOR MODIFY
│       └── components/
│           ├── layout/
│           │   ├── Sidebar.tsx    ← MODIFIED
│           │   ├── Topbar.tsx
│           │   └── PageShell.tsx
│           ├── ui/
│           │   ├── Button.tsx · Badge.tsx · Card.tsx
│           │   ├── StatCard.tsx · QuantityBar.tsx · Table.tsx
│           │   ├── Modal.tsx · Spinner.tsx · EmptyState.tsx · Input.tsx
│           ├── dashboard/
│           │   ├── AdminDashboard.tsx   ← NEW
│           │   ├── LabDashboard.tsx     ← NEW
│           │   ├── StudentDashboard.tsx ← NEW
│           │   ├── LiveFeed.tsx
│           │   ├── UsageChart.tsx
│           │   └── ActiveSessions.tsx
│           ├── scan/
│           │   ├── ScanStep.tsx         ← NEW
│           │   ├── StudentCard.tsx      ← NEW
│           │   ├── BottleCard.tsx       ← NEW
│           │   └── WeightDisplay.tsx    ← NEW
│           ├── students/
│           │   ├── StudentRow.tsx       ← NEW
│           │   ├── AddStudentModal.tsx  ← NEW
│           │   ├── EditStudentModal.tsx ← NEW
│           │   └── AssignRfidModal.tsx  ← MOVED
│           ├── incharges/
│           │   ├── InchargeRow.tsx      ← NEW
│           │   ├── AddInchargeModal.tsx ← NEW
│           │   └── EditInchargeModal.tsx ← NEW
│           ├── inventory/ (no change)
│           ├── logs/      (minor change)
│           ├── alerts/    (no change)
│           └── bottles/   (minor change)
│
└── analytics/ (no change)
```

---

## Updated Phase Checklist

> Phases 0–8 are already complete. Start from where modifications begin.

| # | Phase | Status | Priority | Files Affected |
|---|-------|--------|----------|---------------|
| 0–8 | Already done | ✅ Complete | — | — |
| 2 | DB Schema update | 🔄 MODIFY | **High — do first** | `schema.prisma`, `seed.ts` |
| 3 | Backend core update | 🔄 MODIFY | **High** | `auth.ts` middleware, `jwt.ts`, `express.d.ts` |
| 4 | API routes update | 🔄 MODIFY | **High** | `auth.ts` route, + 4 new route files |
| 6 | Frontend types | 🔄 MODIFY | **High** | `types/index.ts`, `App.tsx` |
| 7 | Login page | 🔄 MODIFY | **High** | `LoginPage.tsx`, `AuthContext.tsx` |
| 8 | Dashboard | 🔄 MODIFY | Medium | `DashboardPage.tsx` + 3 new dashboard components |
| 9 | Inventory | 🔄 Minor | Low | `InventoryPage.tsx` |
| 10 | Logs | 🔄 MODIFY | Medium | `LogsTable.tsx`, `LogsFilter.tsx` |
| 11 | Alerts | ✅ No change | — | — |
| 12 | Students page | ➕ NEW | Medium | 4 new files |
| 13 | Incharges page | ➕ NEW | Medium | 3 new files |
| 14 | Scan Session | ➕ NEW | **High** | 5 new files |
| 15 | Student portal | ➕ NEW | Medium | 2 new pages |
| 16 | Bottle detail | 🔄 Minor | Low | `BottleDetailPage.tsx` |
| 17 | Settings | 🔄 Minor | Low | `SettingsPage.tsx` |
| 18 | AI Analytics | ✅ No change | — | — |
| 19 | Testing | 🔄 UPDATE | Low | 3 updated test files |
| 20 | Docker | ✅ No change | — | — |

### Recommended Implementation Order:
```
Step A: Update DB schema → run migration → update seed
Step B: Update backend auth middleware + JWT utils
Step C: Update auth route + add scan/students/incharges/myHistory routes
Step D: Update frontend types + App.tsx routing
Step E: Update LoginPage (portal selection)
Step F: Update Sidebar (role-aware nav)
Step G: Build ScanSessionPage (most important new feature)
Step H: Build StudentsPage + StudentDetailPage
Step I: Build InchargesPage
Step J: Build Student portal pages (MyHistory, MyProfile)
Step K: Update Dashboard for 3 roles
Step L: Minor updates to Logs, Inventory, BottleDetail
```

---

*Updated for Smart Chemical Laboratory Management System v2.0*
*New features: Three portals (Admin / Lab Incharge / Student) · RFID scan workflow · Load cell integration · Role-based access control*
*Stack: React + TypeScript + Tailwind · Node + Express + TypeScript · PostgreSQL · Prisma · MQTT · Socket.io*
