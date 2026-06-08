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
    const alertId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const alert = await db.alert.update({
      where: { id: alertId },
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