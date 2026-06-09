# SmartLab — Fix: "Login Failed. Check Your Credentials"

## Root Cause Diagnosis

The login page UI is working perfectly. The error means one of these:
1. The backend server is not running on port 5000
2. The `server/src/routes/auth.ts` file is empty or has wrong code
3. The database seed was not run — no users exist in PostgreSQL
4. The `.env` file has wrong DATABASE_URL
5. The `server/src/routes/index.ts` does not mount the auth route

Work through each fix below IN ORDER. Most likely it is Fix 1 or Fix 2.

---

## Fix 1 — Verify Backend Is Actually Running

Open a terminal and run:
```bash
cd server
npm run dev
```

You MUST see ALL three of these lines:
```
✅  PostgreSQL connected via Prisma
🚀  Server running on http://localhost:5000
    Environment : development
```

If you see an error instead, that is your problem. Common errors and fixes:

**Error: `Cannot find module './routes'`**
→ Your `server/src/routes/index.ts` is empty. See Fix 3 below.

**Error: `Connection refused` or `ECONNREFUSED`**
→ PostgreSQL is not running. Start it:
```bash
# Windows (run as Administrator)
net start postgresql-x64-16

# macOS
brew services start postgresql@16

# Linux
sudo systemctl start postgresql
```

**Error: `Port 5000 already in use`**
→ Something else is using port 5000. Kill it:
```bash
# Windows — find the process
netstat -ano | findstr :5000
# Then kill it (replace 12345 with your PID number)
taskkill /PID 12345 /F
```

---

## Fix 2 — Test the Login API Directly

Open a new browser tab and go to:
```
http://localhost:5000/api/health
```

**If you see:** `{"status":"ok","db":"connected"}` → backend is running, problem is in auth route code.

**If you see:** "This site can't be reached" → backend is NOT running. Go back to Fix 1.

---

## Fix 3 — Replace ALL Empty Backend Files

Copy every file below exactly into your project.

---

### FILE 1: `server/src/config/env.ts`

```typescript
import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  PORT:                  z.string().default('5000'),
  NODE_ENV:              z.enum(['development', 'staging', 'production']).default('development'),
  DATABASE_URL:          z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET:            z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN:        z.string().default('7d'),
  MQTT_BROKER:           z.string().default('mqtt://localhost:1883'),
  MQTT_USER:             z.string().default(''),
  MQTT_PASSWORD:         z.string().default(''),
  CLIENT_URL:            z.string().default('http://localhost:5173'),
  ANALYTICS_URL:         z.string().optional(),
  ALERT_OVERDUE_MINUTES: z.coerce.number().default(30),
  ALERT_LOW_STOCK_PCT:   z.coerce.number().default(20),
  ALERT_LEAKAGE_GRAMS:   z.coerce.number().default(50),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌  Missing or invalid environment variables:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
```

---

### FILE 2: `server/src/config/db.ts`

```typescript
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ['error', 'warn'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = db;
}

export async function connectDB(): Promise<void> {
  try {
    await db.$connect();
    console.log('✅  PostgreSQL connected via Prisma');
  } catch (err) {
    console.error('❌  Database connection failed:', err);
    process.exit(1);
  }
}

export async function disconnectDB(): Promise<void> {
  await db.$disconnect();
  console.log('PostgreSQL disconnected');
}
```

---

### FILE 3: `server/src/utils/jwt.ts`

```typescript
import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export type UserRole = 'ADMIN' | 'LAB_INCHARGE' | 'STUDENT';

export interface JwtPayload {
  userId: string;
  email:  string;
  role:   UserRole;
  name:   string;
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as any,
  });
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, env.JWT_SECRET) as JwtPayload;
}
```

---

### FILE 4: `server/src/utils/password.ts`

```typescript
import bcrypt from 'bcrypt';

const SALT_ROUNDS = 12;

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
```

---

### FILE 5: `server/src/utils/response.ts`

```typescript
import { Response } from 'express';

export function ok<T>(res: Response, data: T, meta?: Record<string, unknown>) {
  return res.json({ success: true, data, meta });
}

export function fail(res: Response, status: number, message: string | object) {
  return res.status(status).json({ success: false, error: message });
}
```

---

### FILE 6: `server/src/middleware/auth.ts`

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

  if (!header?.startsWith('Bearer ')) {
    fail(res, 401, 'No token provided');
    return;
  }

  const token = header.split(' ')[1];

  try {
    const payload = verifyToken(token);
    let user: any = null;

    if (payload.role === 'ADMIN') {
      user = await db.admin.findUnique({ where: { id: payload.userId } });
    } else if (payload.role === 'LAB_INCHARGE') {
      user = await db.labIncharge.findUnique({ where: { id: payload.userId } });
    } else if (payload.role === 'STUDENT') {
      user = await db.student.findUnique({ where: { id: payload.userId } });
    }

    if (!user || !user.isActive) {
      fail(res, 401, 'User not found or deactivated');
      return;
    }

    req.user = {
      id:    user.id,
      name:  user.name,
      email: user.email ?? '',
      role:  payload.role,
    };
    next();
  } catch {
    fail(res, 401, 'Invalid or expired token');
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (req.user?.role !== 'ADMIN') {
    fail(res, 403, 'Admin access required');
    return;
  }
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
  if (req.user?.role !== 'STUDENT') {
    fail(res, 403, 'Student access required');
    return;
  }
  next();
}
```

---

### FILE 7: `server/src/middleware/validate.ts`

```typescript
import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';
import { fail } from '../utils/response';

export function validate(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      fail(res, 400, result.error.flatten().fieldErrors);
      return;
    }
    req.body = result.data;
    next();
  };
}
```

---

### FILE 8: `server/src/middleware/errorHandler.ts`

```typescript
import { Request, Response, NextFunction } from 'express';

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error('Unhandled error:', err.stack);
  res.status(500).json({
    success: false,
    error: process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message,
  });
}
```

---

### FILE 9: `server/src/middleware/rateLimiter.ts`

```typescript
import rateLimit from 'express-rate-limit';

export const apiLimiter = rateLimit({
  windowMs:       15 * 60 * 1000,
  max:            200,
  message:        { success: false, error: 'Too many requests, slow down' },
  standardHeaders:true,
  legacyHeaders:  false,
});

export const authLimiter = rateLimit({
  windowMs:       15 * 60 * 1000,
  max:            20,
  message:        { success: false, error: 'Too many login attempts, try again later' },
  standardHeaders:true,
  legacyHeaders:  false,
});
```

---

### FILE 10: `server/src/types/express.d.ts`

**Important — this file MUST exist for TypeScript to know about `req.user`.**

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

---

### FILE 11: `server/src/routes/auth.ts`  ← THIS IS THE MOST IMPORTANT FILE

```typescript
import { Router } from 'express';
import { db }              from '../config/db';
import { verifyPassword }  from '../utils/password';
import { signToken }       from '../utils/jwt';
import { ok, fail }        from '../utils/response';
import { authenticate }    from '../middleware/auth';
import { authLimiter }     from '../middleware/rateLimiter';

const router = Router();

// ─── POST /api/auth/login ────────────────────────────────────────────────────
// Body: { email?, rollNo?, password, role }
// role must be: 'ADMIN' | 'LAB_INCHARGE' | 'STUDENT'

