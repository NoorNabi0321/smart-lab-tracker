import pkg from '@prisma/client';
import bcrypt from 'bcrypt';

const { PrismaClient } = pkg as any;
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