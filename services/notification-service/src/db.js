const { createRxDatabase, addRxPlugin } = require('rxdb');
const { getRxStorageMemory } = require('rxdb/plugins/storage-memory');
const { RxDBDevModePlugin } = require('rxdb/plugins/dev-mode');
const { wrappedValidateAjvStorage } = require('rxdb/plugins/validate-ajv');
// Add dev-mode plugin
addRxPlugin(RxDBDevModePlugin);

// 📋 Schema de notification
const notificationSchema = {
  version: 0,
  primaryKey: 'notification_id',
  type: 'object',
  properties: {
    notification_id: { type: 'string', maxLength: 100 },
    user_id:         { type: 'string' },
    ticket_id:       { type: 'string' },
    type:            { type: 'string' },
    message:         { type: 'string' },
    status:          { type: 'string' },
    sent_at:         { type: 'string' },
  },
  required: ['notification_id', 'user_id', 'type', 'message', 'status'],
};

let db = null;

async function getDB() {
  if (db) return db;

    db = await createRxDatabase({
        name: 'notificationdb',
        storage: wrappedValidateAjvStorage({storage: getRxStorageMemory()}),
        ignoreDuplicate: true,
    });

  await db.addCollections({
    notifications: { schema: notificationSchema },
  });

  console.log('✅ RxDB connected !');
  return db;
}

module.exports = { getDB };