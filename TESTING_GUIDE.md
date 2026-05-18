# 📊 NoWaitly System - Testing Guide

## Prerequisites
- ✅ Kafka running on `localhost:9092`
- ✅ All services started (see KAFKA_SETUP.md)
- ✅ Node.js v14+ installed

---

## 1️⃣ Test Kafka Topics

### List all topics
```bash
C:\kafka\bin\windows\kafka-topics.bat --list --bootstrap-server localhost:9092
```

**Expected Output:**
```
ticket.created
user.registered
ticket.called
ticket.closed
```

### Check topic details
```bash
C:\kafka\bin\windows\kafka-topics.bat --describe --topic ticket.created --bootstrap-server localhost:9092
```

---

## 2️⃣ Monitor Kafka Messages

### Open 4 separate terminals (one for each topic)

**Terminal 1: Monitor ticket.created**
```bash
C:\kafka\bin\windows\kafka-console-consumer.bat --bootstrap-server localhost:9092 --topic ticket.created --from-beginning
```

**Terminal 2: Monitor user.registered**
```bash
C:\kafka\bin\windows\kafka-console-consumer.bat --bootstrap-server localhost:9092 --topic user.registered --from-beginning
```

**Terminal 3: Monitor ticket.called**
```bash
C:\kafka\bin\windows\kafka-console-consumer.bat --bootstrap-server localhost:9092 --topic ticket.called --from-beginning
```

**Terminal 4: Monitor ticket.closed**
```bash
C:\kafka\bin\windows\kafka-console-consumer.bat --bootstrap-server localhost:9092 --topic ticket.closed --from-beginning
```

---

## 3️⃣ Test End-to-End Flow using gRPC

### Install grpcurl (if not already installed)
```bash
# On Windows (using Chocolatey)
choco install grpcurl

# Or download from: https://github.com/fullstorydev/grpcurl/releases
```

### Test User Registration
```bash
grpcurl -plaintext \
  -d '{"name":"Jean Dupont","email":"jean@example.com","phone":"+33612345678"}' \
  localhost:50052 \
  user.User/RegisterUser
```

**Expected Response:**
```json
{
  "user": {
    "user_id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Jean Dupont",
    "email": "jean@example.com",
    "phone": "+33612345678",
    "created_at": "2026-05-19T10:30:00.000Z"
  }
}
```

**✅ Expected Kafka Event:**
- Topic: `user.registered`
- Message: `{"user_id":"550e8400-e29b-41d4-a716-446655440000","name":"Jean Dupont","email":"jean@example.com"}`

---

### Test Create Ticket
```bash
grpcurl -plaintext \
  -d '{"user_id":"550e8400-e29b-41d4-a716-446655440000","branch_id":"branch-001","service_type":"appointment"}' \
  localhost:50051 \
  queue.Queue/CreateTicket
```

**Expected Response:**
```json
{
  "ticket": {
    "id": "ticket-uuid-123",
    "user_id": "550e8400-e29b-41d4-a716-446655440000",
    "branch_id": "branch-001",
    "service_type": "appointment",
    "number": 1,
    "status": "waiting",
    "created_at": "2026-05-19T10:31:00.000Z",
    "called_at": ""
  }
}
```

**✅ Expected Kafka Event:**
- Topic: `ticket.created`
- Message: `{"ticket_id":"ticket-uuid-123","user_id":"550e8400...","branch_id":"branch-001","service_type":"appointment","number":1}`

---

### Test Call Next Ticket
```bash
grpcurl -plaintext \
  -d '{"branch_id":"branch-001"}' \
  localhost:50051 \
  queue.Queue/CallNext
```

**Expected Response:**
```json
{
  "ticket": {
    "id": "ticket-uuid-123",
    "user_id": "550e8400-e29b-41d4-a716-446655440000",
    "branch_id": "branch-001",
    "service_type": "appointment",
    "number": 1,
    "status": "called",
    "created_at": "2026-05-19T10:31:00.000Z",
    "called_at": "2026-05-19T10:35:00.000Z"
  }
}
```

**✅ Expected Kafka Event:**
- Topic: `ticket.called`
- Message: `{"ticket_id":"ticket-uuid-123","user_id":"550e8400...","branch_id":"branch-001","number":1}`

---

### Test Close Ticket
```bash
grpcurl -plaintext \
  -d '{"ticket_id":"ticket-uuid-123"}' \
  localhost:50051 \
  queue.Queue/CloseTicket
```

**Expected Response:**
```json
{
  "success": true
}
```

**✅ Expected Kafka Event:**
- Topic: `ticket.closed`
- Message: `{"ticket_id":"ticket-uuid-123","branch_id":"branch-001","service_type":"appointment","wait_time":300}`

