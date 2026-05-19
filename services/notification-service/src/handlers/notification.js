const { v4: uuidv4 } = require('uuid');
const { getDB } = require('../db');

// ── SEND NOTIFICATION ──────────────────────────────────────
const sendNotification = async (call, callback) => {
  try {
    const db = await getDB();
    const { user_id, ticket_id, type, message } = call.request;

    const notification = {
      notification_id: uuidv4(),
      user_id,
      ticket_id: ticket_id || '',
      type,
      message,
      status:  'SENT',
      sent_at: new Date().toISOString(),
    };

    await db.notifications.insert(notification);
    console.log(`[Notification] sent:`, notification);
    callback(null, { notification });

  } catch (err) {
    callback({ code: 13, message: err.message });
  }
};

// ── GET NOTIFICATION ───────────────────────────────────────
const getNotification = async (call, callback) => {
  try {
    const db = await getDB();
    const { notification_id } = call.request;

    const doc = await db.notifications
      .findOne({ selector: { notification_id } })
      .exec();

    if (!doc) return callback({ code: 5, message: 'Notification not found' });
    callback(null, { notification: doc.toJSON() });

  } catch (err) {
    callback({ code: 13, message: err.message });
  }
};

// ── GET USER NOTIFICATIONS ─────────────────────────────────
const getUserNotifications = async (call, callback) => {
  try {
    const db = await getDB();
    const { user_id } = call.request;

    const docs = await db.notifications
      .find({ selector: { user_id } })
      .exec();

    callback(null, { notifications: docs.map(d => d.toJSON()) });

  } catch (err) {
    callback({ code: 13, message: err.message });
  }
};

module.exports = {
  sendNotification,
  getNotification,
  getUserNotifications,
};