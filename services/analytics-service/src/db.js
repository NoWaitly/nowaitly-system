let ticketStats = [];

function addTicketStat(stat) {
  ticketStats.push(stat);
}

function getStats(branch_id) {
  return ticketStats.filter(t => t.branch_id === branch_id);
}

function getWaitTime(branch_id, service_type) {
  const filtered = ticketStats.filter(
    t => t.branch_id === branch_id && t.service_type === service_type
  );

  if (filtered.length === 0) return { avg: 0, queue: 0 };

  const avg =
    filtered.reduce((sum, t) => sum + t.wait_time, 0) / filtered.length;

  return {
    avg,
    queue: filtered.length
  };
}

function getBranchReport(branch_id, date) {
  const filtered = ticketStats.filter(
    t => t.branch_id === branch_id && t.date === date
  );

  if (filtered.length === 0) {
    return {
      branch_id,
      total_tickets: 0,
      avg_wait_time: 0,
      avg_service_time: 0,
      peak_hour: 0,
      date
    };
  }

  const avg_wait =
    filtered.reduce((s, t) => s + t.wait_time, 0) / filtered.length;

  const avg_service =
    filtered.reduce((s, t) => s + t.service_time, 0) / filtered.length;

  return {
    branch_id,
    total_tickets: filtered.length,
    avg_wait_time: avg_wait,
    avg_service_time: avg_service,
    peak_hour: 12, // placeholder (Kafka later will improve this)
    date
  };
}

module.exports = {
  addTicketStat,
  getStats,
  getWaitTime,
  getBranchReport
};