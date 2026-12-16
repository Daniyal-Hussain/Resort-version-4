import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../backend/src/app.js';
import { bootstrapBackend } from '../../backend/src/bootstrap.js';
import { disconnectDb } from '../../backend/src/config/db.js';
import User from '../../backend/src/models/User.js';

describe('admin portal registration lock & env credential override', () => {
  let app: any;
  const savedEnv = {
    NODE_ENV: process.env.NODE_ENV,
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
    ADMIN_SETUP_KEY: process.env.ADMIN_SETUP_KEY,
  };

  const restoreEnv = () => {
    for (const [k, v] of Object.entries(savedEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  };

  beforeAll(async () => {
    await bootstrapBackend();
    app = createApp();
  });

  afterEach(async () => {
    restoreEnv();
    await User.destroy({ where: {} });
  });

  afterAll(async () => {
    restoreEnv();
    await disconnectDb();
  });

  it('disables public admin registration completely in production when ADMIN_SETUP_KEY is unset', async () => {
    process.env.NODE_ENV = 'production';
    delete process.env.ADMIN_EMAIL;
    delete process.env.ADMIN_PASSWORD;
    delete process.env.ADMIN_SETUP_KEY;

    const status = await request(app).get('/api/auth/setup-status');
    expect(status.status).toBe(200);
    expect(status.body).toEqual({ needsSetup: false, setupKeyRequired: false });

    const attempt = await request(app)
      .post('/api/auth/setup-admin')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        name: 'Random Visitor',
        email: 'hacker@example.com',
        password: 'StrongPassword!2026',
      });
    expect(attempt.status).toBe(403);
    expect(await User.count()).toBe(0);
  });

  it('requires a valid ADMIN_SETUP_KEY in production and locks permanently after one claim', async () => {
    process.env.NODE_ENV = 'production';
    delete process.env.ADMIN_EMAIL;
    delete process.env.ADMIN_PASSWORD;
    process.env.ADMIN_SETUP_KEY = 'oasis-super-secret-setup-key-2026';

    const statusBefore = await request(app).get('/api/auth/setup-status');
    expect(statusBefore.status).toBe(200);
    expect(statusBefore.body).toEqual({ needsSetup: true, setupKeyRequired: true });

    const badKey = await request(app)
      .post('/api/auth/setup-admin')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        name: 'Wrong Key User',
        email: 'wrong@example.com',
        password: 'StrongPassword!2026',
        setupKey: 'wrong-key-value',
      });
    expect(badKey.status).toBe(403);

    const okClaim = await request(app)
      .post('/api/auth/setup-admin')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        name: 'Resort Owner',
        email: 'owner@oasisresort.pk',
        password: 'StrongPassword!2026',
        setupKey: 'oasis-super-secret-setup-key-2026',
      });
    expect(okClaim.status).toBe(201);
    expect(okClaim.body.user?.role).toBe('super_admin');

    const statusAfter = await request(app).get('/api/auth/setup-status');
    expect(statusAfter.body).toEqual({ needsSetup: false, setupKeyRequired: false });

    const secondClaim = await request(app)
      .post('/api/auth/setup-admin')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        name: 'Second Admin',
        email: 'second@oasisresort.pk',
        password: 'StrongPassword!2026',
        setupKey: 'oasis-super-secret-setup-key-2026',
      });
    expect(secondClaim.status).toBe(403);
  });

  it('locks setup and lets configured ADMIN_EMAIL + ADMIN_PASSWORD sign in directly', async () => {
    process.env.NODE_ENV = 'production';
    process.env.ADMIN_EMAIL = 'admin@oasisresortskardu.com';
    process.env.ADMIN_PASSWORD = 'OwnerEnvPassword!2026';

    const status = await request(app).get('/api/auth/setup-status');
    expect(status.body).toEqual({ needsSetup: false, setupKeyRequired: false });

    const blockedSetup = await request(app)
      .post('/api/auth/setup-admin')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        name: 'Intruder',
        email: 'intruder@example.com',
        password: 'StrongPassword!2026',
      });
    expect(blockedSetup.status).toBe(403);

    const loginRes = await request(app)
      .post('/api/auth/login')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        email: 'admin@oasisresortskardu.com',
        password: 'OwnerEnvPassword!2026',
      });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user?.role).toBe('super_admin');
    expect(loginRes.body.user?.email).toBe('admin@oasisresortskardu.com');
  });
});
