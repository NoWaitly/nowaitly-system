const gql = String.raw;

const typeDefs = gql`
  # ─────────────────────────────────────────
  # USER TYPES
  # ─────────────────────────────────────────
  type User {
    user_id: ID!
    name: String!
    email: String!
    phone: String!
    created_at: String!
  }

  input RegisterUserInput {
    name: String!
    email: String!
    phone: String!
  }

  input UpdateUserInput {
    user_id: ID!
    name: String
    email: String
    phone: String
  }

  # ─────────────────────────────────────────
  # TICKET & QUEUE TYPES
  # ─────────────────────────────────────────
  type Ticket {
    id: ID!
    user_id: ID!
    branch_id: ID!
    service_type: String!
    number: Int!
    status: String!
    created_at: String!
    called_at: String
  }

  input CreateTicketInput {
    user_id: ID!
    branch_id: ID!
    service_type: String!
  }

  type QueueResponse {
    branch_id: ID!
    tickets: [Ticket!]!
    count: Int!
  }

  # ─────────────────────────────────────────
  # BRANCH TYPES
  # ─────────────────────────────────────────
  type Branch {
    branch_id: ID!
    name: String!
    address: String!
    city: String!
    status: String!
  }

  input CreateBranchInput {
    name: String!
    address: String!
    city: String!
  }

  input UpdateBranchInput {
    branch_id: ID!
    name: String
    address: String
    status: String
  }

  type Counter {
    counter_id: ID!
    branch_id: ID!
    agent_name: String!
    service_type: String!
    status: String!
  }

  input CreateCounterInput {
    branch_id: ID!
    agent_name: String!
    service_type: String!
  }

  input UpdateCounterStatusInput {
    counter_id: ID!
    status: String!
  }

  type BranchCountersResponse {
    branch_id: ID!
    counters: [Counter!]!
    count: Int!
  }

  # ─────────────────────────────────────────
  # ANALYTICS TYPES
  # ─────────────────────────────────────────
  type TicketStat {
    ticket_id: ID!
    branch_id: ID!
    service_type: String!
    created_at: String!
    closed_at: String
    wait_time: Int
    service_time: Int
    date: String!
  }

  type BranchReport {
    branch_id: ID!
    date: String!
    total_tickets: Int!
    avg_wait_time: Float!
    avg_service_time: Float!
    peak_hour: String
  }

  type WaitTimeInfo {
    branch_id: ID!
    service_type: String!
    avg_wait_time: Float!
    queue_length: Int!
  }

  # ─────────────────────────────────────────
  # NOTIFICATION TYPES
  # ─────────────────────────────────────────
  type Notification {
    notification_id: ID!
    user_id: ID!
    ticket_id: String
    type: String!
    message: String!
    status: String!
    sent_at: String!
  }

  # ─────────────────────────────────────────
  # RESPONSE TYPES
  # ─────────────────────────────────────────
  type SuccessResponse {
    success: Boolean!
    message: String
  }

  type HealthStatus {
    status: String!
    timestamp: String!
    services: ServiceHealth!
  }

  type ServiceHealth {
    user_service: String!
    queue_service: String!
    branch_service: String!
    notification_service: String!
    analytics_service: String!
  }

  # ─────────────────────────────────────────
  # QUERIES
  # ─────────────────────────────────────────
  type Query {
    # User queries
    getUser(user_id: ID!): User
    getAllUsers: [User!]!
    getUserByEmail(email: String!): User
    
    # Ticket queries
    getTicket(ticket_id: ID!): Ticket
    getQueue(branch_id: ID!): QueueResponse!
    
    # Branch queries
    getBranch(branch_id: ID!): Branch
    getAllBranches: [Branch!]!
    getBranchCounters(branch_id: ID!): BranchCountersResponse!
    
    # Analytics queries
    getTicketStats(branch_id: ID!): [TicketStat!]!
    getBranchReport(branch_id: ID!, date: String!): BranchReport
    getWaitTime(branch_id: ID!, service_type: String!): WaitTimeInfo
    
    # Health check
    health: HealthStatus!
  }

  # ─────────────────────────────────────────
  # MUTATIONS
  # ─────────────────────────────────────────
  type Mutation {
    # User mutations
    registerUser(input: RegisterUserInput!): User!
    updateUser(input: UpdateUserInput!): User!
    deleteUser(user_id: ID!): SuccessResponse!
    
    # Ticket mutations
    createTicket(input: CreateTicketInput!): Ticket!
    callNextTicket(branch_id: ID!): Ticket
    closeTicket(ticket_id: ID!): SuccessResponse!
    deleteTicket(ticket_id: ID!): SuccessResponse!
    
    # Branch mutations
    createBranch(input: CreateBranchInput!): Branch!
    updateBranch(input: UpdateBranchInput!): Branch!
    deleteBranch(branch_id: ID!): SuccessResponse!
    
    # Counter mutations
    createCounter(input: CreateCounterInput!): Counter!
    updateCounterStatus(input: UpdateCounterStatusInput!): Counter!
  }
`;

module.exports = typeDefs;
