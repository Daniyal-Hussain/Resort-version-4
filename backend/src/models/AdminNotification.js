import { Base, bool, enumCol, text } from './_base.js';

export const NOTIFICATION_TYPES = [
  'booking',
  'food_order',
  'client_account',
  'payment_proof',
  'enquiry',
  'feedback',
  'blog',
  'system',
];

export class AdminNotification extends Base {}

AdminNotification.setup(
  {
    type: enumCol(NOTIFICATION_TYPES, 'system'),
    title: text({ len: 160, required: true }),
    message: text({ len: 500 }),
    link: text({ len: 240, def: '/admin' }),
    referenceId: text({ len: 60 }),
    isRead: bool(false),
  },
  { table: 'admin_notifications' },
);

export default AdminNotification;
