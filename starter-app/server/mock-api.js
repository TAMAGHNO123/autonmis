// ─── server/mock-api.js ───────────────────────────────────────────────────────
// DO NOT MODIFY — this is the API contract your frontend must consume.
// Candidates: read this to understand data shapes, but don't change it.

const http = require('http');
const url = require('url');

// ── Data generation ───────────────────────────────────────────────────────────

const METRIC_LABELS = [
  'API Latency', 'DB Query Time', 'Cache Hit Rate', 'Queue Depth', 'Error Rate',
  'Active Sessions', 'Throughput RPS', 'CPU Usage', 'Memory Usage', 'Disk I/O',
  'Network In', 'Network Out', 'Webhook Success', 'File Processing Rate', 'Auth Failures',
  'Timeout Rate', 'Retry Rate', 'Data Sync Lag', 'Report Generation Time', 'Uptime Score',
  'Compliance Score', 'Audit Events/min', 'Alert Volume', 'Resolved Alerts', 'SLA Compliance',
  'Integration Health', 'Pipeline Lag', 'Batch Job Duration', 'Worker Utilization', 'Scheduler Drift',
  'Ingest Rate', 'Dedup Rate', 'Transform Errors', 'Schema Violations', 'Data Quality Score',
  'Enrichment Latency', 'Lookup Cache Size', 'Outbound Webhook Rate', 'Event Bus Lag', 'Dead Letter Rate',
  'Cold Start Rate', 'Function Duration', 'SSE Connections', 'WS Connections', 'Poll Clients',
  'Rate Limit Hits', 'Token Refresh Rate', 'Session Expiry Rate', 'Anomaly Score', 'Risk Score',
];

const METRIC_UNITS = ['ms', '%', 'req/s', 'MB', 'KB/s', 'events/s', 'count', 'score'];
const METRIC_IDS = METRIC_LABELS.map((_, i) => `metric-${String(i + 1).padStart(2, '0')}`);
const WORKFLOW_STATUSES = ['running', 'paused', 'failed', 'idle'];
const WORKFLOW_OWNERS = ['ops-team', 'data-team', 'finance', 'compliance', 'engineering'];

// Seed stable metric definitions
const metricDefs = METRIC_LABELS.map((label, i) => ({
  id: METRIC_IDS[i],
  label,
  unit: METRIC_UNITS[i % METRIC_UNITS.length],
  baseValue: Math.random() * 90 + 10,
}));

// Seed stable workflow definitions
const workflowDefs = Array.from({ length: 200 }, (_, i) => {
  const id = `wf-${String(i + 1).padStart(3, '0')}`;
  return {
    id,
    name: `Workflow ${id}`,
    status: WORKFLOW_STATUSES[Math.floor(Math.random() * WORKFLOW_STATUSES.length)],
    lastRun: Date.now() - Math.floor(Math.random() * 3600000),
    successRate: Math.floor(Math.random() * 40) + 60,
    avgDurationMs: Math.floor(Math.random() * 5000) + 200,
    owner: WORKFLOW_OWNERS[Math.floor(Math.random() * WORKFLOW_OWNERS.length)],
  };
});

const workflowMap = new Map(workflowDefs.map((w) => [w.id, w]));

// Alert message templates
const ALERT_MESSAGES = [
  'API latency exceeded threshold',
  'File processing pipeline stalled',
  'Authentication failure spike detected',
  'SLA breach imminent for workflow',
  'Data sync lag exceeds 5 minutes',
  'Queue depth reached warning level',
  'Webhook delivery failure rate elevated',
  'Compliance scan completed with findings',
  'Scheduled report failed to generate',
  'Integration token expiring in 1 hour',
  'Anomaly detected in ingest rate',
  'Dead letter queue growing rapidly',
];

const ALERT_SOURCES = ['api-gateway', 'file-processor', 'scheduler', 'event-bus', 'auth-service', 'compliance-engine'];
let alertCounter = 0;

