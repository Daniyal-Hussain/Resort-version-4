import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../backend/src/app.js';
import { bootstrapBackend } from '../../backend/src/bootstrap.js';
import { disconnectDb } from '../../backend/src/config/db.js';
import MenuItem from '../../backend/src/models/MenuItem.js';
import Reservation from '../../backend/src/models/Reservation.js';
import RoomType from '../../backend/src/models/RoomType.js';
import { guestOtpOutbox } from '../../backend/src/services/guestAuth.js';
import { outbox } from '../../backend/src/services/mail.js';

const waitForAsyncJobs = () => new Promise((resolve) => setTimeout(resolve, 120));

describe('admin notifications & email alerts integration', () => {
  let app: any;
  let adminAgent: ReturnType<typeof request.agent>;
  let guestAgent: ReturnType<typeof request.agent>;

  beforeAll(async () => {
    await bootstrapBackend();
    app = createApp();
    adminAgent = request.agent(app);
    guestAgent = request.agent(app);

    const setupRes = await adminAgent
      .post('/api/auth/setup-admin')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        name: 'Resort Owner',
        email: 'owner@oasisresort.pk',
        password: 'SuperSecureTestPassword!2026',
      });
    expect(setupRes.status).toBe(201);
  });

  afterAll(async () => {
    await disconnectDb();
  });

  it('notifies admin via email and notification feed when a new client books a room', async () => {
    outbox.length = 0;
    const roomType = await RoomType.findOne({ where: { active: true } });
    expect(roomType).toBeTruthy();

    const checkIn = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
    const checkOut = new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10);

    const bookRes = await request(app)
      .post('/api/public/reservations')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        roomTypeId: roomType!._id,
        checkIn,
        checkOut,
        roomsCount: 1,
        adults: 2,
        children: 0,
        firstName: 'Amina',
        lastName: 'Khan',
        phone: '03001112233',
        email: 'amina.khan@example.com',
      });
    expect(bookRes.status).toBe(201);
    const bookingNumber = bookRes.body.bookingNumber;

    await waitForAsyncJobs();

    const subjects = outbox.map((m) => m.subject);
    expect(subjects.some((s) => s.includes(`Booking confirmed: ${bookingNumber}`))).toBe(true);
    expect(subjects.some((s) => s.includes(`New booking ${bookingNumber}`))).toBe(true);
    expect(subjects.some((s) => s.includes('New client account: Amina Khan'))).toBe(true);

    const adminEmails = outbox.filter((m) => m.to.includes('owner@oasisresort.pk'));
    expect(adminEmails.length).toBeGreaterThanOrEqual(2);

    const feedRes = await adminAgent.get('/api/admin/notifications');
    expect(feedRes.status).toBe(200);
    expect(feedRes.body.unreadCount).toBeGreaterThanOrEqual(2);
    expect(feedRes.body.items.some((n: any) => n.type === 'booking' && n.referenceId === bookingNumber)).toBe(true);
    expect(feedRes.body.items.some((n: any) => n.type === 'client_account' && n.referenceId === bookingNumber)).toBe(true);
  });

  it('notifies admin via email and notification feed when an in-house guest orders food', async () => {
    const reservation = await Reservation.findOne({ where: { status: 'checked_in' } });
    const dishes = await MenuItem.findAll({ where: { available: true } });
    const dish = dishes.find((d: any) => !d.variations?.length) || dishes[0];
    expect(reservation).toBeTruthy();
    expect(dish).toBeTruthy();

    guestOtpOutbox.length = 0;
    const otpReq = await guestAgent
      .post('/api/public/guest/otp/request')
      .send({
        bookingNumber: reservation!.bookingNumber,
        phone: reservation!.guest_phone,
        channel: 'whatsapp',
      });
    expect(otpReq.status).toBe(200);
    const code = guestOtpOutbox[0]?.code;

    const otpVerify = await guestAgent
      .post('/api/public/guest/otp/verify')
      .send({
        bookingNumber: reservation!.bookingNumber,
        phone: reservation!.guest_phone,
        code,
      });
    expect(otpVerify.status).toBe(200);

    outbox.length = 0;
    const dishJson: any = dish!.toJSON();
    const orderRes = await guestAgent
      .post('/api/public/restaurant/orders')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        type: 'room_service',
        paymentMode: 'room_charge',
        roomNo: reservation!.rooms?.[0]?.roomNo,
        items: [
          {
            menuItemId: dishJson._id,
            quantity: 2,
            ...(dishJson.variations?.length ? { variationId: dishJson.variations[0]._id } : {}),
          },
        ],
        notes: 'Extra chutney',
      });
    expect(orderRes.status).toBe(201);
    const orderNumber = orderRes.body.orderNumber;

    await waitForAsyncJobs();

    const subjects = outbox.map((m) => m.subject);
    expect(subjects.some((s) => s.includes(`New food order ${orderNumber}`))).toBe(true);
    expect(subjects.some((s) => s.includes(`Food order received: ${orderNumber}`))).toBe(true);

    const feedRes = await adminAgent.get('/api/admin/notifications');
    expect(feedRes.status).toBe(200);
    expect(feedRes.body.items.some((n: any) => n.type === 'food_order' && n.referenceId === orderNumber)).toBe(true);
  });

  it('allows super admin to save SMTP configuration (masking password) and send a test email', async () => {
    const putRes = await adminAgent
      .put('/api/admin/system/email')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        host: 'smtp.hostinger.com',
        port: 465,
        secure: true,
        user: 'bookings@oasisresortskardu.com',
        pass: 'super-secret-smtp-pass',
        from: 'Oasis Resort <bookings@oasisresortskardu.com>',
        adminNotifyEmails: 'desk@oasisresortskardu.com',
        notifyOnBooking: true,
        notifyOnOrder: true,
        notifyOnAccount: true,
      });
    expect(putRes.status).toBe(200);
    expect(putRes.body.settings.host).toBe('smtp.hostinger.com');
    expect(putRes.body.settings.hasPass).toBe(true);
    expect(putRes.body.settings.pass).toBeUndefined();
    expect(putRes.body.adminRecipients).toContain('desk@oasisresortskardu.com');
    expect(putRes.body.adminRecipients).toContain('owner@oasisresort.pk');

    outbox.length = 0;
    const testRes = await adminAgent
      .post('/api/admin/system/email/test')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ to: 'desk@oasisresortskardu.com' });
    expect(testRes.status).toBe(200);
    expect(testRes.body.ok).toBe(true);
    expect(outbox.some((m) => m.to.includes('desk@oasisresortskardu.com') && m.subject.includes('Email & Alert Verification'))).toBe(true);
  });
});
