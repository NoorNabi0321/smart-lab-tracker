import { db }                       from '../config/db';
import { emitEvent, SOCKET_EVENTS } from './socketService';
import { checkAlerts }              from './alertService';

interface ESP32EventPayload {
  event: 'taken' | 'returned' | string;
  rfidUser: string;
  rfidBottle: string;
  weight: number;
}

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