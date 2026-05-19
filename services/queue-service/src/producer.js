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
    console.log('[Queue] Kafka producer connected');
  }
};

// Generic publish event function
const publishEvent = async (topic, data) => {
  try {
    if (!kafkaReady) await connectProducer();
    
    const message = {
      value: JSON.stringify(data),
    };
    
    // Add key for partitioning if ticketId or userId is available
    if (data.ticket_id) message.key = String(data.ticket_id);
    if (data.user_id) message.key = String(data.user_id);
    
    await producer.send({
      topic,
      messages: [message],
    });
    console.log(`[Queue] Published ${topic}:`, data);
  } catch (err) {
    console.error(`[Queue] Error publishing to ${topic}:`, err.message);
  }
};

const publishTicketCreated = async (ticketData) => {
  await publishEvent('ticket.created', {
    ticket_id: ticketData.id,
    user_id: ticketData.user_id,
    branch_id: ticketData.branch_id,
    service_type: ticketData.service_type,
    number: ticketData.number,
    created_at: ticketData.created_at,
  });
};

const publishTicketCalled = async (ticketData) => {
  await publishEvent('ticket.called', {
    ticket_id: ticketData.id,
    user_id: ticketData.user_id,
    branch_id: ticketData.branch_id,
    number: ticketData.number,
    called_at: ticketData.called_at,
  });
};

const publishTicketClosed = async (ticketData, wait_time) => {
  await publishEvent('ticket.closed', {
    ticket_id: ticketData.id,
    branch_id: ticketData.branch_id,
    service_type: ticketData.service_type,
    wait_time,
    closed_at: new Date().toISOString(),
  });
};

module.exports = { 
  connectProducer, 
  publishEvent,
  publishTicketCreated,
  publishTicketCalled,
  publishTicketClosed,
};