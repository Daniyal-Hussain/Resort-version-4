// Sends one test email using SMTP from .env OR Admin Settings DB:
//   npm run mail:test -- someone@example.com
// With no address it sends to the resolved admin recipients.
import { bootstrapBackend } from '../bootstrap.js';
import { disconnectDb } from '../config/db.js';
import { deliver, getMailStatus, verifyMail } from '../services/mail.js';
import { resolveAdminRecipients } from '../services/notifications.js';

try {
  await bootstrapBackend();
  const status = await getMailStatus();
  const recipients = process.argv[2] ? [process.argv[2]] : await resolveAdminRecipients();

  console.log(
    `Mode: ${status.mode}${
      status.mode === 'smtp'
        ? ` (${status.host}:${status.port}, secure=${status.secure}, user=${status.user || 'none'}, source=${status.source})`
        : ''
    }`,
  );
  console.log(`From: ${status.from}`);
  console.log(`To:   ${recipients.join(', ') || '(none)'}`);

  const check = await verifyMail();
  if (!check.ok) {
    console.error(`FAILED: ${check.error}`);
    process.exitCode = 1;
  } else {
    const info = await deliver({
      to: recipients,
      subject: 'Oasis Resort Skardu — SMTP Email Test',
      text: 'Your Oasis Resort Skardu SMTP mail server is configured and sending correctly.',
      html: '<p>Your <b>Oasis Resort Skardu</b> SMTP mail server is configured and sending correctly.</p>',
    });
    if (info.ok) {
      console.log(`Sent successfully to ${recipients.join(', ')}. Server response: ${info.response || 'accepted'}`);
    } else {
      console.error(`FAILED (${info.category}): ${info.userMessage || info.detail}`);
      process.exitCode = 1;
    }
  }
} catch (error) {
  console.error(`FAILED: ${error.message}`);
  process.exitCode = 1;
} finally {
  await disconnectDb().catch(() => {});
}
