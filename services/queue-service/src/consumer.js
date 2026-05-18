const { Kafka } = require('kafkajs');

const kafka = new Kafka({
  clientId: 'queue-service',
  brokers: [process.env.KAFKA_BROKERS || 'localhost:9092']
});

const consumer = kafka.consumer({ groupId: 'queue-group' });

async function startConsumer() {
  try {
    await consumer.connect();
    console.log('✅ [Queue Service] Kafka Consumer connected!');

    // Subscribe to user.registered events (optional, for tracking user tickets)
    await consumer.subscribe({ 
      topics: ['user.registered'],
      fromBeginning: false 
    });

    await consumer.run({
      eachMessage: async ({ topic, message }) => {
        const event = JSON.parse(message.value.toString());
        console.log(`📥 [Queue Service] topic="${topic}":`, event);

        // 🟢 USER REGISTERED
        if (topic === 'user.registered') {
          // You can add user tracking logic here if needed
          console.log(`✅ User registered tracked: ${event.user_id} (${event.name})`);
        }
      },
    });

  } catch (err) {
    console.warn(`[Queue Service Kafka Consumer] unavailable: ${err.message}`);
  }
}

process.on('SIGINT', async () => {
  await consumer.disconnect();
  console.log('[Queue Service] Kafka consumer disconnected');
  process.exit(0);
});

module.exports = { startConsumer };
