const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    if (!line || line.startsWith('#') || !line.includes('=')) continue;
    const [key, ...rest] = line.split('=');
    process.env[key] = rest.join('=');
  }
}

const BI_SERVICE_URL = process.env.BI_SERVICE_URL || 'http://localhost:4001/events';
const BI_EVENT_SOURCE = process.env.BI_EVENT_SOURCE || 'personal-backend-hook';
const AUTO_INTERVAL_MS = Number(process.env.BI_AUTO_INTERVAL_MS || 15000);

async function sendBiEvent(event) {
  const payload = {
    source: BI_EVENT_SOURCE,
    eventType: event.eventType || 'decision',
    projectId: event.projectId || 'unknown-project',
    workflowRunId: event.workflowRunId || 'unknown-run',
    decisionId: event.decisionId || `decision-${Date.now()}`,
    status: event.status || 'UNKNOWN',
    confidenceScore: typeof event.confidenceScore === 'number' ? event.confidenceScore : 0,
    timestamp: event.timestamp || new Date().toISOString(),
  };

  const response = await fetch(BI_SERVICE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const bodyText = await response.text();
  if (!response.ok) {
    throw new Error(`BI hook failed: ${response.status} ${bodyText}`);
  }

  return {
    ok: true,
    status: response.status,
    payload,
    response: bodyText,
  };
}

async function main() {
  const kind = process.argv[2] || 'decision';

  if (kind === 'auto') {
    console.log(`Starting automatic BI trigger every ${AUTO_INTERVAL_MS}ms`);

    const runOnce = async () => {
      const decisionId = `decision-auto-${Date.now()}`;
      const result = await sendBiEvent({
        eventType: 'decision',
        projectId: 'project-123',
        workflowRunId: 'run-456',
        decisionId,
        status: 'ACCEPT',
        confidenceScore: Number((Math.random() * 0.6 + 0.4).toFixed(2)),
      });
      console.log('BI auto trigger:', JSON.stringify(result, null, 2));
    };

    await runOnce();
    const interval = setInterval(() => {
      runOnce().catch((error) => {
        console.error('BI auto trigger error:', error.message);
      });
    }, AUTO_INTERVAL_MS);

    const shutdown = () => {
      clearInterval(interval);
      process.exit(0);
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);

    return new Promise(() => {});
  }

  if (kind === 'decision') {
    return sendBiEvent({
      eventType: 'decision',
      projectId: 'project-123',
      workflowRunId: 'run-456',
      decisionId: 'decision-demo-001',
      status: 'ACCEPT',
      confidenceScore: 0.92,
    });
  }

  if (kind === 'workflow') {
    return sendBiEvent({
      eventType: 'workflow',
      projectId: 'project-123',
      workflowRunId: 'run-456',
      decisionId: 'workflow-demo-001',
      status: 'COMPLETED',
      confidenceScore: 0.88,
    });
  }

  return sendBiEvent({
    eventType: kind,
    projectId: 'project-123',
    workflowRunId: 'run-456',
    decisionId: `decision-${Date.now()}`,
    status: 'UNKNOWN',
    confidenceScore: 0,
  });
}

if (require.main === module) {
  main()
    .then((result) => {
      console.log('BI hook success:', JSON.stringify(result, null, 2));
    })
    .catch((error) => {
      console.error('BI hook error:', error.message);
      process.exitCode = 1;
    });
}

module.exports = { sendBiEvent, BI_SERVICE_URL, BI_EVENT_SOURCE };
