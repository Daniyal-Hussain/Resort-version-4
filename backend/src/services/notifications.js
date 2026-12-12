import { env } from '../config/env.js';
import { SUPER_ADMIN } from '../config/roles.js';
import Reservation from '../models/Reservation.js';
import RestaurantOrder from '../models/RestaurantOrder.js';
import Settings from '../models/Settings.js';
import User from '../models/User.js';
import { isEmail } from '../utils/http.js';
import { pushAdminNotification } from './adminNotifications.js';
import * as emails from './emails.js';
import { buildInvoice, invoicePdf } from './invoice.js';
import { deliver, notify } from './mail.js';
import {
  sendBookingCancellationWhatsApp,
  sendBookingConfirmationWhatsApp,
  sendCheckInWelcomeWhatsApp,
  sendCheckOutThankYouWhatsApp,
  sendPaymentDecisionWhatsApp,
} from './whatsapp.js';

// The one place that decides who gets which email & live admin alert, and when.
// Every function swallows its own errors so a mail problem never fails a booking,
// an order, a check-in, or a form submission.

async function hotelInfo() {
  const s = await Settings.current();
  return {
    name: s.name,
    address: s.address,
    phone: s.phone,
    email: s.email,
    checkInTime: s.checkInTime,
    checkOutTime: s.checkOutTime,
    mail: s.mail || {},
  };
}

function view(reservation, hotel) {
  return {
    bookingNumber: reservation.bookingNumber,
    source: reservation.source,
    guestName: reservation.guestName,
    guest: { phone: reservation.guest.phone, email: reservation.guest.email },
    checkIn: reservation.checkIn,
    checkOut: reservation.checkOut,
    checkInTime: hotel.checkInTime,
    checkOutTime: hotel.checkOutTime,
    nights: reservation.nights,
    adults: reservation.adults,
    children: reservation.children,
    rooms: reservation.rooms.map((room) => ({ type: room.type, roomNo: room.roomNo })),
    specialRequests: reservation.specialRequests,
    totalAmount: reservation.totalAmount,
    paid: reservation.paid,
    balance: reservation.balance,
  };
}

async function safely(label, job) {
  try {
    return await job();
  } catch (error) {
    console.error(`[mail ${label} failed] ${error.message}`);
    return null;
  }
}

export async function resolveAdminRecipients(hotelArg) {
  const hotel = hotelArg || (await hotelInfo().catch(() => null));
  const candidates = [];

  if (env.mail.explicitAdminTo) {
    candidates.push(...env.mail.adminTo);
  }
  const customList = String(hotel?.mail?.adminNotifyEmails || '')
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  candidates.push(...customList);

  if (hotel?.email) candidates.push(String(hotel.email).trim());

  try {
    const admins = await User.findAll({
      where: { role: SUPER_ADMIN, active: true },
      attributes: ['email'],
      raw: true,
    });
    for (const u of admins) {
      if (u?.email) candidates.push(String(u.email).trim());
    }
  } catch {
    /* ignore DB lookup errors during early bootstrap */
  }

  if (!candidates.length) {
    candidates.push(...env.mail.adminTo);
  }

  return Array.from(
    new Set(
      candidates
        .map((e) => String(e || '').trim().toLowerCase())
        .filter((e) => isEmail(e)),
    ),
  );
}

// New booking: guest gets confirmation (email + WhatsApp); admin gets email + live dashboard alert.
export function bookingCreated(reservation, { isNewClient = false } = {}) {
  return safely('booking', async () => {
    const hotel = await hotelInfo();
    const r = view(reservation, hotel);
    const recipients = await resolveAdminRecipients(hotel);
    const shouldEmailAdmin = hotel.mail?.notifyOnBooking !== false && (r.source !== 'desk' || isNewClient);

    const jobs = [
      notify({ to: r.guest.email, ...emails.bookingConfirmation(r, hotel) }),
      sendBookingConfirmationWhatsApp(reservation, hotel),
      pushAdminNotification({
        type: 'booking',
        title: `New Booking ${r.bookingNumber}`,
        message: `${r.guestName}${isNewClient ? ' (New Client)' : ''} · ${r.checkIn} (${r.nights} night${r.nights === 1 ? '' : 's'}) · Rs ${Math.round(r.totalAmount || 0).toLocaleString('en-PK')}`,
        link: '/admin/reservations',
        referenceId: r.bookingNumber,
      }),
    ];

    if (isNewClient) {
      jobs.push(
        pushAdminNotification({
          type: 'client_account',
          title: `New Client: ${r.guestName}`,
          message: `${r.guest.email} · ${r.guest.phone} registered via booking ${r.bookingNumber}`,
          link: '/admin/reservations',
          referenceId: r.bookingNumber,
        }),
      );
      if (hotel.mail?.notifyOnAccount !== false && recipients.length) {
        jobs.push(
          notify({
            to: recipients,
            ...emails.adminNewClientAccount(
              {
                kind: 'guest',
                name: r.guestName,
                email: r.guest.email,
                detail: r.guest.phone,
                reference: r.bookingNumber,
              },
              hotel,
            ),
          }),
        );
      }
    }

    if (shouldEmailAdmin && recipients.length) {
      jobs.push(notify({ to: recipients, ...emails.adminNewBooking(r, hotel, { isNewClient }) }));
    }

    return Promise.all(jobs);
  });
}

