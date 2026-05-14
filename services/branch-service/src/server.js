const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');

// 🧠 Import your handlers
const branchService = require('./handlers/branch');

// 📦 Load proto file
const PROTO_PATH = path.join(__dirname, '../../../proto/branch.proto');

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const branchProto = grpc.loadPackageDefinition(packageDefinition).branch;

// ⚙️ Create gRPC server
const server = new grpc.Server();

// 🧩 Register services (IMPORTANT: matches proto service name)
server.addService(branchProto.BranchService.service, {
  CreateBranch: branchService.createBranch,
  GetBranch: branchService.getBranch,
  GetAllBranches: branchService.getAllBranches,
  UpdateBranch: branchService.updateBranch,
  DeleteBranch: branchService.deleteBranch,
  CreateCounter: branchService.createCounter,
  GetBranchCounters: branchService.getBranchCounters,
  UpdateCounterStatus: branchService.updateCounterStatus,
});

// 🌐 Server config
const PORT = '50051';
const HOST = `0.0.0.0:${PORT}`;

// 🚀 Start server
server.bindAsync(
  HOST,
  grpc.ServerCredentials.createInsecure(),
  (err, port) => {
    if (err) {
      console.error('❌ gRPC server error:', err);
      return;
    }

    console.log(`✅ BranchService gRPC running on ${HOST}`);
  }
);