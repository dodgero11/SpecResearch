# BI Integration

This folder keeps the Power BI analytics layer separate from the NestJS backend.

## Purpose

The backend stores workflow state in PostgreSQL and keeps the business logic in the main application. The BI service is intentionally separate so Power BI pushes are decoupled from user-facing request latency.

## Event flow

1. The backend records a workflow or decision event.
2. The NestJS backend automatically POSTs a JSON payload to `BI_SERVICE_URL`.
3. The BI process validates the event and pushes it to the configured Power BI streaming dataset.
4. Power BI updates live tiles and reports without blocking the main backend request.

## Local run

```bash
npm install
cp .env.example .env
npm run dev
```

Set `BI_SERVICE_URL=http://localhost:4001/events` in the main backend environment to enable automatic publishing. Then start this service:

```bash
npm run dev
```

To test the bridge independently, send a sample event:

```bash
curl -X POST http://localhost:4001/events \
  -H "Content-Type: application/json" \
  -d '{
    "eventType": "decision",
    "projectId": "project-123",
    "workflowRunId": "run-456",
    "decisionId": "decision-789",
    "status": "ACCEPT",
    "confidenceScore": 0.92,
    "timestamp": "2026-08-24T12:00:00.000Z"
  }'
```

Or run the demo payload:

```bash
npm run demo
```

## Power BI setup

1. Open Power BI Service.
2. Create a Streaming Dataset with API mode.
3. Use a schema such as:
   - `decisionId` (Text)
   - `projectId` (Text)
   - `workflowRunId` (Text)
   - `status` (Text)
   - `confidenceScore` (Number)
   - `statusCount` (Number)
   - `workflowCount` (Number)
   - `timestamp` (DateTime)
4. Copy the Push URL into `POWER_BI_PUSH_URL`.
5. The BI service pushes rows as JSON arrays to that endpoint.

## Recommended dashboard mappings

- Card: `confidenceScore`
- Line chart: axis `timestamp`, values `confidenceScore`
- Clustered column chart: axis `status`, values `statusCount`
- Gauge: `confidenceScore`

## Notes

- Never await the Power BI push inside the main backend user request path when possible.
- Prefer a fire-and-forget or background emission strategy in the backend.
- This folder acts as an analytics boundary and can be removed or replaced without affecting the main workflow logic.
