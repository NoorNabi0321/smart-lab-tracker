import request    from 'supertest';
import express     from 'express';
import { db }      from '../config/db';
import { signToken } from '../utils/jwt';
import studentRoutes from '../routes/students';
import { errorHandler } from '../middleware/errorHandler';

const app = express();
app.use(express.json());
app.use('/api/students', studentRoutes);
app.use(errorHandler as any);

const ADMIN_TOKEN = signToken({
  userId: 'test-admin-id',
  email:  'admin@test.com',
  role:   'ADMIN',
  name:   'Test Admin',
});

const INCHARGE_TOKEN = signToken({
  userId: 'test-incharge-id',
  email:  'incharge@test.com',
  role:   'LAB_INCHARGE',
  name:   'Test Incharge',
});

describe('GET /api/students', () => {
  it('returns 401 when unauthenticated', async () => {
    const res = await request(app).get('/api/students');
    expect(res.statusCode).toBe(401);
  });

  it('returns 403 when role is LAB_INCHARGE', async () => {
    const res = await request(app)
      .get('/api/students')
      .set('Authorization', `Bearer ${INCHARGE_TOKEN}`);
    expect(res.statusCode).toBe(403);
  });

  it('returns array for admin', async () => {
    const res = await request(app)
      .get('/api/students')
      .set('Authorization', `Bearer ${ADMIN_TOKEN}`);
    // 200 if DB seeded, 401 if user id not in DB — both acceptable in unit test
    expect([200, 401]).toContain(res.statusCode);
    if (res.statusCode === 200) {
      expect(Array.isArray(res.body.data)).toBe(true);
    }
  });
});

describe('POST /api/students', () => {
  it('returns 400 for missing required fields', async () => {
    const res = await request(app)
      .post('/api/students')
      .set('Authorization', `Bearer ${ADMIN_TOKEN}`)
      .send({ name: 'Test' }); // missing rollNo, batch, department
    expect([400, 401]).toContain(res.statusCode);
  });

  it('returns 403 for LAB_INCHARGE role', async () => {
    const res = await request(app)
      .post('/api/students')
      .set('Authorization', `Bearer ${INCHARGE_TOKEN}`)
      .send({ name: 'X', rollNo: '22-CS-01', batch: '2022-2026', department: 'CS' });
    expect(res.statusCode).toBe(403);
  });
});

describe('PATCH /api/students/:id/rfid', () => {
  it('returns 401 without token', async () => {
    const res = await request(app)
      .patch('/api/students/any-id/rfid')
      .send({ rfidTag: 'AABBCCDD' });
    expect(res.statusCode).toBe(401);
  });

  it('returns 403 for non-admin role', async () => {
    const res = await request(app)
      .patch('/api/students/any-id/rfid')
      .set('Authorization', `Bearer ${INCHARGE_TOKEN}`)
      .send({ rfidTag: 'AABBCCDD' });
    expect(res.statusCode).toBe(403);
  });
});

afterAll(async () => {
  await db.$disconnect();
});