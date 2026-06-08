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