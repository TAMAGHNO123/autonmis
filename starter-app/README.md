# Autonmis Frontend Assignment — Starter App

Welcome. This is the codebase for the Autonmis frontend engineering take-home assignment.

**Please read the assignment brief (PDF) and `BUGS.md` before writing any code.**

---

## Quick Start

```bash
npm install

# Terminal 1 — Next.js dev server (port 3000)
npm run dev

# Terminal 2 — Mock API + SSE server (port 3001)
npm run mock-api
```

Open [http://localhost:3000](http://localhost:3000) to see the dashboard.

> Both terminals must be running simultaneously. The Next.js app proxies the SSE stream
> from the mock API — if `npm run mock-api` isn't running, the dashboard will show no data.

---

## What you'll see

The dashboard has three panels:

| Panel | Data source | Known issue |
|---|---|---|
| **Live Metrics** | SSE stream (500ms cadence) | Severe re-render jank |
| **Alert Feed** | SSE stream (2–5s cadence) | Unbounded memory growth |
| **Workflow Grid** | REST API on :3001 | 200-request N+1 waterfall |

---

## File structure

```
starter-app/
  app/                          ← Next.js App Router
    layout.tsx
    page.tsx                    ← root dashboard page
    api/stream/route.ts         ← SSE proxy (do not modify)
  src/
    components/
      MetricsPanel.tsx          ← Task 1: perf issues here
      AlertFeed.tsx             ← Task 2: memory leak here
      WorkflowGrid.tsx          ← Task 3: N+1 fetch here
    lib/
      types.ts                  ← shared TypeScript types
  server/
    mock-api.js                 ← do not modify
  tests/load/
    dashboard.js                ← Task 4: k6 load test starter
  BUGS.md                       ← start here
  SOLUTION.md                   ← fill this in as you work
```

---

## Files you're expected to change

```
src/components/MetricsPanel.tsx   ← Task 1
src/components/AlertFeed.tsx      ← Task 2
src/components/WorkflowGrid.tsx   ← Task 3
tests/load/dashboard.js           ← Task 4
SOLUTION.md                       ← your write-up
evidence/                         ← create this dir, put screenshots here
```

## Files you must NOT modify

```
server/mock-api.js                ← API contract is fixed
app/api/stream/route.ts           ← SSE proxy
```

---

## Type checking

```bash
npm run type-check
```

Your submission should pass with zero TypeScript errors.

---

## Submitting

Send your completed zip or GitHub link to Abhishek@autonmis.com.
Ensure `SOLUTION.md` and an `evidence/` folder with screenshots are included.

Good luck — we're rooting for you.
