const db = require('../db');

const getTicketStats = (call, callback) => {
  const { branch_id } = call.request;
  callback(null, { stats: db.getStats(branch_id) });
};

const getBranchReport = (call, callback) => {
  const { branch_id, date } = call.request;
  callback(null, { report: db.getBranchReport(branch_id, date) });
};

const getWaitTime = (call, callback) => {
  const { branch_id, service_type } = call.request;
  const result = db.getWaitTime(branch_id, service_type);
  callback(null, { avg_wait_time: result.avg, queue_length: result.queue });
};

module.exports = { getTicketStats, getBranchReport, getWaitTime };