---

## 4️⃣ Verify Service Logs

Each service should show similar logs:

### Queue Service Logs (Port 50051)
```
[Queue] Kafka producer connected
[Queue] Published ticket.created: ticket-uuid-123
[Queue] Published ticket.called: ticket-uuid-123
[Queue] Published ticket.closed: ticket-uuid-123
```

### Notification Service Logs (Port 50054)
```
✅ Kafka Consumer connected!
[Kafka Consumer] topic="user.registered": {"user_id":"550e8400..."}
✅ Welcome email sent for user.registered
[Kafka Consumer] topic="ticket.created": {"ticket_id":"ticket-uuid-123"}
✅ Confirmation notification sent for ticket.created
```

### Analytics Service Logs (Port 50053)
```
✅ Kafka Consumer connected!
[Analytics] topic="ticket.created": {"ticket_id":"ticket-uuid-123"}
✅ Ticket created tracked: ticket-uuid-123
[Analytics] topic="ticket.closed": {"ticket_id":"ticket-uuid-123"}
📊 Ticket closed tracked: {"ticket_id":"ticket-uuid-123"...}
```

---

## 5️⃣ Kafka Consumer Groups

### List all consumer groups
```bash
C:\kafka\bin\windows\kafka-consumer-groups.bat --list --bootstrap-server localhost:9092
```

**Expected Output:**
```
analytics-group
notification-group
queue-group
```

### Check consumer group details
```bash
C:\kafka\bin\windows\kafka-consumer-groups.bat --describe --group analytics-group --bootstrap-server localhost:9092
```

**Expected Output:**
```
GROUP           TOPIC               PARTITION  CURRENT-OFFSET  LOG-END-OFFSET  LAG  CONSUMER-ID
analytics-group ticket.created      0          2               2               0    nodeid@host-1
analytics-group ticket.called        0          1               1               0    nodeid@host-1
analytics-group ticket.closed        0          3               3               0    nodeid@host-1
analytics-group user.registered      0          1               1               0    nodeid@host-1
```

---

## 6️⃣ Performance & Monitoring

### Check Kafka broker status
```bash
C:\kafka\bin\windows\kafka-broker-api-versions.bat --bootstrap-server localhost:9092
```

### Monitor message throughput
```bash
# Count messages in a topic
C:\kafka\bin\windows\kafka-run-class.bat kafka.tools.JmxTool \
  --object-name kafka.server:type=ReplicaManager,name=UnderReplicatedPartitions \
  --attributes Value \
  --report
```

### Check lag per consumer
```bash
C:\kafka\bin\windows\kafka-consumer-groups.bat --bootstrap-server localhost:9092 \
  --group notification-group --describe --members
```

---

## 7️⃣ Troubleshooting

### Issue: Services can't connect to Kafka

**Solution:**
```bash
# Verify Kafka is running
netstat -an | findstr 9092

# Check Kafka logs
cd C:\kafka
bin\windows\kafka-server-start.bat config\server.properties
```

### Issue: Consumer lag is increasing

**Solution:**
1. Check if consumer is running: `npm logs notification-service`
2. Restart the consumer: `npm restart notification-service`
3. Reset offset: 
```bash
C:\kafka\bin\windows\kafka-consumer-groups.bat --bootstrap-server localhost:9092 \
  --group notification-group --reset-offsets --to-earliest --execute
```

### Issue: Messages not appearing in topics

**Solution:**
1. Verify topics exist: `kafka-topics.bat --list --bootstrap-server localhost:9092`
2. Check producer logs for errors
3. Verify Kafka broker status: `kafka-broker-api-versions.bat --bootstrap-server localhost:9092`

---

## ✅ Checklist

- [ ] Kafka running on localhost:9092
- [ ] All topics created (ticket.created, user.registered, ticket.called, ticket.closed)
- [ ] User Service running on port 50052
- [ ] Queue Service running on port 50051
- [ ] Analytics Service running on port 50053
- [ ] Notification Service running on port 50054
- [ ] Branch Service running on port 50055
- [ ] Consumer groups active and consuming messages
- [ ] No lag in any consumer group
- [ ] Services logging Kafka events correctly

---

## Next Steps

1. **Add metrics** - Integrate Prometheus/Grafana for monitoring
2. **Add alerting** - Set up alerts for high lag or failed messages
3. **Add dead letter topic** - For handling failed message processing
4. **Add distributed tracing** - Use Jaeger or Zipkin for tracing events
5. **Add message versioning** - Schema Registry for Avro/Protobuf
