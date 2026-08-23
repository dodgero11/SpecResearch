# SpecResearch Loop

SpecResearch Loop is a NestJS backend for versioned research specifications, workflow checkpoints, evidence verification, human decisions, and Power BI analytics.

## Repository layout

- `backend/` - NestJS API and PostgreSQL/Prisma persistence
- `backend/bi/` - Power BI bridge service
- `backend/bi-hook/` - optional manual BI event test hook
- `frontend/` - reserved for the Flutter client
- `docs/` - API contracts and development documentation

## Automatic Power BI publishing

The backend automatically publishes these events after they are persisted:

- Decision events from `POST /projects/:projectId/decisions`
- Completed workflow events from `POST /workflows/:runId/resume`

The publishing path is:

```text
NestJS backend -> BI_SERVICE_URL -> BI bridge -> POWER_BI_PUSH_URL -> Power BI
```

Power BI publishing is asynchronous. A BI service or Power BI outage is logged and does not fail the original backend request.

### Configure the backend

Provide the BI bridge URL in the backend process environment:

```powershell
$env:BI_SERVICE_URL="http://localhost:4001/events"
```

You can also place the setting in your environment management or process manager configuration:

```text
BI_SERVICE_URL=http://localhost:4001/events
```

The backend does not load `.env` files by itself, so export values in the shell or load them with your chosen process manager before starting NestJS.

The backend also requires its normal settings, including `DATABASE_URL`, `PORT`, and `INTERNAL_API_KEY`.

### Configure the BI bridge

Create `backend/bi/.env` from `backend/bi/.env.example` and set the Power BI streaming dataset push URL:

```env
POWER_BI_PUSH_URL=<your Power BI push URL>
BI_PORT=4001
BI_HOST=0.0.0.0
```

The bridge expects a Power BI streaming dataset with fields such as `decisionId`, `projectId`, `workflowRunId`, `status`, `confidenceScore`, `statusCount`, `workflowCount`, and `timestamp`.

### Run locally

Terminal 1, start the BI bridge:

```powershell
cd backend/bi
npm install
npm run dev
```

Terminal 2, start the backend:

```powershell
cd backend
npm install
npm run start:dev
```

Check the bridge:

```powershell
Invoke-RestMethod http://localhost:4001/health
```

The response should report `powerBiConfigured: true` when `POWER_BI_PUSH_URL` is set.

### Send a test decision

Create a project and capture its ID:

```powershell
$project = Invoke-RestMethod `
  -Method Post `
  -Uri http://localhost:3000/projects `
  -ContentType "application/json" `
  -Body '{"title":"Power BI test project"}'
```

Submit a decision using the returned project ID:

```powershell
Invoke-RestMethod `
  -Method Post `
  -Uri "http://localhost:3000/projects/$($project.id)/decisions" `
  -ContentType "application/json" `
  -Body '{"type":"ACCEPT","target":"gap-judge","value":{"accepted":true}}'
```

The decision is stored in PostgreSQL, sent to the BI bridge, and pushed to the Power BI dataset. Open the Power BI report or streaming tile to see the new row.

For the full backend setup, API contracts, and test commands, see [backend/README.md](backend/README.md), [docs/backend/local-development.md](docs/backend/local-development.md), and [backend/bi/README.md](backend/bi/README.md).
