const { Kafka } = require('kafkajs');

const kafka = new Kafka({ clientId: 'queue-service', brokers: ['localhost:9092'] });
const producer = kafka.producer();
let connected = false;

async function publishEvent(topic, data) {
  try {
    if (!connected) { await producer.connect(); connected = true; }
    await producer.send({ topic, messages: [{ value: JSON.stringify(data) }] });
    console.log(`[Kafka Producer] topic="${topic}":`, data);
  } catch (err) {
    console.warn(`[Kafka Producer] unavailable: ${err.message}`);
  }
}

module.exports = { publishEvent };
