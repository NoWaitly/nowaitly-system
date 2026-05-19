const { Kafka } = require('kafkajs');
const { v4: uuidv4 } = require('uuid');
const { getDB } = require('./db');

const kafka = new Kafka({
  clientId: 'notification-service',
  brokers: [process.env.KAFKA_BROKER || 'localhost:9092']
});

const consumer = kafka.consumer({ groupId: 'notification-group' });

async function saveNotification(db, data) {
  const notification = {
    notification_id: uuidv4(),
    user_id: data.user_id || '',
    ticket_id: data.ticket_id || '',
    type: data.type || 'PUSH',
    message: data.message || '',
    status: 'SENT',
    sent_at: new Date().toISOString(),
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

    // Subscribe to multiple topics
    await consumer.subscribe({ 
      topics: ['ticket.called', 'user.registered', 'ticket.created'],
      fromBeginning: false 
    });

    await consumer.run({
      eachMessage: async ({ topic, message }) => {
        let data;

        try {
          data = JSON.parse(message.value.toString());
        } catch (err) {
          console.error('[Notification] Invalid message format:', err.message);
          return;
        }

        console.log(`[Kafka Consumer] topic="${topic}":`, data);

        // 🎫 TICKET CALLED - Send notification to user
        if (topic === 'ticket.called') {
          await saveNotification(db, {
            user_id: data.user_id,
            ticket_id: data.ticket_id,
            type: 'PUSH',
            message: `🎫 Votre ticket #${data.number} est appelé ! Veuillez vous présenter au guichet.`,
          });
          console.log('✅ Push notification sent for ticket.called');
        }

        // 👤 USER REGISTERED - Send welcome email
        if (topic === 'user.registered') {
          await saveNotification(db, {
            user_id: data.user_id,
            type: 'EMAIL',
            message: `👋 Bienvenue ${data.name}! 🎉 Votre compte NoWaitly a été créé avec succès. Email: ${data.email}`,
          });
          console.log('✅ Welcome email sent for user.registered');
        }

        // 🎫 TICKET CREATED - Optional: send confirmation to user
        if (topic === 'ticket.created') {
          await saveNotification(db, {
            user_id: data.user_id,
            ticket_id: data.ticket_id,
            type: 'PUSH',
            message: `✅ Ticket #${data.number} créé. Type de service: ${data.service_type}. Merci de patienter.`,
          });
          console.log('✅ Confirmation notification sent for ticket.created');
        }
      },
    });

  } catch (err) {
    console.warn(`[Kafka Consumer] unavailable: ${err.message}`);
  }
}

process.on('SIGINT', async () => {
  await consumer.disconnect();
  console.log('Kafka consumer disconnected');
  process.exit(0);
});

module.exports = { startConsumer };