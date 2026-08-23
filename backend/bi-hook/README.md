# Personal BI Hook

This folder is kept separate from the main backend so you can trigger Power BI events without modifying the team app.

## What it does

It sends a lightweight HTTP event to the BI bridge running in the same repo, for example. The main NestJS backend now publishes decision and completed-workflow events automatically, so this hook is only for manual or standalone testing:

- `POST http://localhost:4001/events`

## Run the demo

Single event:

```powershell
cd backend/bi-hook
node index.js decision
```

Automatic repeated trigger (no backend code changes):

```powershell
cd backend/bi-hook
node index.js auto
```

This sends a decision event every 15 seconds by default. You can change the rate with:

```powershell
$env:BI_AUTO_INTERVAL_MS = 10000
node index.js auto
```

## Environment

Copy `.env.example` to `.env` if needed.

```powershell
Copy-Item .env.example .env
```

The default URL is:

```text
http://localhost:4001/events
```

## Integrate with your personal workflow

Call the exported helper from your own local scripts or personal branch logic, without changing the main backend service files.