function generateMetrics() {
  return metricDefs.map((def) => {
    const noise = (Math.random() - 0.5) * def.baseValue * 0.1;
    const value = Math.max(0, def.baseValue + noise);
    const status =
      value > def.baseValue * 1.3 ? 'critical'
      : value > def.baseValue * 1.1 ? 'warning'
      : 'healthy';
    const trend =
      noise > def.baseValue * 0.03 ? 'up'
      : noise < -def.baseValue * 0.03 ? 'down'
      : 'stable';

    return {
      id: def.id,
      label: def.label,
      value: parseFloat(value.toFixed(2)),
      unit: def.unit,
      status,
      trend,
      updatedAt: Date.now(),
    };
  });
}

function generateAlert() {
  const severity = Math.random() < 0.1 ? 'critical' : Math.random() < 0.3 ? 'warning' : 'info';
  return {
    id: `alert-${++alertCounter}-${Date.now()}`,
    severity,
    message: ALERT_MESSAGES[Math.floor(Math.random() * ALERT_MESSAGES.length)],
    source: ALERT_SOURCES[Math.floor(Math.random() * ALERT_SOURCES.length)],
    timestamp: Date.now(),
    resolved: false,
  };
}

// ── SSE helpers ───────────────────────────────────────────────────────────────

const sseClients = new Set();

function sendSSE(client, eventType, data) {
  try {
    client.write(`event: ${eventType}\ndata: ${JSON.stringify(data)}\n\n`);
  } catch (_) {
    sseClients.delete(client);
  }
}

// Broadcast metrics every 500ms
setInterval(() => {
  const metrics = generateMetrics();
  sseClients.forEach((client) => sendSSE(client, 'metrics_update', metrics));
}, 500);

// Broadcast a random alert every 2-5 seconds
function scheduleAlert() {
  const delay = 2000 + Math.random() * 3000;
  setTimeout(() => {
    const alert = generateAlert();
    sseClients.forEach((client) => sendSSE(client, 'alert', alert));
    scheduleAlert();
  }, delay);
}
scheduleAlert();

// ── HTTP server ───────────────────────────────────────────────────────────────

const server = http.createServer((req, res) => {
  const parsed = url.parse(req.url, true);
  const pathname = parsed.pathname;

  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // ── SSE stream ──────────────────────────────────────────────────────────────
  if (pathname === '/api/stream') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });
    res.write('retry: 3000\n\n'); // SSE retry hint

    sseClients.add(res);

    req.on('close', () => {
      sseClients.delete(res);
    });

    return;
  }

  // ── Individual workflow ─────────────────────────────────────────────────────
  const wfMatch = pathname.match(/^\/api\/workflows\/(wf-\d+)$/);
  if (wfMatch) {
    const id = wfMatch[1];
    const workflow = workflowMap.get(id);

    if (!workflow) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Not found' }));
      return;
    }

    // Artificial 50ms delay (simulates real DB latency)
    setTimeout(() => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(workflow));
    }, 50);

    return;
  }

  // ── Batch workflows (the correct endpoint — intentionally unused in starter) ─
  if (pathname === '/api/workflows') {
    const ids = (parsed.query.ids || '').split(',').filter(Boolean);

    if (ids.length === 0) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'ids query param required' }));
      return;
    }

    if (ids.length > 200) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'max 200 ids per request' }));
      return;
    }

    const workflows = ids.map((id) => workflowMap.get(id)).filter(Boolean);

    // Single 50ms delay for the whole batch (not N * 50ms)
    setTimeout(() => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(workflows));
    }, 50);

    return;
  }

  // ── 404 ─────────────────────────────────────────────────────────────────────
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: `Unknown route: ${pathname}` }));
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`\n🟢 Autonmis mock API running on http://localhost:${PORT}`);
  console.log(`   SSE stream:      GET /api/stream`);
  console.log(`   Single workflow: GET /api/workflows/:id`);
  console.log(`   Batch workflows: GET /api/workflows?ids=wf-001,wf-002,...\n`);
});