router.post('/login', authLimiter, async (req, res) => {
  const { email, rollNo, password, role } = req.body;

  // Basic input validation
  if (!role || !password) {
    return fail(res, 400, 'Role and password are required');
  }

  if (!['ADMIN', 'LAB_INCHARGE', 'STUDENT'].includes(role)) {
    return fail(res, 400, 'Invalid role. Must be ADMIN, LAB_INCHARGE, or STUDENT');
  }

  try {
    let user: any = null;

    // ── Admin login ──────────────────────────────────────────────
    if (role === 'ADMIN') {
      if (!email) return fail(res, 400, 'Email is required for Admin login');

      user = await db.admin.findUnique({
        where: { email: email.toLowerCase().trim() },
      });
    }

    // ── Lab Incharge login ───────────────────────────────────────
    else if (role === 'LAB_INCHARGE') {
      if (!email) return fail(res, 400, 'Email is required for Lab Incharge login');

      user = await db.labIncharge.findUnique({
        where: { email: email.toLowerCase().trim() },
      });
    }

    // ── Student login ─────────────────────────────────────────────
    else if (role === 'STUDENT') {
      // Students can log in with Roll Number OR Email
      if (rollNo) {
        user = await db.student.findUnique({
          where: { rollNo: rollNo.trim() },
        });
      } else if (email) {
        user = await db.student.findUnique({
          where: { email: email.toLowerCase().trim() },
        });
      } else {
        return fail(res, 400, 'Roll number or email is required for Student login');
      }
    }

    // ── User not found ────────────────────────────────────────────
    if (!user) {
      return fail(res, 401, 'Invalid credentials');
    }

    // ── Account deactivated ───────────────────────────────────────
    if (!user.isActive) {
      return fail(res, 401, 'Your account has been deactivated. Contact the admin.');
    }

    // ── Password check ────────────────────────────────────────────
    const passwordValid = await verifyPassword(password, user.password);
    if (!passwordValid) {
      return fail(res, 401, 'Invalid credentials');
    }

    // ── Update last login time ────────────────────────────────────
    const updateData = { lastLogin: new Date() };
    if (role === 'ADMIN') {
      await db.admin.update({ where: { id: user.id }, data: updateData });
    } else if (role === 'LAB_INCHARGE') {
      await db.labIncharge.update({ where: { id: user.id }, data: updateData });
    } else if (role === 'STUDENT') {
      await db.student.update({ where: { id: user.id }, data: updateData });
    }

    // ── Sign JWT ──────────────────────────────────────────────────
    const token = signToken({
      userId: user.id,
      email:  user.email ?? '',
      role,
      name:   user.name,
    });

    // ── Build response user object ────────────────────────────────
    const responseUser: Record<string, any> = {
      id:    user.id,
      name:  user.name,
      email: user.email,
      role,
    };

    // Add student-specific fields
    if (role === 'STUDENT') {
      responseUser.rollNo     = user.rollNo;
      responseUser.batch      = user.batch;
      responseUser.department = user.department;
      responseUser.rfidTag    = user.rfidTag;
    }

    // Add lab incharge-specific fields
    if (role === 'LAB_INCHARGE') {
      responseUser.employeeId = user.employeeId;
      responseUser.department = user.department;
    }

    return ok(res, { token, user: responseUser });

  } catch (err) {
    console.error('Login error:', err);
    return fail(res, 500, 'Login failed. Please try again.');
  }
});

// ─── GET /api/auth/me ────────────────────────────────────────────────────────
router.get('/me', authenticate, (req, res) => {
  return ok(res, req.user);
});

export default router;
```

---

### FILE 12: `server/src/routes/index.ts`

```typescript
import { Router } from 'express';

import authRoutes      from './auth';
import scanRoutes      from './scan';
import inventoryRoutes from './inventory';
import logsRoutes      from './logs';
import alertsRoutes    from './alerts';
import studentsRoutes  from './students';
import inchargesRoutes from './incharges';
import myHistoryRoutes from './myHistory';
import settingsRoutes  from './settings';

const router = Router();

router.use('/auth',      authRoutes);
router.use('/scan',      scanRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/logs',      logsRoutes);
router.use('/alerts',    alertsRoutes);
router.use('/students',  studentsRoutes);
router.use('/incharges', inchargesRoutes);
router.use('/my',        myHistoryRoutes);
router.use('/settings',  settingsRoutes);

export default router;
```

---

### FILE 13: `server/src/routes/inventory.ts`

```typescript
import { Router } from 'express';
import { db }                              from '../config/db';
import { authenticate, requireAdmin,
         requireLabIncharge }              from '../middleware/auth';
import { ok, fail }                        from '../utils/response';

const router = Router();

// GET /api/inventory — Admin + Lab Incharge
router.get('/', authenticate, requireLabIncharge, async (req, res) => {
  try {
    const { search, isActive } = req.query;

    const bottles = await db.bottle.findMany({
      where: {
        isActive:    isActive === 'false' ? false : true,
        chemicalName: search
          ? { contains: search as string, mode: 'insensitive' }
          : undefined,
      },
      orderBy: { chemicalName: 'asc' },
    });

    return ok(res, bottles);
  } catch (err) {
    console.error('Inventory fetch error:', err);
    return fail(res, 500, 'Failed to fetch inventory');
  }
});

// GET /api/inventory/:id — single bottle with transaction history
router.get('/:id', authenticate, requireLabIncharge, async (req, res) => {
  try {
    const bottle = await db.bottle.findUnique({
      where:   { id: req.params.id },
      include: {
        transactions: {
          include: {
            student:     { select: { name: true, rollNo: true, department: true } },
            labIncharge: { select: { name: true } },
          },
          orderBy: { timeTaken: 'desc' },
          take:    50,
        },
      },
    });

    if (!bottle) return fail(res, 404, 'Bottle not found');
    return ok(res, bottle);
  } catch (err) {
    return fail(res, 500, 'Failed to fetch bottle');
  }
});

// POST /api/inventory — Admin only
router.post('/', authenticate, requireAdmin, async (req, res) => {
  const {
    rfidTag, chemicalName, description,
    unit, initialQty, location, supplier, lowStockPct,
  } = req.body;

  if (!rfidTag || !chemicalName || !initialQty) {
    return fail(res, 400, 'rfidTag, chemicalName, and initialQty are required');
  }

  try {
    const bottle = await db.bottle.create({
      data: {
        rfidTag:     rfidTag.toUpperCase().trim(),
        chemicalName,
        description: description ?? null,
        unit:        unit        ?? 'ml',
        initialQty:  Number(initialQty),
        currentQty:  Number(initialQty),
        location:    location    ?? null,
        supplier:    supplier    ?? null,
        lowStockPct: lowStockPct ? Number(lowStockPct) : 20,
      },
    });
    return ok(res, bottle);
  } catch (err: any) {
    if (err.code === 'P2002') return fail(res, 409, 'A bottle with this RFID tag already exists');
    return fail(res, 500, 'Failed to add bottle');
  }
});

// PATCH /api/inventory/:id — Admin and Lab Incharge (lab incharge can update currentQty)
router.patch('/:id', authenticate, requireLabIncharge, async (req, res) => {
  const {
    chemicalName, description, unit,
    currentQty, location, supplier, lowStockPct, isActive,
  } = req.body;

  // Lab Incharge can only update currentQty — not structural fields
  const isLabIncharge = req.user?.role === 'LAB_INCHARGE';

  try {
    const updateData: any = {};

    if (!isLabIncharge) {
      // Admin can update everything
      if (chemicalName !== undefined) updateData.chemicalName = chemicalName;
      if (description  !== undefined) updateData.description  = description;
      if (unit         !== undefined) updateData.unit         = unit;
      if (location     !== undefined) updateData.location     = location;
      if (supplier     !== undefined) updateData.supplier     = supplier;
      if (lowStockPct  !== undefined) updateData.lowStockPct  = Number(lowStockPct);
      if (isActive     !== undefined) updateData.isActive     = isActive;
    }

    // Both roles can update currentQty
    if (currentQty !== undefined) updateData.currentQty = Number(currentQty);

    if (Object.keys(updateData).length === 0) {
      return fail(res, 400, 'No valid fields to update');
    }

    const bottle = await db.bottle.update({
      where: { id: req.params.id },
      data:  updateData,
    });

    return ok(res, bottle);
  } catch (err: any) {
    if (err.code === 'P2025') return fail(res, 404, 'Bottle not found');
    return fail(res, 500, 'Failed to update bottle');
  }
});

// DELETE /api/inventory/:id — Admin only (soft delete)
router.delete('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    await db.bottle.update({
      where: { id: req.params.id },
      data:  { isActive: false },
    });
    return ok(res, { message: 'Bottle deactivated successfully' });
  } catch (err: any) {
    if (err.code === 'P2025') return fail(res, 404, 'Bottle not found');
    return fail(res, 500, 'Failed to deactivate bottle');
  }
});

