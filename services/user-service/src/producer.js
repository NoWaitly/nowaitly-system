const { Kafka } = require('kafkajs');

const kafka = new Kafka({
  clientId: process.env.KAFKA_CLIENT_ID || 'nowaitly-system',
  brokers: [process.env.KAFKA_BROKERS || 'localhost:9092'],
});

const producer = kafka.producer();
let kafkaReady = false;

const connectProducer = async () => {
  if (!kafkaReady) {
    await producer.connect();
    kafkaReady = true;
    console.log('[User] Kafka producer connected');
  }
};

// Generic publish event function
const publishEvent = async (topic, data) => {
  try {
    if (!kafkaReady) await connectProducer();
    
    const message = {
      value: JSON.stringify(data),
    };
    
    // Add key for partitioning if user_id is available
    if (data.user_id) message.key = String(data.user_id);
    
    await producer.send({
      topic,
      messages: [message],
    });
    console.log(`[User] Published ${topic}:`, data);
  } catch (err) {
    console.error(`[User] Error publishing to ${topic}:`, err.message);
  }
};

const publishUserRegistered = async (userData) => {
  await publishEvent('user.registered', {
    user_id: userData.user_id,
    name: userData.name,
    email: userData.email,
    created_at: userData.created_at,
  });
};

module.exports = { 
  connectProducer, 
  publishEvent,
  publishUserRegistered 
};