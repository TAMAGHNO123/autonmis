# BUGS.md — Known Issues in the Starter App

> This file is your starting point. Use it to triage before you start fixing.
> Not all bugs are listed — consider this a map, not the complete territory.

---

## Dashboard Overview

The dashboard has three panels. Each has at least one significant performance
problem. Your goal is to find, measure, fix, and prove the fix works.

---

## Panel 1 · MetricsPanel (`src/components/MetricsPanel.tsx`)

The metrics panel subscribes to a Server-Sent Events stream that pushes 50
metric updates every 500ms. It currently causes visible jank.

**Known issues:**

- The component re-renders all 50 cards on every SSE event, even when most
  values haven't meaningfully changed.
- React's reconciliation is being confused by the current key strategy.
- There is no rate-limiting on how frequently the UI processes SSE events.
- If the SSE connection drops, the panel silently goes stale.

**How to observe:** Open Chrome DevTools → Performance tab → record for 10
seconds while the dashboard is live. Look for long tasks caused by
re-renders.

---

## Panel 2 · AlertFeed (`src/components/AlertFeed.tsx`)

The alert feed receives a new alert every 2–5 seconds from the SSE stream.
Over time, it becomes extremely slow.

**Known issues:**

- The alerts array stored in state is never trimmed or paginated.
- Every alert row is rendered as a real DOM node, regardless of scroll position.
- The SSE connection is not cleaned up when the component unmounts.
- Scroll behaviour is disruptive when the user is trying to read older alerts.

**How to observe:** Open Chrome DevTools → Memory tab → record allocations
for 5 minutes. Heap usage should grow continuously.

---

## Panel 3 · WorkflowGrid (`src/components/WorkflowGrid.tsx`)

On mount, the workflow grid fetches the status of 200 individual workflows.

**Known issues:**

- Each workflow is fetched with a separate HTTP request.
- The mock API provides a batch endpoint (`GET /api/workflows?ids=...`) that
  the frontend does not use.
- There is no loading state shown while fetches are in progress.
- Completed fetches are not cached — they re-run on every mount.

**How to observe:** Open Chrome DevTools → Network tab → filter by Fetch/XHR.
Reload the page and watch 200 requests fire simultaneously.

---

## Load behaviour under concurrent users

No load testing exists for the SSE stream endpoint. We don't know how the
server handles 50, 100, or 200 simultaneous SSE connections.

See Task 4 in the assignment for what's expected.

---

## Out of scope for this assignment

- The mock API server (`server/mock-api.js`) — do not modify it.
- Authentication, routing, or multi-page navigation.
- Backend changes (adding new endpoints, changing data shapes).
- Mobile responsiveness.