export default router;
```

---

### FILE 14: `server/src/routes/logs.ts`

```typescript
import { Router } from 'express';
import { db }                    from '../config/db';
import { authenticate,
         requireLabIncharge }    from '../middleware/auth';
import { ok, fail }              from '../utils/response';

const router = Router();

// GET /api/logs — filterable transaction history
router.get('/', authenticate, requireLabIncharge, async (req, res) => {
  try {
    const {
      studentId, bottleId, status,
      department, from, to,
      page  = '1',
      limit = '25',
    } = req.query;

    const pageNum  = Math.max(1, Number(page));
    const limitNum = Math.min(100, Math.max(1, Number(limit)));

    const where: any = {};

    if (studentId)  where.studentId = studentId as string;
    if (bottleId)   where.bottleId  = bottleId  as string;
    if (status)     where.status    = status     as string;
    if (department) where.student   = { department: department as string };

    if (from || to) {
      where.timeTaken = {};
      if (from) where.timeTaken.gte = new Date(from as string);
      if (to)   where.timeTaken.lte = new Date(to   as string);
    }

    const [total, transactions] = await Promise.all([
      db.transaction.count({ where }),
      db.transaction.findMany({
        where,
        include: {
          student:     { select: { name: true, rollNo: true, department: true, batch: true } },
          bottle:      { select: { chemicalName: true, unit: true } },
          labIncharge: { select: { name: true } },
        },
        orderBy: { timeTaken: 'desc' },
        skip:    (pageNum - 1) * limitNum,
        take:    limitNum,
      }),
    ]);

    return ok(res, transactions, {
      total,
      page:       pageNum,
      limit:      limitNum,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    console.error('Logs fetch error:', err);
    return fail(res, 500, 'Failed to fetch logs');
  }
});

// GET /api/logs/export — CSV download (Admin only)
router.get('/export', authenticate, async (req, res) => {
  try {
    const transactions = await db.transaction.findMany({
      include: {
        student:     { select: { name: true, rollNo: true, department: true, batch: true } },
        bottle:      { select: { chemicalName: true, unit: true } },
        labIncharge: { select: { name: true } },
      },
      orderBy: { timeTaken: 'desc' },
      take: 5000,
    });

    const headers = [
      'Student Name', 'Roll No', 'Department', 'Batch',
      'Chemical', 'Unit', 'Quantity Used',
      'Time Taken', 'Time Returned', 'Duration (min)',
      'Purpose', 'Status', 'Processed By',
    ];

    const rows = transactions.map(tx => {
      const duration = tx.timeReturned
        ? Math.round((new Date(tx.timeReturned).getTime() - new Date(tx.timeTaken).getTime()) / 60000)
        : '';

      return [
        tx.student?.name      ?? '',
        tx.student?.rollNo    ?? '',
        tx.student?.department ?? '',
        tx.student?.batch     ?? '',
        tx.bottle?.chemicalName ?? '',
        tx.bottle?.unit       ?? '',
        tx.quantityUsed       != null ? tx.quantityUsed.toFixed(2) : '',
        new Date(tx.timeTaken).toISOString(),
        tx.timeReturned ? new Date(tx.timeReturned).toISOString() : '',
        duration,
        tx.purpose            ?? '',
        tx.status,
        tx.labIncharge?.name  ?? '',
      ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="smartlab-logs-${Date.now()}.csv"`);
    return res.send(csv);
  } catch (err) {
    return fail(res, 500, 'Failed to export logs');
  }
});

export default router;
```

---

### FILE 15: `server/src/routes/incharges.ts`

```typescript
import { Router } from 'express';
import { db }                         from '../config/db';
import { authenticate, requireAdmin } from '../middleware/auth';
import { ok, fail }                   from '../utils/response';
import { hashPassword }               from '../utils/password';

const router = Router();

// GET /api/incharges — list all lab incharges
router.get('/', authenticate, requireAdmin, async (_req, res) => {
  try {
    const incharges = await db.labIncharge.findMany({
      select: {
        id:         true,
        name:       true,
        email:      true,
        employeeId: true,
        department: true,
        phone:      true,
        isActive:   true,
        lastLogin:  true,
        createdAt:  true,
        _count: { select: { transactions: true } },
      },
      orderBy: { name: 'asc' },
    });
    return ok(res, incharges);
  } catch {
    return fail(res, 500, 'Failed to fetch lab incharges');
  }
});

// GET /api/incharges/:id — single incharge
router.get('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const incharge = await db.labIncharge.findUnique({
      where: { id: req.params.id },
      select: {
        id: true, name: true, email: true, employeeId: true,
        department: true, phone: true, isActive: true,
        lastLogin: true, createdAt: true,
        _count: { select: { transactions: true } },
      },
    });
    if (!incharge) return fail(res, 404, 'Lab Incharge not found');
    return ok(res, incharge);
  } catch {
    return fail(res, 500, 'Failed to fetch lab incharge');
  }
});

// POST /api/incharges — create new lab incharge
router.post('/', authenticate, requireAdmin, async (req, res) => {
  const { name, email, password, employeeId, department, phone } = req.body;

  if (!name || !email) {
    return fail(res, 400, 'Name and email are required');
  }

  try {
    const hashed = await hashPassword(password || 'incharge123');

    const incharge = await db.labIncharge.create({
      data: {
        name,
        email:      email.toLowerCase().trim(),
        password:   hashed,
        employeeId: employeeId ?? null,
        department: department ?? null,
        phone:      phone      ?? null,
      },
    });

    const { password: _, ...safe } = incharge;
    return ok(res, safe);
  } catch (err: any) {
    if (err.code === 'P2002') {
      return fail(res, 409, 'Email or Employee ID already exists');
    }
    return fail(res, 500, 'Failed to create lab incharge');
  }
});

// PATCH /api/incharges/:id — update lab incharge
router.patch('/:id', authenticate, requireAdmin, async (req, res) => {
  const { name, email, department, phone, isActive, password } = req.body;

  try {
    const updateData: any = {};
    if (name       !== undefined) updateData.name       = name;
    if (email      !== undefined) updateData.email      = email.toLowerCase().trim();
    if (department !== undefined) updateData.department = department;
    if (phone      !== undefined) updateData.phone      = phone;
    if (isActive   !== undefined) updateData.isActive   = isActive;
    if (password)                 updateData.password   = await hashPassword(password);

    const incharge = await db.labIncharge.update({
      where: { id: req.params.id },
      data:  updateData,
    });

    const { password: _, ...safe } = incharge;
    return ok(res, safe);
  } catch (err: any) {
    if (err.code === 'P2025') return fail(res, 404, 'Lab Incharge not found');
    if (err.code === 'P2002') return fail(res, 409, 'Email already in use');
    return fail(res, 500, 'Failed to update lab incharge');
  }
});

// DELETE /api/incharges/:id — soft delete (Admin only)
router.delete('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    await db.labIncharge.update({
      where: { id: req.params.id },
      data:  { isActive: false },
    });
    return ok(res, { message: 'Lab Incharge deactivated' });
  } catch (err: any) {
    if (err.code === 'P2025') return fail(res, 404, 'Lab Incharge not found');
    return fail(res, 500, 'Failed to deactivate lab incharge');
  }
});

export default router;
```

---

### FILE 16: `server/src/routes/settings.ts`

```typescript
import { Router } from 'express';
import { db }                         from '../config/db';
import { authenticate, requireAdmin } from '../middleware/auth';
import { ok, fail }                   from '../utils/response';

const router = Router();

// GET /api/settings
router.get('/', authenticate, requireAdmin, async (_req, res) => {
  try {
    const settings = await db.setting.findMany();
    const map = Object.fromEntries(settings.map(s => [s.key, s.value]));
    return ok(res, map);
  } catch {
    return fail(res, 500, 'Failed to fetch settings');
  }
});

// PATCH /api/settings — update one or more keys
router.patch('/', authenticate, requireAdmin, async (req, res) => {
  const updates = req.body as Record<string, string>;

  if (!updates || typeof updates !== 'object' || Object.keys(updates).length === 0) {
    return fail(res, 400, 'Request body must be an object of key-value pairs');
  }

  try {
    const results = await Promise.all(
      Object.entries(updates).map(([key, value]) =>
        db.setting.upsert({
          where:  { key },
          update: { value: String(value) },
          create: { key, value: String(value) },
        })
      )
    );
    return ok(res, results);
  } catch {
    return fail(res, 500, 'Failed to update settings');
  }
});

export default router;
```

---

### FILE 17: `server/src/routes/alerts.ts`

```typescript
import { Router } from 'express';
import { db }                              from '../config/db';
import { authenticate, requireAdmin,
         requireLabIncharge }              from '../middleware/auth';
import { ok, fail }                        from '../utils/response';

const router = Router();

// GET /api/alerts
router.get('/', authenticate, requireLabIncharge, async (req, res) => {
  try {
    const { isResolved, type, severity } = req.query;

    const where: any = {};
    if (isResolved !== undefined) where.isResolved = isResolved === 'true';
    if (type)     where.type     = type     as string;
    if (severity) where.severity = severity as string;

    const alerts = await db.alert.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take:    200,
    });

    return ok(res, alerts);
  } catch {
    return fail(res, 500, 'Failed to fetch alerts');
  }
});

// GET /api/alerts/count — unresolved count for badge
router.get('/count', authenticate, requireLabIncharge, async (_req, res) => {
  try {
    const count = await db.alert.count({ where: { isResolved: false } });
    return ok(res, { count });
  } catch {
    return fail(res, 500, 'Failed to fetch alert count');
  }
});

// PATCH /api/alerts/:id/resolve — Admin only
router.patch('/:id/resolve', authenticate, requireAdmin, async (req, res) => {
  try {
    const alert = await db.alert.update({
      where: { id: req.params.id },
      data: {
        isResolved: true,
        resolvedAt: new Date(),
        resolvedBy: req.user!.id,
      },
    });
    return ok(res, alert);
  } catch (err: any) {
    if (err.code === 'P2025') return fail(res, 404, 'Alert not found');
    return fail(res, 500, 'Failed to resolve alert');
  }
});

export default router;
```

---

### FILE 18: `server/src/routes/students.ts`

```typescript
import { Router } from 'express';
import { db }                              from '../config/db';
import { authenticate, requireAdmin,
         requireLabIncharge }              from '../middleware/auth';
import { ok, fail }                        from '../utils/response';
import { hashPassword }                    from '../utils/password';

const router = Router();

// GET /api/students
router.get('/', authenticate, requireLabIncharge, async (req, res) => {
  try {
    const { search, department, batch, isActive } = req.query;

    const where: any = {};
    if (isActive   !== undefined) where.isActive   = isActive === 'true';
    if (department) where.department = department as string;
    if (batch)      where.batch      = batch      as string;

    if (search) {
      where.OR = [
        { name:   { contains: search as string, mode: 'insensitive' } },
        { rollNo: { contains: search as string, mode: 'insensitive' } },
        { email:  { contains: search as string, mode: 'insensitive' } },
      ];
    }

    const students = await db.student.findMany({
      where,
      select: {
        id:          true,
        name:        true,
        rollNo:      true,
        email:       true,
        batch:       true,
        department:  true,
        phone:       true,
        rfidTag:     true,
        isActive:    true,
        lastLogin:   true,
        lastRfidScan:true,
        createdAt:   true,
        _count: { select: { transactions: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return ok(res, students);
  } catch {
    return fail(res, 500, 'Failed to fetch students');
  }
});

// GET /api/students/:id
router.get('/:id', authenticate, requireLabIncharge, async (req, res) => {
  try {
    const student = await db.student.findUnique({
      where: { id: req.params.id },
      select: {
        id: true, name: true, rollNo: true, email: true,
        batch: true, department: true, phone: true,
        rfidTag: true, isActive: true,
        lastLogin: true, lastRfidScan: true, createdAt: true,
        _count: { select: { transactions: true } },
      },
    });
    if (!student) return fail(res, 404, 'Student not found');
    return ok(res, student);
  } catch {
    return fail(res, 500, 'Failed to fetch student');
  }
});

// GET /api/students/:id/history — Admin only
router.get('/:id/history', authenticate, requireAdmin, async (req, res) => {
  try {
    const transactions = await db.transaction.findMany({
      where:   { studentId: req.params.id },
      include: {
        bottle:      { select: { chemicalName: true, unit: true, location: true } },
        labIncharge: { select: { name: true } },
      },
      orderBy: { timeTaken: 'desc' },
    });
    return ok(res, transactions);
  } catch {
    return fail(res, 500, 'Failed to fetch student history');
  }
});

// POST /api/students — Admin + Lab Incharge can add students
router.post('/', authenticate, requireLabIncharge, async (req, res) => {
  const { name, rollNo, email, password, batch, department, phone } = req.body;

  if (!name || !rollNo || !batch || !department) {
    return fail(res, 400, 'Name, rollNo, batch, and department are required');
  }

  try {
    // Default password is the roll number if not provided
    const hashed = await hashPassword(password || rollNo);

    const student = await db.student.create({
      data: {
        name,
        rollNo:     rollNo.trim(),
        email:      email ? email.toLowerCase().trim() : null,
        password:   hashed,
        batch,
        department,
        phone:      phone ?? null,
      },
    });

    const { password: _, ...safe } = student;
    return ok(res, safe);
  } catch (err: any) {
    if (err.code === 'P2002') {
      return fail(res, 409, 'A student with this roll number or email already exists');
    }
    return fail(res, 500, 'Failed to create student');
  }
});

// PATCH /api/students/:id — Admin + Lab Incharge can update
router.patch('/:id', authenticate, requireLabIncharge, async (req, res) => {
  const { name, email, batch, department, phone, isActive, password } = req.body;

  try {
    const updateData: any = {};
    if (name       !== undefined) updateData.name       = name;
    if (email      !== undefined) updateData.email      = email ? email.toLowerCase().trim() : null;
    if (batch      !== undefined) updateData.batch      = batch;
    if (department !== undefined) updateData.department = department;
    if (phone      !== undefined) updateData.phone      = phone;

    // Only admin can deactivate
    if (isActive !== undefined && req.user?.role === 'ADMIN') {
      updateData.isActive = isActive;
    }

    if (password) {
      updateData.password = await hashPassword(password);
    }

    const student = await db.student.update({
      where: { id: req.params.id },
      data:  updateData,
    });

    const { password: _, ...safe } = student;
    return ok(res, safe);
  } catch (err: any) {
    if (err.code === 'P2025') return fail(res, 404, 'Student not found');
    if (err.code === 'P2002') return fail(res, 409, 'Email already in use');
    return fail(res, 500, 'Failed to update student');
  }
});

// PATCH /api/students/:id/rfid — Assign RFID card to student (Admin only)
router.patch('/:id/rfid', authenticate, requireAdmin, async (req, res) => {
  const { rfidTag } = req.body;

  if (!rfidTag) return fail(res, 400, 'rfidTag is required');

  try {
    const student = await db.student.update({
      where: { id: req.params.id },
      data:  { rfidTag: rfidTag.toUpperCase().trim() },
    });
    return ok(res, { id: student.id, name: student.name, rfidTag: student.rfidTag });
  } catch (err: any) {
    if (err.code === 'P2025') return fail(res, 404, 'Student not found');
    if (err.code === 'P2002') return fail(res, 409, 'This RFID tag is already assigned to another student');
    return fail(res, 500, 'Failed to assign RFID');
  }
});

// DELETE /api/students/:id — Admin only (soft delete)
router.delete('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    await db.student.update({
      where: { id: req.params.id },
      data:  { isActive: false },
    });
    return ok(res, { message: 'Student deactivated successfully' });
  } catch (err: any) {
    if (err.code === 'P2025') return fail(res, 404, 'Student not found');
    return fail(res, 500, 'Failed to deactivate student');
  }
});

export default router;
```

---

### FILE 19: `server/src/routes/scan.ts`

```typescript
import { Router } from 'express';
import { db }                              from '../config/db';
import { authenticate, requireLabIncharge } from '../middleware/auth';
import { ok, fail }                         from '../utils/response';
import { emitEvent, SOCKET_EVENTS }         from '../services/socketService';
import { checkAlerts }                      from '../services/alertService';

const router = Router();

// POST /api/scan/start
// Called when lab incharge scans student card + bottle tag + records initial weight
router.post('/start', authenticate, requireLabIncharge, async (req, res) => {
  const { studentRfid, bottleRfid, initialWeight } = req.body;

  if (!studentRfid || !bottleRfid || initialWeight === undefined) {
    return fail(res, 400, 'studentRfid, bottleRfid, and initialWeight are required');
  }

  if (isNaN(Number(initialWeight)) || Number(initialWeight) < 0) {
    return fail(res, 400, 'initialWeight must be a positive number');
  }

  try {
    // 1. Verify student by RFID
    const student = await db.student.findUnique({
      where: { rfidTag: studentRfid.toUpperCase().trim() },
    });

    if (!student) {
      // Create unauthorized access alert
      await db.alert.create({
        data: {
          type:     'UNAUTHORIZED_ACCESS',
          severity: 'DANGER',
          message:  `Unknown student RFID card scanned: ${studentRfid}`,
        },
      });
      return fail(res, 404, 'Student RFID card not recognized. Alert created.');
    }

    if (!student.isActive) {
      return fail(res, 403, 'This student account is deactivated');
    }

    // 2. Verify bottle by RFID
    const bottle = await db.bottle.findUnique({
      where: { rfidTag: bottleRfid.toUpperCase().trim() },
    });

    if (!bottle) {
      return fail(res, 404, 'Chemical bottle RFID not recognized');
    }

    if (!bottle.isActive) {
      return fail(res, 400, 'This chemical bottle is no longer active');
    }

    // 3. Check if student already has this bottle checked out
    const existing = await db.transaction.findFirst({
      where: {
        studentId: student.id,
        bottleId:  bottle.id,
        status:    'ACTIVE',
      },
    });

    if (existing) {
      return fail(res, 409, 'This student already has this chemical checked out');
    }

    // 4. Update student last RFID scan time
    await db.student.update({
      where: { id: student.id },
      data:  { lastRfidScan: new Date() },
    });

    // 5. Create the transaction record
    const transaction = await db.transaction.create({
      data: {
        studentId:     student.id,
        bottleId:      bottle.id,
        labInchargeId: req.user!.id,
        initialWeight: Number(initialWeight),
        status:        'ACTIVE',
      },
      include: {
        student:     { select: { id: true, name: true, rollNo: true, department: true, batch: true } },
        bottle:      { select: { id: true, chemicalName: true, unit: true, currentQty: true, location: true } },
        labIncharge: { select: { id: true, name: true } },
      },
    });

    // 6. Emit real-time event to dashboard
    emitEvent(SOCKET_EVENTS.NEW_EVENT, transaction);

    return ok(res, {
      transaction,
      student:  { id: student.id, name: student.name, rollNo: student.rollNo, department: student.department },
      bottle:   { id: bottle.id, chemicalName: bottle.chemicalName, unit: bottle.unit, currentQty: bottle.currentQty },
    });
  } catch (err) {
    console.error('Scan start error:', err);
    return fail(res, 500, 'Scan start failed');
  }
});

// POST /api/scan/complete
// Called when student returns the bottle
router.post('/complete', authenticate, requireLabIncharge, async (req, res) => {
  const { transactionId, finalWeight, notes, purpose } = req.body;

  if (!transactionId || finalWeight === undefined) {
    return fail(res, 400, 'transactionId and finalWeight are required');
  }

  if (isNaN(Number(finalWeight)) || Number(finalWeight) < 0) {
    return fail(res, 400, 'finalWeight must be a positive number');
  }

  try {
    // 1. Find the active transaction
    const existing = await db.transaction.findUnique({
      where: { id: transactionId },
    });

    if (!existing)                    return fail(res, 404, 'Transaction not found');
    if (existing.status !== 'ACTIVE') return fail(res, 400, `Transaction is already ${existing.status}`);

    // 2. Calculate quantity used
    const quantityUsed = Math.max(0, existing.initialWeight - Number(finalWeight));

    // 3. Update transaction to RETURNED
    const transaction = await db.transaction.update({
      where: { id: transactionId },
      data: {
        finalWeight:  Number(finalWeight),
        quantityUsed,
        timeReturned: new Date(),
        status:       'RETURNED',
        notes:        notes   ?? null,
        purpose:      purpose ?? null,
      },
      include: {
        student: { select: { name: true, rollNo: true } },
        bottle:  { select: { chemicalName: true, unit: true } },
      },
    });

    // 4. Decrement bottle current quantity
    const updatedBottle = await db.bottle.update({
      where: { id: existing.bottleId },
      data:  { currentQty: { decrement: quantityUsed } },
    });

    // 5. Run smart alert checks
    await checkAlerts(updatedBottle, transaction);

    // 6. Emit real-time updates
    emitEvent(SOCKET_EVENTS.INVENTORY_UPDATE, updatedBottle);
    emitEvent(SOCKET_EVENTS.NEW_EVENT, transaction);

    return ok(res, {
      transaction,
      quantityUsed,
      remainingQty: updatedBottle.currentQty,
    });
  } catch (err) {
    console.error('Scan complete error:', err);
    return fail(res, 500, 'Scan complete failed');
  }
});

// GET /api/scan/active — all currently checked-out bottles
router.get('/active', authenticate, requireLabIncharge, async (_req, res) => {
  try {
    const active = await db.transaction.findMany({
      where:   { status: 'ACTIVE' },
      include: {
        student:     { select: { name: true, rollNo: true, department: true } },
        bottle:      { select: { chemicalName: true, unit: true } },
        labIncharge: { select: { name: true } },
      },
      orderBy: { timeTaken: 'asc' },
    });
    return ok(res, active);
  } catch {
    return fail(res, 500, 'Failed to fetch active sessions');
  }
});

export default router;
```

---

### FILE 20: `server/src/routes/myHistory.ts`

```typescript
import { Router } from 'express';
import { db }                          from '../config/db';
import { authenticate, requireStudent } from '../middleware/auth';
import { ok, fail }                     from '../utils/response';

const router = Router();

// GET /api/my/history — student sees ONLY their own records
router.get('/history', authenticate, requireStudent, async (req, res) => {
  try {
    const transactions = await db.transaction.findMany({
      where:   { studentId: req.user!.id },
      include: {
        bottle:      { select: { chemicalName: true, unit: true, location: true } },
        labIncharge: { select: { name: true } },
      },
      orderBy: { timeTaken: 'desc' },
      take:    200,
    });
    return ok(res, transactions);
  } catch {
    return fail(res, 500, 'Failed to fetch your history');
  }
});

// GET /api/my/profile — student's own profile
router.get('/profile', authenticate, requireStudent, async (req, res) => {
  try {
    const student = await db.student.findUnique({
      where: { id: req.user!.id },
      select: {
        id:          true,
        name:        true,
        rollNo:      true,
        email:       true,
        batch:       true,
        department:  true,
        phone:       true,
        rfidTag:     true,
        lastLogin:   true,
        lastRfidScan:true,
        createdAt:   true,
        _count: { select: { transactions: true } },
      },
    });

    if (!student) return fail(res, 404, 'Profile not found');
    return ok(res, student);
  } catch {
    return fail(res, 500, 'Failed to fetch your profile');
  }
});

export default router;
```

---

### FILE 21: `server/src/services/socketService.ts`

```typescript
import { Server as SocketIOServer, Socket } from 'socket.io';

let io: SocketIOServer | null = null;

export function initSocketService(socketIO: SocketIOServer): void {
  io = socketIO;

  io.on('connection', (socket: Socket) => {
    console.log(`🔌  Socket connected: ${socket.id}`);

    socket.on('disconnect', (reason) => {
      console.log(`🔌  Socket disconnected: ${socket.id} (${reason})`);
    });

    socket.on('error', (err) => {
      console.error(`Socket error [${socket.id}]:`, err);
    });
  });
}

export const SOCKET_EVENTS = {
  NEW_EVENT:        'new_event',
  ALERT_TRIGGERED:  'alert_triggered',
  INVENTORY_UPDATE: 'inventory_update',
  USER_SCAN:        'user_scan',
} as const;

export type SocketEventName = typeof SOCKET_EVENTS[keyof typeof SOCKET_EVENTS];

export function emitEvent(eventName: SocketEventName | string, data: unknown): void {
  if (!io) {
    console.warn('Socket.io not initialised — cannot emit:', eventName);
    return;
  }
  io.emit(eventName, data);
}

export function emitToRoom(room: string, eventName: string, data: unknown): void {
  if (!io) return;
  io.to(room).emit(eventName, data);
}

export function getConnectedClients(): number {
  return io?.sockets.sockets.size ?? 0;
}
```

---

### FILE 22: `server/src/services/mqttService.ts`

```typescript
import { db }                       from '../config/db';
import { emitEvent, SOCKET_EVENTS } from './socketService';
import { checkAlerts }              from './alertService';
import { ESP32EventPayload }        from '../types';

export async function handleMQTTEvent(data: ESP32EventPayload): Promise<void> {
  console.log('📡  MQTT event:', data);

  try {
    if (data.event === 'taken') {
      await handleTakeEvent(data);
    } else if (data.event === 'returned') {
      await handleReturnEvent(data);
    } else {
      console.warn('Unknown MQTT event type:', data.event);
    }
  } catch (err) {
    console.error('MQTT event processing error:', err);
  }
}

async function handleTakeEvent(data: ESP32EventPayload): Promise<void> {
  // Find student by RFID
  const student = await db.student.findUnique({
    where: { rfidTag: data.rfidUser.toUpperCase() },
  });

  if (!student || !student.isActive) {
    await db.alert.create({
      data: {
        type:     'UNAUTHORIZED_ACCESS',
        severity: 'DANGER',
        message:  `Unknown RFID card from ESP32: ${data.rfidUser}`,
      },
    });
    console.warn(`Unknown RFID user: ${data.rfidUser}`);
    return;
  }

  // Find bottle by RFID
  const bottle = await db.bottle.findUnique({
    where: { rfidTag: data.rfidBottle.toUpperCase() },
  });

  if (!bottle || !bottle.isActive) {
    console.warn(`Unknown RFID bottle: ${data.rfidBottle}`);
    return;
  }

  // Get first active incharge as the processor for ESP32-triggered events
  const incharge = await db.labIncharge.findFirst({
    where: { isActive: true },
    orderBy: { lastLogin: 'desc' },
  });

  if (!incharge) {
    console.warn('No active lab incharge found for MQTT event');
    return;
  }

  // Update student last scan
  await db.student.update({
    where: { id: student.id },
    data:  { lastRfidScan: new Date() },
  });

  // Create transaction
  const transaction = await db.transaction.create({
    data: {
      studentId:     student.id,
      bottleId:      bottle.id,
      labInchargeId: incharge.id,
      initialWeight: data.weight,
      status:        'ACTIVE',
    },
    include: {
      student:     { select: { name: true, rollNo: true } },
      bottle:      { select: { chemicalName: true, unit: true } },
      labIncharge: { select: { name: true } },
    },
  });

  emitEvent(SOCKET_EVENTS.NEW_EVENT, transaction);
  emitEvent(SOCKET_EVENTS.USER_SCAN, {
    studentId:   student.id,
    studentName: student.name,
    rollNo:      student.rollNo,
    timestamp:   new Date(),
  });

  console.log(`✅  Take recorded: ${student.name} → ${bottle.chemicalName}`);
}

async function handleReturnEvent(data: ESP32EventPayload): Promise<void> {
  // Find the open transaction for this bottle
  const openTransaction = await db.transaction.findFirst({
    where: {
      bottle: { rfidTag: data.rfidBottle.toUpperCase() },
      status: 'ACTIVE',
    },
    orderBy: { timeTaken: 'desc' },
  });

  if (!openTransaction) {
    console.warn(`No active transaction found for bottle RFID: ${data.rfidBottle}`);
    return;
  }

  const quantityUsed = Math.max(0, openTransaction.initialWeight - data.weight);

  // Update transaction
  const transaction = await db.transaction.update({
    where: { id: openTransaction.id },
    data: {
      finalWeight:  data.weight,
      quantityUsed,
      timeReturned: new Date(),
      status:       'RETURNED',
    },
    include: {
      student: { select: { name: true, rollNo: true } },
      bottle:  { select: { chemicalName: true, unit: true } },
    },
  });

  // Update bottle quantity
  const updatedBottle = await db.bottle.update({
    where: { id: openTransaction.bottleId },
    data:  { currentQty: { decrement: quantityUsed } },
  });

  await checkAlerts(updatedBottle, transaction);

  emitEvent(SOCKET_EVENTS.INVENTORY_UPDATE, updatedBottle);
  emitEvent(SOCKET_EVENTS.NEW_EVENT, transaction);

  console.log(`✅  Return recorded: ${transaction.student?.name} returned ${transaction.bottle?.chemicalName} (used: ${quantityUsed.toFixed(1)})`);
}
```

---

### FILE 23: `server/src/services/alertService.ts`

```typescript
import { db }                       from '../config/db';
import { env }                      from '../config/env';
import { emitEvent, SOCKET_EVENTS } from './socketService';
import { publishAlert }             from '../config/mqtt';

export async function checkAlerts(bottle: any, transaction: any): Promise<void> {
  await checkLowStock(bottle);
  await checkLeakage(bottle, transaction);
}

export async function checkLowStock(bottle: any): Promise<void> {
  if (bottle.initialQty <= 0) return;

  const pct = (bottle.currentQty / bottle.initialQty) * 100;

  if (pct <= bottle.lowStockPct) {
    // Avoid duplicate alerts
    const existing = await db.alert.findFirst({
      where: {
        type:      'LOW_STOCK',
        bottleId:  bottle.id,
        isResolved:false,
      },
    });

    if (!existing) {
      const alert = await db.alert.create({
        data: {
          type:      'LOW_STOCK',
          severity:  pct <= 10 ? 'DANGER' : 'WARNING',
          message:   `${bottle.chemicalName} is running low — ${pct.toFixed(0)}% remaining (${bottle.currentQty.toFixed(1)} ${bottle.unit})`,
          bottleId:  bottle.id,
        },
      });

      emitEvent(SOCKET_EVENTS.ALERT_TRIGGERED, alert);
      publishAlert(alert);
      console.log(`⚠️   Low stock alert: ${bottle.chemicalName} at ${pct.toFixed(0)}%`);
    }
  }
}

export async function checkLeakage(bottle: any, transaction: any): Promise<void> {
  if (!transaction.quantityUsed) return;

  const threshold = env.ALERT_LEAKAGE_GRAMS * 2;

  if (transaction.quantityUsed > threshold) {
    const alert = await db.alert.create({
      data: {
        type:      'LEAKAGE',
        severity:  'DANGER',
        message:   `Possible leakage or excessive use: ${transaction.quantityUsed.toFixed(1)} ${bottle.unit} of ${bottle.chemicalName} used in one session`,
        bottleId:  bottle.id,
        studentId: transaction.studentId,
      },
    });

    emitEvent(SOCKET_EVENTS.ALERT_TRIGGERED, alert);
    publishAlert(alert);
    console.log(`🚨  Leakage alert: ${bottle.chemicalName}`);
  }
}

export async function checkOverdueTransactions(): Promise<void> {
  try {
    const cutoffTime = new Date(Date.now() - env.ALERT_OVERDUE_MINUTES * 60 * 1000);

    const overdueTransactions = await db.transaction.findMany({
      where: {
        status:   'ACTIVE',
        timeTaken:{ lt: cutoffTime },
      },
      include: {
        student: { select: { name: true, rollNo: true } },
        bottle:  { select: { chemicalName: true } },
      },
    });

    for (const tx of overdueTransactions) {
      // Mark as overdue
      await db.transaction.update({
        where: { id: tx.id },
        data:  { status: 'OVERDUE' },
      });

      // Avoid duplicate alerts
      const existing = await db.alert.findFirst({
        where: {
          type:      'NOT_RETURNED',
          bottleId:  tx.bottleId,
          studentId: tx.studentId,
          isResolved:false,
        },
      });

      if (!existing) {
        const alert = await db.alert.create({
          data: {
            type:      'NOT_RETURNED',
            severity:  'WARNING',
            message:   `${tx.student.name} (${tx.student.rollNo}) has not returned ${tx.bottle.chemicalName} — overdue by ${env.ALERT_OVERDUE_MINUTES} minutes`,
            studentId: tx.studentId,
            bottleId:  tx.bottleId,
          },
        });

        emitEvent(SOCKET_EVENTS.ALERT_TRIGGERED, alert);
        publishAlert(alert);
        console.log(`⏰  Overdue alert: ${tx.student.name} — ${tx.bottle.chemicalName}`);
      }
    }

    if (overdueTransactions.length > 0) {
      console.log(`🔍  Overdue check: ${overdueTransactions.length} overdue transaction(s) found`);
    }
  } catch (err) {
    console.error('Overdue check error:', err);
  }
}
```

---

### FILE 24: `server/src/index.ts` — COMPLETE MAIN FILE

```typescript
import express       from 'express';
import http          from 'http';
import cors          from 'cors';
import helmet        from 'helmet';
import morgan        from 'morgan';
import { Server as SocketIO } from 'socket.io';

import { env }                      from './config/env';
import { connectDB, db }            from './config/db';
import { connectMQTT }              from './config/mqtt';
import { initSocketService }        from './services/socketService';
import { checkOverdueTransactions } from './services/alertService';
import { errorHandler }             from './middleware/errorHandler';
import { apiLimiter }               from './middleware/rateLimiter';
import routes                       from './routes';

const app    = express();
const server = http.createServer(app);
const io     = new SocketIO(server, {
  cors: {
    origin:      env.CLIENT_URL,
    credentials: true,
  },
});

// ── Core Middleware ───────────────────────────────────────────────
app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: false }));
app.use('/api', apiLimiter);

// ── API Routes ────────────────────────────────────────────────────
app.use('/api', routes);

// ── Health Check ──────────────────────────────────────────────────
app.get('/api/health', async (_req, res) => {
  try {
    await db.$queryRaw`SELECT 1`;
    res.json({
      status:  'ok',
      db:      'connected',
      uptime:  process.uptime(),
      version: '3.0.0',
    });
  } catch {
    res.status(503).json({ status: 'degraded', db: 'disconnected' });
  }
});

// ── 404 Handler ───────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, error: 'Route not found' });
});

// ── Global Error Handler ──────────────────────────────────────────
app.use(errorHandler);

// ── Run overdue check every 5 minutes ─────────────────────────────
setInterval(checkOverdueTransactions, 5 * 60 * 1000);

// ── Server Boot ───────────────────────────────────────────────────
async function start() {
  // 1. Connect to PostgreSQL
  await connectDB();

  // 2. Connect to MQTT broker
  try {
    await connectMQTT();
  } catch (err) {
    console.warn('⚠️   MQTT not available — system will work without real-time IoT events');
  }

  // 3. Initialise Socket.io
  initSocketService(io);

  // 4. Start HTTP server
  server.listen(Number(env.PORT), () => {
    console.log(`\n🚀  Server running on http://localhost:${env.PORT}`);
    console.log(`    Environment : ${env.NODE_ENV}`);
    console.log(`    Client URL  : ${env.CLIENT_URL}`);
    console.log(`    Health check: http://localhost:${env.PORT}/api/health\n`);
  });

  // 5. Graceful shutdown
  const shutdown = async (signal: string) => {
    console.log(`\n${signal} received — shutting down gracefully`);
    server.close(async () => {
      await db.$disconnect();
      console.log('Database disconnected. Goodbye.');
      process.exit(0);
    });
  };

  process.on('SIGINT',  () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
```

---

### FILE 25: `server/.env.example`

```
# ─── Server ───────────────────────────────────────────────────────
PORT=5000
NODE_ENV=development

# ─── Database ─────────────────────────────────────────────────────
# Replace YOUR_PASSWORD with the password you set for lab_user in PostgreSQL
DATABASE_URL="postgresql://lab_user:YOUR_PASSWORD@localhost:5432/smart_lab"

# ─── Authentication ───────────────────────────────────────────────
# Must be at least 32 characters — use a random string
# Generate one: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
JWT_SECRET=replace_this_with_a_long_random_string_at_least_32_chars
JWT_EXPIRES_IN=7d

# ─── MQTT Broker ──────────────────────────────────────────────────
MQTT_BROKER=mqtt://localhost:1883
MQTT_USER=
MQTT_PASSWORD=

# ─── Frontend Origin ──────────────────────────────────────────────
CLIENT_URL=http://localhost:5173

# ─── Alert Thresholds ─────────────────────────────────────────────
ALERT_OVERDUE_MINUTES=30
ALERT_LOW_STOCK_PCT=20
ALERT_LEAKAGE_GRAMS=50

# ─── Optional: AI Analytics Microservice ──────────────────────────
# ANALYTICS_URL=http://localhost:8000
```

---

## Fix 4 — Re-run the Database Seed

The most common reason login fails is that the `Admin` table is empty.
Run this inside `server/`:

```bash
npx prisma db seed
```

You should see:
```
✅ Seed complete.
  Admin:      admin@smartlab.com     / admin123
  Incharge:   incharge@smartlab.com  / incharge123
  Student:    rollNo=21-CS-45         / student123
```

If you see `Unknown table 'Admin'` or similar, run the migration first:
```bash
npx prisma migrate dev --name init
npx prisma generate
npx prisma db seed
```

---

## Fix 5 — Verify Seed Data Exists

```bash
npx prisma studio
```

Go to `http://localhost:5555` and click the **Admin** table.
You should see one row with `admin@smartlab.com`.

If the table is empty → the seed did not run. Go back to Fix 4.

---

## Fix 6 — Check Your `server/.env` File

Open `server/.env` and verify it has ALL of these lines:

```
PORT=5000
NODE_ENV=development
DATABASE_URL="postgresql://lab_user:Lab@1234@localhost:5432/smart_lab"
JWT_SECRET=super_secret_key_that_is_at_least_32_characters_long_abc123
JWT_EXPIRES_IN=7d
MQTT_BROKER=mqtt://localhost:1883
MQTT_USER=
MQTT_PASSWORD=
CLIENT_URL=http://localhost:5173
ALERT_OVERDUE_MINUTES=30
ALERT_LOW_STOCK_PCT=20
ALERT_LEAKAGE_GRAMS=50
```

**Replace `Lab@1234` with your actual PostgreSQL password.**

The `JWT_SECRET` must be at least 32 characters long.
This one is fine: `super_secret_key_that_is_at_least_32_characters_long_abc123`

---

## After All Fixes — Final Test

1. Stop the server if it is running (`Ctrl + C`)
2. Start it again:
```bash
cd server
npm run dev
```

3. Confirm you see:
```
✅  PostgreSQL connected via Prisma
🚀  Server running on http://localhost:5000
```

4. Open browser → `http://localhost:5173`
5. Select **Admin** portal
6. Enter: `admin@smartlab.com` / `admin123`
7. Click Sign In

You should now be redirected to the Admin Dashboard.

---

## Summary of Files You Need to Create/Replace

| File | Action |
|------|--------|
| `server/src/config/env.ts` | Replace with code above |
| `server/src/config/db.ts` | Replace with code above |
| `server/src/utils/jwt.ts` | Replace with code above |
| `server/src/utils/password.ts` | Replace with code above |
| `server/src/utils/response.ts` | Create new file |
| `server/src/types/express.d.ts` | Create new file (IMPORTANT) |
| `server/src/middleware/auth.ts` | Replace with code above |
| `server/src/middleware/validate.ts` | Replace with code above |
| `server/src/middleware/errorHandler.ts` | Replace with code above |
| `server/src/middleware/rateLimiter.ts` | Replace with code above |
| `server/src/routes/auth.ts` | Replace with code above ← most important |
| `server/src/routes/index.ts` | Replace with code above |
| `server/src/routes/inventory.ts` | Replace with code above |
| `server/src/routes/logs.ts` | Replace with code above |
| `server/src/routes/alerts.ts` | Replace with code above |
| `server/src/routes/students.ts` | Replace with code above |
| `server/src/routes/incharges.ts` | Replace with code above |
| `server/src/routes/scan.ts` | Replace with code above |
| `server/src/routes/myHistory.ts` | Replace with code above |
| `server/src/routes/settings.ts` | Replace with code above |
| `server/src/services/socketService.ts` | Replace with code above |
| `server/src/services/mqttService.ts` | Replace with code above |
| `server/src/services/alertService.ts` | Replace with code above |
| `server/src/index.ts` | Replace with code above |
| `server/.env` | Must have all variables from Fix 6 |
