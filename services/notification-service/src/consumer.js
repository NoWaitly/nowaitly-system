const { Kafka } = require('kafkajs');
const { v4: uuidv4 } = require('uuid');
const { getDB } = require('./db');

const kafka = new Kafka({ 
  clientId: 'notification-service', 
  brokers: ['localhost:9092'] 
});

const consumer = kafka.consumer({ groupId: 'notification-group' });

async function saveNotification(db, data) {
  const notification = {
    notification_id: uuidv4(),
    user_id:  data.user_id  || '',
    ticket_id: data.ticket_id || '',
    type:     data.type    || 'PUSH',
    message:  data.message || '',
    status:   'SENT',
    sent_at:  new Date().toISOString(),
  };

  await db.notifications.insert(notification);
  console.log(`[Notification] saved:`, notification);
  return notification;
}

async function startConsumer() {
  const db = await getDB();

  try {
    await consumer.connect();
    console.log('✅ Kafka Consumer connected !');

    // 🎯 Subscribe to topics
    await consumer.subscribe({ 
      topics: ['ticket.called', 'user.registered'], 
      fromBeginning: false 
    });

    await consumer.run({
      eachMessage: async ({ topic, message }) => {
        const data = JSON.parse(message.value.toString());
        console.log(`[Kafka Consumer] topic="${topic}":`, data);

        // 🎫 ticket.called → notifie le client
        if (topic === 'ticket.called') {
          await saveNotification(db, {
            user_id:   data.user_id,
            ticket_id: data.ticket_id,
            type:      'PUSH',
            message:   `🎫 Votre ticket #${data.number} est appelé ! Rendez-vous au guichet.`,
          });
        }

        // 👤 user.registered → email de bienvenue
        if (topic === 'user.registered') {
          await saveNotification(db, {
            user_id:   data.user_id,
            ticket_id: '',
            type:      'EMAIL',
            message:   `👋 Bienvenue ${data.name} ! Votre compte a été créé avec succès.`,
          });
        }
      },
    });

  } catch (err) {
    console.warn(`[Kafka Consumer] unavailable: ${err.message}`);
  }
}

module.exports = { startConsumer };