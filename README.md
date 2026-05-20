# nowaitly-system

# 🎫 NowAitly System

> Intelligent queue management system for banks, hospitals, and administrations.

Users take a digital ticket and follow their turn in real time via a web or mobile interface.

---

## 📋 Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Microservices](#microservices)
- [Technologies](#technologies)
- [Kafka Topics](#kafka-topics)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Proto Files](#proto-files)
- [Team](#team)

---

## 🎯 Overview

NowAitly eliminates physical queues by allowing users to:

- Take a **digital ticket** from their phone
- **Track their position** in real time
- Receive **SMS / Push / Email alerts** when their turn approaches
- Return to the counter **just in time**

Administrators and agents benefit from:

- Real-time **queue management**
- **Branch and counter** management
- **Analytics and reports** (wait times, peak hours, service stats)

---

## 🏗️ Architecture

```
Client (Web / Mobile)
        │
        │  REST + GraphQL (HTTP/1.1 · JSON)
        ▼
  ┌─────────────┐
  │ API Gateway │
  └─────────────┘
        │
        │  gRPC (HTTP/2 · Protobuf)
        ▼
┌───────────────────────────────────────────────────┐
│                  Microservices                    │
│                                                   │
│  MS1 Queue ──────────────────────────────────────►│──► SQLite3
│  MS2 User  ──────────────────────────────────────►│──► SQLite3
│  MS5 Branch ─────────────────────────────────────►│──► SQLite3
│                                                   │
│  MS1 / MS2 ──► Kafka Broker ──► MS3 Notification ►│──► RxDB
│                            └──► MS4 Analytics ───►│──► RxDB
└───────────────────────────────────────────────────┘
```

---

## ⚙️ Microservices

| Service | Port | Database | Kafka Role | Description |
|---|---|---|---|---|
| **MS1 Queue Service** | 50051 | SQLite3 | Producer | Ticket creation, calling, closing |
| **MS2 User Service** | 50052 | SQLite3 | Producer | Authentication, profiles, history |
| **MS3 Notification Service** | 50053 | RxDB | Consumer | SMS, Push, Email alerts |
| **MS4 Analytics Service** | 50054 | RxDB | Consumer | Stats, wait times, reports |
| **MS5 Branch Service** | 50055 | SQLite3 | None | Branches, counters, agent status |
| **API Gateway** | 3000 | — | — | REST + GraphQL entry point |

---

## 🛠️ Technologies

| Category | Technology |
|---|---|
| **Runtime** | Node.js |
| **API Gateway** | Express · Apollo GraphQL |
| **Inter-service communication** | gRPC (HTTP/2 + Protobuf) |
| **Message broker** | Apache Kafka 4.2 (KRaft mode) |
| **SQL Database** | SQLite3 |
| **NoSQL Database** | RxDB |
| **Serialization** | Protobuf |

---

## 📨 Kafka Topics

| Topic | Producer | Consumers | Purpose |
|---|---|---|---|
| `ticket.created` | MS1 Queue | MS3 Notification, MS4 Analytics | Ticket confirmation + analytics tracking |
| `ticket.called` | MS1 Queue | MS3 Notification, MS4 Analytics | Push/SMS alert to client + stats update |
| `ticket.closed` | MS1 Queue | MS4 Analytics | Real service time calculation |
| `user.registered` | MS2 User | MS3 Notification | Welcome email on account creation |

---

## 📁 Project Structure

```
nowaitly-system/
├── proto/
│   ├── user.proto
│   ├── queue.proto
│   ├── notification.proto
│   ├── analytics.proto
│   └── branch.proto
├── services/
│   ├── queue-service/
│   │   └── src/
│   │       ├── server.js
│   │       ├── db.js
│   │       └── producer.js
│   ├── user-service/
│   │   └── src/
│   │       ├── server.js
│   │       └── db.js
│   ├── notification-service/
│   │   └── src/
│   │       ├── server.js
│   │       ├── db.js
│   │       ├── consumer.js
│   │       └── handlers/
│   │           └── notification.js
│   ├── analytics-service/
│   │   └── src/
│   │       ├── server.js
│   │       ├── db.js
│   │       ├── consumer.js
│   │       └── handlers/
│   │           └── analytics.js
│   └── branch-service/
│       └── src/
│           ├── server.js
│           ├── db.js
│           └── handlers/
│               └── branch.js
├── gateway/
├── frontend/
├── docs/
└── docker-compose.yml
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- Java 17+
- Apache Kafka 4.2

### 1. Install Kafka (Windows)

```powershell
cd C:\kafka

# Generate Cluster ID
$KAFKA_CLUSTER_ID = (.\bin\windows\kafka-storage.bat random-uuid | Select-Object -Last 1)

# Format storage
.\bin\windows\kafka-storage.bat format --standalone -t $KAFKA_CLUSTER_ID -c .\config\server.properties

# Start Kafka
.\bin\windows\kafka-server-start.bat .\config\server.properties
```

### 2. Create Kafka Topics

```powershell
.\bin\windows\kafka-topics.bat --create --partitions 1 --replication-factor 1 --topic ticket.created --bootstrap-server localhost:9092
.\bin\windows\kafka-topics.bat --create --partitions 1 --replication-factor 1 --topic ticket.called --bootstrap-server localhost:9092
.\bin\windows\kafka-topics.bat --create --partitions 1 --replication-factor 1 --topic ticket.closed --bootstrap-server localhost:9092
.\bin\windows\kafka-topics.bat --create --partitions 1 --replication-factor 1 --topic user.registered --bootstrap-server localhost:9092
```

### 3. Install dependencies for each service

```bash
cd services/queue-service && npm install
cd ../user-service && npm install
cd ../notification-service && npm install
cd ../analytics-service && npm install
cd ../branch-service && npm install
```

### 4. Start all services

```bash
# Each in a separate terminal
node services/queue-service/src/server.js        # port 50051
node services/user-service/src/server.js         # port 50052
node services/notification-service/src/server.js # port 50053
node services/analytics-service/src/server.js    # port 50054
node services/branch-service/src/server.js       # port 50055
```

---

## 📄 Proto Files

All gRPC service contracts are defined in the `proto/` directory:

| File | Service | Methods |
|---|---|---|
| `user.proto` | UserService | RegisterUser, GetUser, GetAllUsers, UpdateUser, DeleteUser, GetUserByEmail |
| `queue.proto` | QueueService | CreateTicket, GetTicket, GetQueue, CallNext, CloseTicket, DeleteTicket |
| `notification.proto` | NotificationService | SendNotification, GetNotification, GetUserNotifications |
| `analytics.proto` | AnalyticsService | GetBranchReport, GetWaitTime, GetTicketStats |
| `branch.proto` | BranchService | CreateBranch, GetBranch, GetAllBranches, UpdateBranch, DeleteBranch, CreateCounter, GetBranchCounters, UpdateCounterStatus |


---

## 📝 License

Academic project — 4Info · SoA and Microservices · 2025/2026