// New food order: admin gets live dashboard alert + email; guest gets confirmation email if on file.
export function orderCreated(order, reservation) {
  return safely('food-order', async () => {
    const hotel = await hotelInfo();
    const recipients = await resolveAdminRecipients(hotel);
    const guestEmail = reservation?.guest?.email || '';
    const locationLabel = order.roomNo ? `Room ${order.roomNo}` : order.table ? `Table ${order.table}` : 'Dining';

    const jobs = [
      pushAdminNotification({
        type: 'food_order',
        title: `New Food Order ${order.orderNumber}`,
        message: `${order.guestName || 'Guest'} (${locationLabel}) · ${(order.items || []).length} item${(order.items || []).length === 1 ? '' : 's'} · Rs ${Math.round(order.total || 0).toLocaleString('en-PK')}`,
        link: '/admin/restaurant/orders',
        referenceId: order.orderNumber,
      }),
    ];

    if (order.source === 'guest' && hotel.mail?.notifyOnOrder !== false && recipients.length) {
      jobs.push(notify({ to: recipients, ...emails.adminNewFoodOrder(order, hotel) }));
    }
    if (order.source === 'guest' && isEmail(guestEmail)) {
      jobs.push(notify({ to: guestEmail, ...emails.guestOrderConfirmation(order, hotel) }));
    }

    return Promise.all(jobs);
  });
}

export function guestPortalAccessed(reservation) {
  return safely('guest-portal-login', async () => {
    return pushAdminNotification({
      type: 'client_account',
      title: `Guest Verified Portal: ${reservation.guestName}`,
      message: `Booking ${reservation.bookingNumber} verified via OTP`,
      link: '/admin/reservations',
      referenceId: reservation.bookingNumber,
    });
  });
}

export function bookingCancelled(reservation) {
  return safely('cancellation', async () => {
    const hotel = await hotelInfo();
    return Promise.all([
      notify({ to: reservation.guest.email, ...emails.bookingCancelled(view(reservation, hotel), hotel) }),
      sendBookingCancellationWhatsApp(reservation, hotel),
    ]);
  });
}

export function guestCheckedIn(reservation) {
  return safely('welcome', async () => {
    const hotel = await hotelInfo();
    return Promise.all([
      notify({ to: reservation.guest.email, ...emails.guestWelcome(view(reservation, hotel), hotel) }),
      sendCheckInWelcomeWhatsApp(reservation, hotel),
    ]);
  });
}

export function guestCheckedOut(reservation) {
  return safely('checkout', async () => {
    const hotel = await hotelInfo();
    const invoice = await buildInvoice(reservation.id);
    return Promise.all([
      notify({
        to: reservation.guest.email,
        ...emails.thankYou(view(reservation, hotel), hotel, invoice.invoiceNumber),
        attachments: [{ filename: `${invoice.invoiceNumber}.pdf`, content: invoicePdf(invoice), contentType: 'application/pdf' }],
      }),
      sendCheckOutThankYouWhatsApp(reservation, hotel, invoice.invoiceNumber),
    ]);
  });
}

export function enquiryCreated(enquiry) {
  return safely('enquiry', async () => {
    const hotel = await hotelInfo();
    const recipients = await resolveAdminRecipients(hotel);
    return Promise.all([
      notify({ to: enquiry.email, ...emails.enquiryReceived(enquiry, hotel) }),
      ...(recipients.length ? [notify({ to: recipients, ...emails.adminNewEnquiry(enquiry, hotel) })] : []),
      pushAdminNotification({
        type: 'enquiry',
        title: `New ${enquiry.topic} Enquiry`,
        message: `From ${enquiry.name} (${enquiry.email})`,
        link: '/admin/enquiries',
        referenceId: String(enquiry.id || ''),
      }),
    ]);
  });
}

export async function sendEnquiryReply(enquiry, message) {
  const hotel = await hotelInfo();
  return deliver({ to: enquiry.email, replyTo: hotel.email, ...emails.enquiryReply({ ...enquiry.toObject(), reply: message }, hotel) });
}

export function feedbackReceived(feedback) {
  return safely('feedback', async () => {
    const hotel = await hotelInfo();
    const recipients = await resolveAdminRecipients(hotel);
    return Promise.all([
      ...(recipients.length ? [notify({ to: recipients, ...emails.adminNewFeedback(feedback, hotel) })] : []),
      pushAdminNotification({
        type: 'feedback',
        title: `New ${feedback.rating}★ Guest Feedback`,
        message: `${feedback.guestName}: ${String(feedback.comment || '').slice(0, 120)}`,
        link: '/admin/feedback',
        referenceId: String(feedback.id || ''),
      }),
    ]);
  });
}

