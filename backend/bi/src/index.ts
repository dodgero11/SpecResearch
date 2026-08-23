import * as dotenv from 'dotenv';
import { createServer, IncomingMessage, ServerResponse } from 'node:http';
import { URL } from 'node:url';

dotenv.config();

const host = process.env.BI_HOST ?? '0.0.0.0';
const port = Number(process.env.BI_PORT ?? 4001);
const powerBiPushUrl = process.env.POWER_BI_PUSH_URL;

const parseBody = async (req: IncomingMessage): Promise<Record<string, unknown> | undefined> => {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  if (chunks.length === 0) {
    return undefined;
  }

  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw.trim()) {
    return undefined;
  }

  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return undefined;
  }
};

const sendJson = (res: ServerResponse, status: number, payload: unknown) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(payload));
};

const pushToPowerBi = async (payload: Record<string, unknown>) => {
  if (!powerBiPushUrl) {
    console.warn('POWER_BI_PUSH_URL is not configured; skipping Power BI push.');
    return;
  }

  const rows = [
    {
      decisionId: payload.decisionId ?? payload.workflowRunId ?? `event-${Date.now()}`,
      projectId: payload.projectId ?? 'unknown',
      workflowRunId: payload.workflowRunId ?? 'unknown',
      status: payload.status ?? payload.eventType ?? 'UNKNOWN',
      confidenceScore: typeof payload.confidenceScore === 'number' ? payload.confidenceScore : 0,
      statusCount: 1,
      workflowCount: 1,
      timestamp: payload.timestamp ?? new Date().toISOString(),
    },
  ];

  const response = await fetch(powerBiPushUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(rows),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Power BI push failed: ${response.status} ${text}`);
  }

  return response;
};

const server = createServer(async (req, res) => {
  const url = req.url ? new URL(req.url, `http://${req.headers.host ?? 'localhost'}`) : null;

  if (!url) {
    sendJson(res, 400, { error: 'Bad request' });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/health') {
    sendJson(res, 200, { status: 'ok', service: 'bi', powerBiConfigured: Boolean(powerBiPushUrl) });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/events') {
    try {
      const body = await parseBody(req);
      if (!body || typeof body !== 'object') {
        sendJson(res, 400, { error: 'Invalid event payload' });
        return;
      }

      try {
        await pushToPowerBi(body);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Power BI push failed';
        sendJson(res, 502, { error: 'Power BI push failed', message });
        return;
      }

      sendJson(res, 202, {
        status: 'accepted',
        message: 'Event queued for Power BI update',
        event: body,
      });
      return;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unexpected error';
      sendJson(res, 500, { error: 'Failed to handle event', message });
      return;
    }
  }

  sendJson(res, 404, { error: 'Not found' });
});

server.listen(port, host, () => {
  console.log(`BI service listening on http://${host}:${port}`);
  console.log(`Power BI push configured: ${Boolean(powerBiPushUrl)}`);
});
