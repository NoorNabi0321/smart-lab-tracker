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