import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

// Modes:
//   smtp    SMTP_HOST is set (via env or Settings DB): real delivery through nodemailer.
//   memory  MAIL_TRANSPORT=memory: nothing leaves the process; messages collect in `outbox` (tests).
//   log     no SMTP configured: the app runs, nothing is delivered, and callers are told so.
const isMemoryTransport = process.env.MAIL_TRANSPORT === 'memory';
const defaultMode = isMemoryTransport ? 'memory' : env.mail.host ? 'smtp' : 'log';

export const outbox = [];
const recentDeliveries = [];
const MAX_DELIVERY_LOG = 25;

function recordDelivery(entry) {
  recentDeliveries.unshift({
    at: new Date().toISOString(),
    ...entry,
  });
  if (recentDeliveries.length > MAX_DELIVERY_LOG) {
    recentDeliveries.length = MAX_DELIVERY_LOG;
  }
}

export const FAILURE_TEXT = {
  config: 'Email is not set up on the server yet. Configure SMTP in Admin -> System & Backups or .env.',
  auth: 'The mail server refused the sign-in. Check SMTP Username and Password / App Password.',
  network: 'The mail server could not be reached. Check SMTP host, port, and internet connection.',
  recipient: 'The mail server rejected this email address. Check that the address is correct.',
  rejected: 'The mail server did not accept the message. Try again, or contact the guest another way.',
  unknown: 'The email could not be sent because of an unexpected problem. Try again shortly.',
};

export function classifyMailError(error) {
  const code = String(error?.code || '');
  const status = Number(error?.responseCode) || 0;
  const command = String(error?.command || '');
  if (code === 'ECONFIG') return 'config';
  if (code === 'EAUTH' || status === 535 || status === 534 || status === 530 || command === 'AUTH PLAIN' || command === 'AUTH LOGIN') return 'auth';
  if (['ECONNECTION', 'ETIMEDOUT', 'ESOCKET', 'ECONNREFUSED', 'ECONNRESET', 'ENOTFOUND', 'EDNS', 'ETLS', 'EHOSTUNREACH'].includes(code)) return 'network';
  if (code === 'EENVELOPE' || /^RCPT/i.test(command) || status === 550 || status === 551 || status === 553 || status === 552) return 'recipient';
  if (code === 'EMESSAGE' || /^DATA/i.test(command) || (status >= 500 && status < 600)) return 'rejected';
  return 'unknown';
}

function logFailure(context, error, category) {
  console.error(`[mail ${category}] ${context} | code=${error?.code || '-'} command=${error?.command || '-'} responseCode=${error?.responseCode || '-'} response=${JSON.stringify(String(error?.response || '').slice(0, 200))} message=${JSON.stringify(String(error?.message || '').slice(0, 200))}`);
}

export function createMailer(config, mode = 'smtp') {
  const transport = mode === 'smtp'
    ? nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: config.user ? { user: config.user, pass: config.pass } : undefined,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
      pool: true,
    })
    : nodemailer.createTransport({ jsonTransport: true });
  let simulated = null;

  async function deliver({ to, subject, html, text, attachments, replyTo }) {
    const recipients = [].concat(to).filter(Boolean);
    if (!recipients.length) {
      recordDelivery({ to: [], subject, ok: false, category: 'recipient', mode });
      return { ok: false, category: 'recipient', accepted: [], rejected: [], userMessage: FAILURE_TEXT.recipient };
    }
    if (mode === 'log') {
      recordDelivery({ to: recipients, subject, ok: false, category: 'config', mode, detail: 'SMTP host not configured' });
      return { ok: false, category: 'config', accepted: [], rejected: recipients, userMessage: FAILURE_TEXT.config, notSent: true };
    }
    if (mode === 'smtp' && config.user && !config.pass) {
      recordDelivery({ to: recipients, subject, ok: false, category: 'config', mode, detail: 'SMTP password empty' });
      return { ok: false, category: 'config', accepted: [], rejected: recipients, userMessage: FAILURE_TEXT.config, detail: 'SMTP_USER is set but SMTP_PASS is empty.' };
    }

    try {
      if (simulated) {
        const error = simulated;
        simulated = null;
        throw error;
      }
      const info = await transport.sendMail({ from: config.from, to: recipients, subject, html, text, attachments, replyTo });
      const smtp = mode === 'smtp';
      const accepted = smtp ? (info.accepted || []).map(String) : recipients;
      const rejected = smtp ? (info.rejected || []).map(String) : [];
      if (mode === 'memory') outbox.push({ to: recipients, subject, html, text, attachments: (attachments || []).map((a) => a.filename), replyTo });
      if (!accepted.length || rejected.length) {
        console.error(`[mail recipient] subject=${JSON.stringify(subject)} accepted=${accepted.length} rejected=${JSON.stringify(rejected)} response=${JSON.stringify(String(info.response || '').slice(0, 200))}`);
        recordDelivery({ to: recipients, subject, ok: false, category: 'recipient', mode, detail: info.response });
        return { ok: false, category: 'recipient', accepted, rejected, userMessage: FAILURE_TEXT.recipient, response: info.response };
      }
      recordDelivery({ to: accepted, subject, ok: true, category: 'sent', mode, messageId: info.messageId });
      return { ok: true, accepted, rejected, messageId: info.messageId, response: info.response };
    } catch (error) {
      const category = classifyMailError(error);
      logFailure(`subject=${JSON.stringify(subject)}`, error, category);
      recordDelivery({ to: recipients, subject, ok: false, category, mode, detail: error.code || error.message });
      return { ok: false, category, accepted: [], rejected: recipients, userMessage: FAILURE_TEXT[category], detail: error.code || error.message };
    }
  }

  async function verify() {
    if (mode === 'log') return { ok: false, mode, category: 'config', error: FAILURE_TEXT.config };
    if (mode === 'memory') return { ok: true, mode };
    if (config.user && !config.pass) return { ok: false, mode, category: 'config', error: 'SMTP username is set without a password / App Password.' };
    try {
      await transport.verify();
      return { ok: true, mode };
    } catch (error) {
      const category = classifyMailError(error);
      logFailure('startup verify', error, category);
      return { ok: false, mode, category, error: FAILURE_TEXT[category] };
    }
  }

  function close() {
    try {
      transport.close?.();
    } catch {
      /* ignore */
    }
  }

  return {
    mode,
    deliver,
    verify,
    close,
    simulateFailure(error) { if (mode === 'memory') simulated = error; },
  };
}

