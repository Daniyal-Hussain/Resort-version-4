import { Op } from 'sequelize';
import AdminNotification from '../models/AdminNotification.js';
import { publish } from './events.js';

const MAX_STORED_NOTIFICATIONS = 200;

export async function pushAdminNotification({
  type = 'system',
  title,
  message = '',
  link = '/admin',
  referenceId = '',
}) {
  try {
    const cleanTitle = String(title || '').trim().slice(0, 160);
    if (!cleanTitle) return null;

    const record = await AdminNotification.create({
      type,
      title: cleanTitle,
      message: String(message || '').trim().slice(0, 500),
      link: String(link || '/admin').trim().slice(0, 240),
      referenceId: String(referenceId || '').trim().slice(0, 60),
      isRead: false,
    });

    publish('admin_notification', {
      notification: {
        id: record.id,
        _id: record._id,
        type: record.type,
        title: record.title,
        message: record.message,
        link: record.link,
        referenceId: record.referenceId,
        isRead: record.isRead,
        createdAt: record.createdAt,
      },
    });

    // Keep table bounded to recent notifications
    const count = await AdminNotification.count().catch(() => 0);
    if (count > MAX_STORED_NOTIFICATIONS) {
      const stale = await AdminNotification.findAll({
        attributes: ['id'],
        order: [['id', 'DESC']],
        offset: MAX_STORED_NOTIFICATIONS,
        limit: 100,
        raw: true,
      });
      if (stale.length) {
        await AdminNotification.destroy({
          where: { id: { [Op.in]: stale.map((r) => r.id) } },
        }).catch(() => {});
      }
    }

    return record;
  } catch (err) {
    console.error(`[admin-notification failed] ${err?.message || err}`);
    return null;
  }
}
