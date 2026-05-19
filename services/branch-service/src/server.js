const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');
const handlers = require('./handlers/branch');

const PROTO_PATH = path.join(__dirname, '../../../proto/branch.proto');
const packageDef = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true, longs: String, enums: String, defaults: true, oneofs: true,
});
const branchProto = grpc.loadPackageDefinition(packageDef).branch;

const server = new grpc.Server();
server.addService(branchProto.BranchService.service, handlers);

server.bindAsync(`0.0.0.0:${process.env.PORT || 50055}`, grpc.ServerCredentials.createInsecure(), (err, port) => {
  if (err) { console.error('[Branch Service] Error:', err); return; }
  console.log(`[Branch Service] started on port ${port}`);
});
  
