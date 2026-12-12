import { Router } from 'express';
import AdminNotification from '../../models/AdminNotification.js';
import { toId } from '../../models/_base.js';
import { bus } from '../../services/events.js';
import { int, notFound } from '../../utils/http.js';

const router = Router();

router.get('/', async (req, res) => {
  const limit = Math.min(Math.max(int(req.query.limit, 40), 1), 100);
  const [items, unreadCount] = await Promise.all([
    AdminNotification.findAll({
      order: [['createdAt', 'DESC'], ['id', 'DESC']],
      limit,
    }),
    AdminNotification.count({ where: { isRead: false } }),
  ]);
  res.json({ unreadCount, items });
});

router.post('/read-all', async (_req, res) => {
  await AdminNotification.update({ isRead: true }, { where: { isRead: false } });
  res.json({ ok: true, unreadCount: 0 });
});

router.post('/:id/read', async (req, res) => {
  const id = toId(req.params.id);
  if (!id) throw notFound('Notification not found.');
  const item = await AdminNotification.findByPk(id);
  if (!item) throw notFound('Notification not found.');
  if (!item.isRead) {
    item.isRead = true;
    await item.save();
  }
  const unreadCount = await AdminNotification.count({ where: { isRead: false } });
  res.json({ ok: true, item, unreadCount });
});

router.get('/stream', (req, res) => {
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();
  res.write('retry: 3000\n\n');

  const send = (event) => {
    if (event?.type === 'admin_notification') {
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    }
  };
  bus.on('event', send);
  const beat = setInterval(() => res.write(': ping\n\n'), 25000);
  req.on('close', () => {
    clearInterval(beat);
    bus.off('event', send);
  });
});

export default router;
