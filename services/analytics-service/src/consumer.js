const { Kafka } = require('kafkajs');
const { addTicketStat, getStats } = require('./db');

const kafka = new Kafka({
  clientId: 'analytics-service',
  brokers: ['localhost:9092']
});

const consumer = kafka.consumer({ groupId: 'analytics-group' });

async function startConsumer() {
  try {
    await consumer.connect();
    console.log('✅ Kafka Consumer connected !');

    // Subscribe to all relevant topics for analytics
    await consumer.subscribe({ 
      topics: ['ticket.created', 'ticket.called', 'ticket.closed', 'user.registered'],
      fromBeginning: false 
    });

    await consumer.run({
      eachMessage: async ({ topic, message }) => {
        const event = JSON.parse(message.value.toString());
        console.log(`📥 [Analytics] topic="${topic}":`, event);

        // 🟢 TICKET CREATED - Track ticket creation
        if (topic === 'ticket.created') {
          addTicketStat({
            ticket_id:    event.ticket_id,
            branch_id:    event.branch_id,
            service_type: event.service_type,
            created_at:   Date.now(),
            closed_at:    null,
            wait_time:    0,
            service_time: 0,
            date:         new Date().toISOString().split('T')[0],
          });
          console.log('✅ Ticket created tracked:', event.ticket_id);
        }

        // 🟡 TICKET CALLED - Update ticket status to called
        if (topic === 'ticket.called') {
          const stats = getStats(event.branch_id);
          const ticket = stats.find(t => t.ticket_id === event.ticket_id);

          if (ticket) {
            ticket.called_at = Date.now();
            console.log('📞 Ticket called tracked:', event.ticket_id);
          }
        }

        // 🔴 TICKET CLOSED - Track service completion
        if (topic === 'ticket.closed') {
          const stats = getStats(event.branch_id);
          const ticket = stats.find(t => t.ticket_id === event.ticket_id);

          if (!ticket) {
            console.warn('⚠️ Ticket not found:', event.ticket_id);
            return;
          }

          const closedAt = Date.now();
          ticket.closed_at    = closedAt;
          ticket.service_time = Math.max(0, (closedAt - ticket.created_at) / 1000);
          ticket.wait_time    = event.wait_time || ticket.service_time;

          console.log('📊 Ticket closed tracked:', ticket);
        }

        // 👤 USER REGISTERED - Track new user registration
        if (topic === 'user.registered') {
          console.log('👤 New user registered:', event.user_id, `(${event.name})`);
          // You could add user analytics tracking here if needed
        }
      },
    });

  } catch (err) {
    console.warn(`[Kafka Consumer] unavailable: ${err.message}`);
  }
}

process.on('SIGINT', async () => {
  await consumer.disconnect();
  console.log('[Analytics] Kafka consumer disconnected');
  process.exit(0);
});

module.exports = { startConsumer };