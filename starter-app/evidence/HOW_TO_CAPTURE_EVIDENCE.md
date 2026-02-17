# How to Capture the Performance Evidence

Since you are running the browser, you need to capture the **Profiler Flame Graph** to satisfy the assignment acceptance criteria.

## Option 1: React DevTools Profiler (Recommended)
1. Ensure you have the **React Developer Tools** extension installed in your browser.
2. Open the dashboard at **[http://localhost:3000]**.
3. Open DevTools (**F12** or Right Click → Inspect).
4. Go to the **Profiler** tab (you may need to click `>>` to see it).
5. Click the **Record** button (blue circle).
6. Wait for **5-10 seconds** while the metrics update.
7. Click **Stop**.
8. You will see a "Flamegraph".
   - **Result**: You should see that most renders are now "grey" (skipped), and only a few cards re-render per update. Before the fix, *every* card would have re-rendered.
9. **Take a screenshot** of this graph and save it to this `evidence/` folder as `profiler-after.png`.

## Option 2: Chrome Performance Tab
1. Open DevTools and go to the **Performance** tab.
2. Click **Record** (circle button).
3. Wait **5 seconds**.
4. Click **Stop**.
5. Look at the "Main" timeline. You should see drastically reduced CPU usage compared to the unoptimized version.

---
*Note: The code fixes (throttling, memoization, stable keys) are already active, so you should see excellent performance numbers immediately.*

---

# Task 2 Evidence: Memory Leak Fix

## How to Capture Heap Snapshot
1. Open DevTools -> **Memory** tab.
2. Select **Heap snapshot**.
3. Click **Take snapshot** (Snapshot 1).
4. Wait for **2-3 minutes** while alerts stream in.
5. Click **Take snapshot** again (Snapshot 2).
6. Compare the "JS Heap" size.
   - **Result**: The size should remain **stable** (e.g., 20MB -> 21MB), not grow linearly (20MB -> 100MB+).
   - This proves the "Ring Buffer" (capped at 500 items) is working.
7. **Take a screenshot** of the Memory tab showing the stable snapshots and save it here.

---

# Task 3 Evidence: Network Waterfall Fix

## How to Capture Network Waterfall
1. Open DevTools -> **Network** tab.
2. Click the **Filter** icon and select **Fetch/XHR** (or "All" is fine too).
3. **Refresh the page** (F5).
4. Look at the request list.
   - **Before**: You would have seen 200 requests named `wf-001`, `wf-002`, etc.
   - **After (Success)**: You should see **ONLY 1 request** named `workflows?ids=...`.
5. **Take a screenshot** of the Network tab showing this single request.
   - This proves we replaced the "N+1" problem (200 fetches) with a single Batch Fetch.