export function blogSubmitted(post, reservation) {
  return safely('blog', async () => {
    const hotel = await hotelInfo();
    const recipients = await resolveAdminRecipients(hotel);
    const guest = { name: reservation.guestName };
    return Promise.all([
      notify({ to: reservation.guest.email, ...emails.blogReceived(post, guest, hotel) }),
      ...(recipients.length ? [notify({ to: recipients, ...emails.adminNewBlog(post, hotel) })] : []),
      pushAdminNotification({
        type: 'blog',
        title: 'New Guest Story for Review',
        message: `"${post.title}" by ${reservation.guestName}`,
        link: '/admin/blog',
        referenceId: String(post.id || ''),
      }),
    ]);
  });
}

export function blogDecided(post) {
  return safely('blog decision', async () => {
    const reservation = await Reservation.findByPk(post.reservation);
    if (!reservation) return null;
    const hotel = await hotelInfo();
    const guest = { name: reservation.guestName };
    const mail = post.status === 'published' ? emails.blogPublished(post, guest, hotel) : emails.blogDeclined(post, guest, hotel);
    return notify({ to: reservation.guest.email, ...mail });
  });
}

export function paymentProofSubmitted(claim, reservation) {
  return safely('payment proof', async () => {
    const hotel = await hotelInfo();
    const recipients = await resolveAdminRecipients(hotel);
    return Promise.all([
      ...(recipients.length ? [notify({ to: recipients, replyTo: reservation?.guest?.email, ...emails.adminPaymentProof(claim, hotel) })] : []),
      pushAdminNotification({
        type: 'payment_proof',
        title: `Payment Proof: Rs ${Math.round(claim.amount || 0).toLocaleString('en-PK')}`,
        message: `${claim.guestName} · ${claim.method} (${claim.reference})`,
        link: '/admin/payment-proofs',
        referenceId: String(claim.reference || ''),
      }),
    ]);
  });
}

export function paymentProofDecided(claim) {
  return safely('payment decision', async () => {
    let guest;
    if (claim.target === 'reservation') {
      const reservation = await Reservation.findByPk(claim.reservation);
      if (reservation) {
        guest = {
          name: reservation.guestName,
          email: reservation.guest.email,
          phone: reservation.guest.phone,
          bookingNumber: reservation.bookingNumber,
        };
      }
    } else {
      const order = await RestaurantOrder.findByPk(claim.order);
      const reservation = order?.reservation ? await Reservation.findByPk(order.reservation) : null;
      if (reservation) {
        guest = {
          name: reservation.guestName,
          email: reservation.guest.email,
          phone: reservation.guest.phone,
          bookingNumber: reservation.bookingNumber,
        };
      }
    }
    if (!guest?.email && !guest?.phone) return null;
    const hotel = await hotelInfo();
    const jobs = [];
    if (guest.email) {
      const mail = claim.status === 'confirmed' ? emails.paymentConfirmed(claim, guest, hotel) : emails.paymentDeclined(claim, guest, hotel);
      jobs.push(notify({ to: guest.email, ...mail }));
    }
    if (guest.phone) {
      jobs.push(sendPaymentDecisionWhatsApp(claim, guest, hotel));
    }
    return Promise.all(jobs);
  });
}

export function passwordResetRequested(user, link, minutes) {
  return safely('password reset', async () => {
    const hotel = await hotelInfo();
    return notify({ to: user.email, ...emails.passwordReset(user, link, minutes, hotel) });
  });
}

export function passwordWasChanged(user) {
  return safely('password changed', async () => {
    const hotel = await hotelInfo();
    return notify({ to: user.email, ...emails.passwordChanged(user, hotel) });
  });
}

export function staffAccountCreated(user) {
  return safely('staff welcome', async () => {
    const hotel = await hotelInfo();
    const recipients = (await resolveAdminRecipients(hotel)).filter((e) => e !== String(user.email || '').toLowerCase());
    const jobs = [
      notify({ to: user.email, ...emails.staffWelcome(user, hotel) }),
      pushAdminNotification({
        type: 'client_account',
        title: `New Account: ${user.name}`,
        message: `${user.email} (${user.role})`,
        link: '/admin/users',
        referenceId: String(user.id || ''),
      }),
    ];
    if (hotel.mail?.notifyOnAccount !== false && recipients.length) {
      jobs.push(
        notify({
          to: recipients,
          ...emails.adminNewClientAccount(
            {
              kind: 'staff',
              name: user.name,
              email: user.email,
              detail: user.role,
            },
            hotel,
          ),
        }),
      );
    }
    return Promise.all(jobs);
  });
}
