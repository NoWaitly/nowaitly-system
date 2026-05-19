#!/usr/bin/env node

/**
 * NoWaitly System - Services Launcher
 * Starts all microservices with Kafka consumer/producer support
 */

const { spawn } = require('child_process');
const path = require('path');
const os = require('os');

const services = [
  {
    name: 'User Service',
    dir: './services/user-service/src',
    entry: 'server.js',
    env: { PORT: 50052 }
  },
  {
    name: 'Queue Service',
    dir: './services/queue-service/src',
    entry: 'server.js',
    env: { PORT: 50051 }
  },
  {
    name: 'Analytics Service',
    dir: './services/analytics-service/src',
    entry: 'server.js',
    env: { PORT: 50053 }
  },
  {
    name: 'Notification Service',
    dir: './services/notification-service/src',
    entry: 'server.js',
    env: { PORT: 50054 }
  },
  {
    name: 'Branch Service',
    dir: './services/branch-service/src',
    entry: 'server.js',
    env: { PORT: 50055 }
  },
  {
    name: 'API Gateway',
    dir: './api-gateway/src',
    entry: 'server.js',
    env: { PORT: 3000 }
  }
];

// Common Kafka environment variables
const kafkaEnv = {
  KAFKA_BROKERS: process.env.KAFKA_BROKERS || 'localhost:9092',
  KAFKA_CLIENT_ID: process.env.KAFKA_CLIENT_ID || 'nowaitly-system',
  KAFKA_BROKER: process.env.KAFKA_BROKER || 'localhost:9092',
};

const processes = [];

function startService(service) {
  console.log(`\n🚀 Starting ${service.name}...`);
  
  const fullDir = path.join(__dirname, service.dir);
  const env = {
    ...process.env,
    ...kafkaEnv,
    ...service.env,
    NODE_ENV: process.env.NODE_ENV || 'development'
  };

  const child = spawn('node', [service.entry], {
    cwd: fullDir,
    env,
    stdio: ['inherit', 'pipe', 'pipe']
  });

  // Prefix output with service name
  const prefix = `[${service.name.padEnd(20)}]`;
  
  child.stdout.on('data', (data) => {
    process.stdout.write(`${prefix} ${data.toString()}`);
  });

  child.stderr.on('data', (data) => {
    process.stderr.write(`${prefix} ❌ ${data.toString()}`);
  });

  child.on('error', (err) => {
    console.error(`${prefix} Error:`, err.message);
  });

  child.on('exit', (code) => {
    console.log(`${prefix} Exited with code ${code}`);
  });

  processes.push({ service: service.name, child });
  console.log(`${prefix} ✅ Started (PID: ${child.pid})`);
}

function startAllServices() {
  console.log('\n╔════════════════════════════════════════════╗');
  console.log('║     NoWaitly System - Services Launcher    ║');
  console.log('╚════════════════════════════════════════════╝\n');
  
  console.log('📋 Configuration:');
  console.log(`   Kafka Brokers: ${kafkaEnv.KAFKA_BROKERS}`);
  console.log(`   Client ID: ${kafkaEnv.KAFKA_CLIENT_ID}`);
  console.log(`   Node Env: ${process.env.NODE_ENV || 'development'}\n`);

  services.forEach(startService);

  console.log('\n✅ All services started! Press Ctrl+C to stop.\n');
}

function stopAllServices() {
  console.log('\n\n🛑 Stopping all services...');
  
  processes.forEach(({ service, child }) => {
    console.log(`   Stopping ${service}...`);
    child.kill('SIGTERM');
  });

  // Force kill after 5 seconds
  setTimeout(() => {
    processes.forEach(({ child }) => {
      if (!child.killed) {
        child.kill('SIGKILL');
      }
    });
    process.exit(0);
  }, 5000);
}

// Handle process termination
process.on('SIGINT', stopAllServices);
process.on('SIGTERM', stopAllServices);

// Start all services
startAllServices();