// Memory-mode singleton (used by tests) or dynamic env/DB-backed mailer in runtime
const staticMailer = createMailer(env.mail, defaultMode);
let cachedKey = '';
let cachedDynamicMailer = null;

async function resolveActiveConfig() {
  if (isMemoryTransport) {
    return { mode: 'memory', source: 'memory', config: env.mail };
  }
  if (env.mail.host) {
    return { mode: 'smtp', source: 'env', config: env.mail };
  }
  try {
    const { default: Settings } = await import('../models/Settings.js');
    const settings = await Settings.current();
    const m = settings?.mail || {};
    const host = String(m.host || '').trim();
    if (host) {
      const port = Number(m.port) || 587;
      const user = String(m.user || '').trim();
      const pass = String(m.pass || '');
      const from = String(m.from || '').trim() || (user ? `${settings.name || 'Oasis Resort Skardu'} <${user}>` : env.mail.from);
      return {
        mode: 'smtp',
        source: 'settings',
        config: {
          host,
          port,
          secure: Boolean(m.secure) || port === 465,
          user,
          pass,
          from,
        },
      };
    }
  } catch {
    /* Settings table may not exist before bootstrap; fall through to log mode */
  }
  return { mode: 'log', source: 'none', config: env.mail };
}

async function getActiveMailer() {
  if (isMemoryTransport) return staticMailer;
  const resolved = await resolveActiveConfig();
  const key = `${resolved.mode}:${resolved.config.host}:${resolved.config.port}:${resolved.config.secure}:${resolved.config.user}:${resolved.config.pass}:${resolved.config.from}`;
  if (cachedDynamicMailer && cachedKey === key) return cachedDynamicMailer;
  if (cachedDynamicMailer) cachedDynamicMailer.close();
  cachedKey = key;
  cachedDynamicMailer = createMailer(resolved.config, resolved.mode);
  return cachedDynamicMailer;
}

export function resetMailerCache() {
  if (cachedDynamicMailer) {
    cachedDynamicMailer.close();
    cachedDynamicMailer = null;
  }
  cachedKey = '';
}

export async function getMailStatus() {
  const resolved = await resolveActiveConfig();
  return {
    mode: resolved.mode,
    source: resolved.source,
    host: resolved.config.host || '',
    port: Number(resolved.config.port) || 587,
    secure: Boolean(resolved.config.secure),
    user: resolved.config.user || '',
    hasPass: Boolean(resolved.config.pass),
    from: resolved.config.from || env.mail.from,
    recentDeliveries: [...recentDeliveries],
  };
}

export const mailMode = defaultMode;
export const simulateFailure = staticMailer.simulateFailure;

export async function deliver(message) {
  const active = await getActiveMailer();
  return active.deliver(message);
}

export async function verifyMail() {
  const active = await getActiveMailer();
  return active.verify();
}

export async function sendMail(message) {
  const result = await deliver(message);
  if (!result.ok) throw Object.assign(new Error(result.detail || result.userMessage), { category: result.category, result });
  return result;
}

export async function notify(message) {
  const result = await deliver(message);
  if (!result.ok) {
    const why = result.notSent ? 'SMTP is not configured, message not sent' : `${result.category}`;
    console.error(`[mail not delivered] ${why} | to=${[].concat(message.to).join(',')} subject=${JSON.stringify(message.subject)}`);
    return null;
  }
  return result;
}
