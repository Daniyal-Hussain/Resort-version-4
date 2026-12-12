import { Router } from 'express';
import Settings from '../../models/Settings.js';
import { getBackupStatus, listBackups, resolveBackupDownloadPath, runDatabaseBackup } from '../../services/backup.js';
import { deliver, getMailStatus, resetMailerCache, verifyMail } from '../../services/mail.js';
import { checkSystemHealth, sendUptimeAlert } from '../../services/monitoring.js';
import { resolveAdminRecipients } from '../../services/notifications.js';
import { badRequest, int, isEmail, text } from '../../utils/http.js';

const router = Router();

router.get('/status', async (_req, res) => {
  const health = await checkSystemHealth();
  res.json(health);
});

async function buildEmailPayload() {
  const [settings, status, adminRecipients] = await Promise.all([
    Settings.current(),
    getMailStatus(),
    resolveAdminRecipients(),
  ]);
  const m = settings.mail || {};
  return {
    ...status,
    adminRecipients,
    hotelEmail: settings.email || '',
    settings: {
      host: m.host || '',
      port: Number(m.port) || 587,
      secure: Boolean(m.secure),
      user: m.user || '',
      hasPass: Boolean(m.pass),
      from: m.from || '',
      adminNotifyEmails: m.adminNotifyEmails || '',
      notifyOnBooking: m.notifyOnBooking !== false,
      notifyOnOrder: m.notifyOnOrder !== false,
      notifyOnAccount: m.notifyOnAccount !== false,
    },
  };
}

router.get('/email', async (_req, res) => {
  res.json(await buildEmailPayload());
});

router.put('/email', async (req, res) => {
  const body = req.body || {};
  const settings = await Settings.current();
  const current = settings.mail || {};

  const host = body.host !== undefined ? text(body.host, 160) : String(current.host || '');
  const port = body.port !== undefined ? int(body.port, 587) : Number(current.port) || 587;
  if (port < 1 || port > 65535) throw badRequest('SMTP port must be between 1 and 65535.');

  const user = body.user !== undefined ? text(body.user, 160) : String(current.user || '');
  const from = body.from !== undefined ? text(body.from, 200) : String(current.from || '');
  const secure = body.secure !== undefined ? Boolean(body.secure) : Boolean(current.secure);

  let pass = String(current.pass || '');
  if (body.clearPass === true) {
    pass = '';
  } else if (typeof body.pass === 'string' && body.pass.length > 0) {
    pass = body.pass.slice(0, 240);
  }

  let adminNotifyEmails = String(current.adminNotifyEmails || '');
  if (body.adminNotifyEmails !== undefined) {
    const rawList = String(body.adminNotifyEmails || '')
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    for (const addr of rawList) {
      if (!isEmail(addr)) throw badRequest(`Invalid notification email address: ${addr}`);
    }
    adminNotifyEmails = rawList.join(', ');
  }

  settings.mail = {
    host,
    port,
    secure,
    user,
    pass,
    from,
    adminNotifyEmails,
    notifyOnBooking: body.notifyOnBooking !== undefined ? Boolean(body.notifyOnBooking) : current.notifyOnBooking !== false,
    notifyOnOrder: body.notifyOnOrder !== undefined ? Boolean(body.notifyOnOrder) : current.notifyOnOrder !== false,
    notifyOnAccount: body.notifyOnAccount !== undefined ? Boolean(body.notifyOnAccount) : current.notifyOnAccount !== false,
  };
  await settings.save();
  resetMailerCache();

  res.json(await buildEmailPayload());
});

router.post('/email/test', async (req, res) => {
  const customTo = text(req.body?.to, 160);
  if (customTo && !isEmail(customTo)) {
    throw badRequest('Enter a valid recipient email address.');
  }

  const recipients = customTo ? [customTo] : await resolveAdminRecipients();
  if (!recipients.length) {
    throw badRequest('Add at least one Admin Notification Email or set a Hotel Email first.');
  }

  const settings = await Settings.current();
  const verify = await verifyMail();
  if (!verify.ok) {
    return res.json({
      ok: false,
      verify,
      recipients,
      message: verify.error || 'SMTP verification failed.',
      status: await buildEmailPayload(),
    });
  }

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const hotelName = settings.name || 'Oasis Resort Skardu';
  const actor = req.user?.email || 'super_admin';
  const nowIso = new Date().toISOString();

  const delivery = await deliver({
    to: recipients,
    subject: `${hotelName} — Email & Alert Verification`,
    text: `Your SMTP mail server is configured and working properly.\n\nTriggered by: ${actor}\nActive admin recipients: ${recipients.join(', ')}\nTime: ${nowIso}`,
    html: `<div style="font-family:Segoe UI,Arial,sans-serif;line-height:1.6;color:#1f2937">
      <h2 style="margin:0 0 8px;color:#1a2744">${esc(hotelName)} — Email Verification</h2>
      <p>Your SMTP notification system is connected and delivering email.</p>
      <p><strong>Triggered by:</strong> ${esc(actor)}<br/>
      <strong>Recipients:</strong> ${esc(recipients.join(', '))}<br/>
      <strong>Time:</strong> ${esc(nowIso)}</p>
    </div>`,
  });


  res.json({
    ok: delivery.ok,
    verify,
    delivery,
    recipients,
    message: delivery.ok
      ? `Test email accepted for ${recipients.join(', ')}.`
      : delivery.userMessage || 'Test email failed.',
    status: await buildEmailPayload(),
  });
});

router.get('/backups', async (_req, res) => {
  const [status, items] = await Promise.all([getBackupStatus(), listBackups()]);
  res.json({ status, items });
});

router.post('/backups/run', async (req, res) => {
  const result = await runDatabaseBackup({ triggeredBy: `admin:${req.user?.email || 'manual'}` });
  res.status(201).json(result);
});

router.get('/backups/:filename', async (req, res) => {
  const filePath = await resolveBackupDownloadPath(req.params.filename);
  res.download(filePath, req.params.filename);
});

router.post('/alerts/test', async (req, res) => {
  const result = await sendUptimeAlert({
    key: 'manual_test',
    severity: 'info',
    title: 'Manual Uptime Alert Verification',
    message: `Triggered from Admin System Console by ${req.user?.email || 'super_admin'}.`,
    details: { environment: process.env.NODE_ENV || 'development' },
    force: true,
  });
  res.json(result);
});

export default router;
