# SpecResearch Loop Backend

NestJS modular monolith for immutable research specifications, durable workflow checkpoints, targeted LLM context, evidence verification, and human confirmation.

## Development

1. Copy `.env.example` to `.env` and start PostgreSQL.
2. Run `npm install`.
3. Run `npx prisma migrate dev --name init`.
4. Run `npm run start:dev`.

`npm test`, `npm run lint`, and `npm run build` are the completion gates.

The HTTP contract is documented in `../docs/general/frontend-api.md`. Local database and API instructions are in `../docs/backend/local-development.md`.

## Automatic Power BI publishing

When the runtime environment variable `BI_SERVICE_URL` is configured, the backend automatically publishes persisted decision events and completed workflow events to the BI bridge:

```powershell
$env:BI_SERVICE_URL="http://localhost:4001/events"
```

Equivalent process-manager configuration:

```text
BI_SERVICE_URL=http://localhost:4001/events
```

Configure the Power BI streaming dataset push URL separately in `backend/bi/.env`:

```env
POWER_BI_PUSH_URL=<your Power BI push URL>
```

Start the bridge from `backend/bi` with `npm run dev`, then start this backend with `npm run start:dev`. Publishing is asynchronous; BI or Power BI failures are logged without failing the original API request. See `bi/README.md` for dataset setup and the repository [README](../README.md) for an end-to-end smoke test.

The LLM and search integrations are ports in `src/integrations`; production adapters can be supplied without changing workflow state management.
