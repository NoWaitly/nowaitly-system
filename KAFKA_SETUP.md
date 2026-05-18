# 🚀 Kafka Configuration - NoWaitly System

## Topics Created ✅

### 1. **ticket.created**
- **Partitions**: 3
- **Replication Factor**: 1
- **Description**: Emitted when a new ticket is created in a queue
- **Producer**: Queue Service
- **Consumers**: Analytics Service, Notification Service
- **Message Format**:
  ```json
  {
    "ticket_id": "uuid",
    "user_id": "uuid",
    "branch_id": "uuid",
    "service_type": "string",
    "number": "integer",
    "created_at": "ISO timestamp"
  }
  ```

### 2. **user.registered**
- **Partitions**: 1
- **Replication Factor**: 1
- **Description**: Emitted when a new user registers in the system
- **Producer**: User Service
- **Consumers**: Notification Service, Analytics Service
- **Message Format**:
  ```json
  {
    "user_id": "uuid",
    "name": "string",
    "email": "string",
    "created_at": "ISO timestamp"
  }
  ```

### 3. **ticket.called**
- **Partitions**: Default (3)
- **Replication Factor**: 1
- **Description**: Emitted when a ticket is called to the counter
- **Producer**: Queue Service
- **Consumers**: Notification Service
- **Message Format**:
  ```json
  {
    "ticket_id": "uuid",
    "user_id": "uuid",
    "branch_id": "uuid",
    "number": "integer",
    "called_at": "ISO timestamp"
  }
  ```

### 4. **ticket.closed**
- **Partitions**: Default (3)
- **Replication Factor**: 1
- **Description**: Emitted when a ticket is closed/served
- **Producer**: Queue Service
- **Consumers**: Analytics Service
- **Message Format**:
  ```json
  {
    "ticket_id": "uuid",
    "branch_id": "uuid",
    "service_type": "string",
    "wait_time": "integer (in seconds)",
    "closed_at": "ISO timestamp"
  }
  ```

---

## Architecture Overview

### Event Flow Diagram
```
┌─────────────────┐
│  User Service   │
└────────┬────────┘
         │
         │ publishes: user.registered
         ▼
    ┌────────────────────┐
    │   KAFKA BROKER     │
    │ user.registered    │
    └────────┬─────────┬─┘
             │         │
    consumes │         │ consumes
             ▼         ▼
    ┌──────────────┐ ┌──────────────┐
    │ Notification │ │  Analytics   │
    │   Service    │ │   Service    │
    └──────────────┘ └──────────────┘

┌─────────────────────┐
│  Queue Service      │
└────────┬────────────┘
         │
         ├─ publishes: ticket.created
         ├─ publishes: ticket.called
         └─ publishes: ticket.closed
         │
    ┌────▼─────────────────────────┐
    │      KAFKA BROKER            │
    │ ┌──────────────────────────┐ │
    │ │ ticket.created           │ │
    │ │ ticket.called            │ │
    │ │ ticket.closed            │ │
    │ └──────────────────────────┘ │
    └────┬────────────────┬─────────┘
         │                │
    consumes         consumes
         │                │
    ┌────▼─────┐    ┌─────▼──────┐
    │Notification│    │Analytics   │
    │  Service   │    │ Service    │
    └────────────┘    └────────────┘
```

---

## Service Responsibilities

### 📤 Producers

**Queue Service** (`/services/queue-service/src/producer.js`)
- Publishes `ticket.created` when a new ticket is created
- Publishes `ticket.called` when a ticket is called
- Publishes `ticket.closed` when a ticket is served
- Functions:
  - `connectProducer()` - Connects to Kafka broker
  - `publishEvent(topic, data)` - Generic event publisher
  - `publishTicketCreated(ticketData)` - Ticket creation event
  - `publishTicketCalled(ticketData)` - Ticket called event
  - `publishTicketClosed(ticketData, wait_time)` - Ticket closure event

**User Service** (`/services/user-service/src/server.js`)
- Publishes `user.registered` when a user registers
- Inline implementation using Kafka producer

### 📥 Consumers

**Analytics Service** (`/services/analytics-service/src/consumer.js`)
- Listens to: `ticket.created`, `ticket.called`, `ticket.closed`, `user.registered`
- Tracks ticket statistics and analytics
- Updates wait times and service metrics

**Notification Service** (`/services/notification-service/src/consumer.js`)
- Listens to: `ticket.called`, `user.registered`, `ticket.created`
- Sends push notifications when tickets are called
- Sends welcome emails to new users
- Sends confirmation notifications when tickets are created

**Queue Service** (`/services/queue-service/src/consumer.js`) *(Optional)*
- Listens to: `user.registered`
- Optional consumer for future features

---

## Installation & Setup

### 1. Create Topics (Already Done ✅)
```bash
# Create ticket.created topic
C:\kafka\bin\windows\kafka-topics.bat --create --topic ticket.created --bootstrap-server localhost:9092 --partitions 3 --replication-factor 1

# Create user.registered topic
C:\kafka\bin\windows\kafka-topics.bat --create --topic user.registered --bootstrap-server localhost:9092 --partitions 1 --replication-factor 1

# List all topics
C:\kafka\bin\windows\kafka-topics.bat --list --bootstrap-server localhost:9092
```

### 2. Start Kafka Services
```bash
# Start all services with environment variables
KAFKA_BROKERS=localhost:9092 KAFKA_CLIENT_ID=nowaitly-system npm start
```

### 3. Environment Variables
```
KAFKA_BROKERS=localhost:9092
KAFKA_CLIENT_ID=nowaitly-system
KAFKA_BROKER=localhost:9092
```

---

## Testing

### Monitor Messages in Real-Time
```bash
# Consumer for ticket.created
C:\kafka\bin\windows\kafka-console-consumer.bat --bootstrap-server localhost:9092 --topic ticket.created --from-beginning

# Consumer for user.registered
C:\kafka\bin\windows\kafka-console-consumer.bat --bootstrap-server localhost:9092 --topic user.registered --from-beginning

# Consumer for ticket.called
C:\kafka\bin\windows\kafka-console-consumer.bat --bootstrap-server localhost:9092 --topic ticket.called --from-beginning

# Consumer for ticket.closed
C:\kafka\bin\windows\kafka-console-consumer.bat --bootstrap-server localhost:9092 --topic ticket.closed --from-beginning
```

### Produce Test Messages
```bash
C:\kafka\bin\windows\kafka-console-producer.bat --broker-list localhost:9092 --topic ticket.created

# Paste test message:
{"ticket_id":"test-123","user_id":"user-456","branch_id":"branch-789","service_type":"service","number":1}
```

---

## Status ✅

- [x] Kafka topics created
- [x] Queue Service producer completed
- [x] Queue Service consumer created
- [x] User Service producer updated
- [x] Analytics Service consumer enhanced
- [x] Notification Service consumer enhanced
- [x] Event publishing implemented
- [x] Error handling added
- [x] Logging configured

---

## Next Steps 🎯

1. **Start all services** and verify Kafka connectivity
2. **Monitor Kafka topics** to ensure events are being published
3. **Test end-to-end flows**:
   - Create user → Check `user.registered` event → Verify notification
   - Create ticket → Check `ticket.created` event → Verify analytics
   - Call ticket → Check `ticket.called` event → Verify notification
   - Close ticket → Check `ticket.closed` event → Verify analytics
4. **Add metrics** for monitoring producer/consumer lag
5. **Implement retry logic** for failed message processing
6. **Add database persistence** for audit logs

