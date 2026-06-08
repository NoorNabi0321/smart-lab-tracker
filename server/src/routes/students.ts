import { Router } from 'express';
import { db }                              from '../config/db';
import { authenticate, requireAdmin,
         requireLabIncharge }              from '../middleware/auth';
import { ok, fail }                        from '../utils/response';
import { hashPassword }                    from '../utils/password';

const router = Router();

const normalizeId = (id: string | string[] | undefined) => Array.isArray(id) ? id[0] : id ?? '';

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
    const studentId = normalizeId(req.params.id);
    const student = await db.student.findUnique({
      where: { id: studentId },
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
    const studentId = normalizeId(req.params.id);
    const transactions = await db.transaction.findMany({
      where:   { studentId },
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

    const id = normalizeId(req.params.id);
    const student = await db.student.update({
      where: { id },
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
      where: { id: normalizeId(req.params.id) },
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
      where: { id: normalizeId(req.params.id) },
      data:  { isActive: false },
    });
    return ok(res, { message: 'Student deactivated successfully' });
  } catch (err: any) {
    if (err.code === 'P2025') return fail(res, 404, 'Student not found');
    return fail(res, 500, 'Failed to deactivate student');
  }
});

export default router;