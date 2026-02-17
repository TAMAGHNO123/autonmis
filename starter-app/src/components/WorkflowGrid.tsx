// ─── WorkflowGrid.tsx ────────────────────────────────────────────────────────
// FIXED VERSION — All bugs resolved:
//   1. ✅ N+1 Problem Fixed: Uses batch endpoint /api/workflows?ids=...
//   2. ✅ Loading Skeleton: Exported WorkflowGridSkeleton for Suspense
//   3. ✅ Caching: Uses Next.js fetch cache (revalidate: 30s)
//   4. ✅ Fallback: Retries in chunks of 10 if batch fails
//   5. ✅ Error Handling: Graceful degradation

import type { Workflow } from '@/lib/types';

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS & HELPERS
// ─────────────────────────────────────────────────────────────────────────────

const BATCH_API_URL = 'http://localhost:3001/api/workflows';
const SINGLE_API_URL_BASE = 'http://localhost:3001/api/workflows/';

const STATUS_COLOR: Record<Workflow['status'], string> = {
  running: '#10b981',
  paused: '#f59e0b',
  failed: '#ef4444',
  idle: '#94a3b8',
};

// Generate 200 IDs (same as before)
const WORKFLOW_IDS = Array.from({ length: 200 }, (_, i) => `wf-${String(i + 1).padStart(3, '0')}`);

// ─────────────────────────────────────────────────────────────────────────────
// SUB-COMPONENTS
// ─────────────────────────────────────────────────────────────────────────────

function WorkflowCard({ workflow }: { workflow: Workflow }) {
  return (
    <div
      style={{
        padding: '14px',
        border: '1px solid #e2e8f0',
        borderRadius: '8px',
        background: '#fff',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#1e293b' }}>
          {workflow.name}
        </span>
        <span
          style={{
            fontSize: 10,
            fontWeight: 700,
            textTransform: 'uppercase',
            color: STATUS_COLOR[workflow.status],
            letterSpacing: '0.08em',
          }}
        >
          {workflow.status}
        </span>
      </div>
      <div style={{ fontSize: 12, color: '#64748b' }}>
        Success rate: {workflow.successRate}%
      </div>
      <div style={{ fontSize: 12, color: '#64748b' }}>
        Avg duration: {(workflow.avgDurationMs / 1000).toFixed(1)}s
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SKELETON COMPONENT
// ─────────────────────────────────────────────────────────────────────────────

export function WorkflowGridSkeleton() {
  return (
    <section>
      <div style={{ marginBottom: 16 }}>
        <div style={{ width: 150, height: 20, background: '#e2e8f0', borderRadius: 4, marginBottom: 8 }} />
        <div style={{ width: 100, height: 16, background: '#f1f5f9', borderRadius: 4 }} />
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
          gap: 12,
        }}
      >
        {Array.from({ length: 12 }).map((_, i) => (
          <div
            key={i}
            style={{
              height: 100,
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 8,
              animation: 'pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite',
            }}
          />
        ))}
      </div>
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: .5; }
        }
      `}</style>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// DATA FETCHING LOGIC
// ─────────────────────────────────────────────────────────────────────────────

async function fetchWorkflows(): Promise<Workflow[]> {
  try {
    // 1. Try Batch Fetch
    const idsParam = WORKFLOW_IDS.join(',');
    const res = await fetch(`${BATCH_API_URL}?ids=${idsParam}`, {
      next: { revalidate: 30 }, // Reuse cache for 30s
    });

    if (!res.ok) throw new Error(`Batch fetch failed: ${res.status}`);
    return res.json();
  } catch (error) {
    console.warn('[WorkflowGrid] Batch fetch failed, falling back to chunked requests...', error);

    // 2. Fallback: Fetch in chunks of 10
    // We execute these in mostly-parallel batches to avoid browser limit issues (though server-side limit is higher)
    const CHUNK_SIZE = 10;
    const allWorkflows: Workflow[] = [];

    for (let i = 0; i < WORKFLOW_IDS.length; i += CHUNK_SIZE) {
      const chunkIds = WORKFLOW_IDS.slice(i, i + CHUNK_SIZE);
      const chunkPromises = chunkIds.map((id) =>
        fetch(`${SINGLE_API_URL_BASE}${id}`, { cache: 'no-store' }) // Don't verify cache for fallback individual items
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null)
      );

      const chunkResults = await Promise.all(chunkPromises);
      const validResults = chunkResults.filter((w): w is Workflow => w !== null);
      allWorkflows.push(...validResults);
    }

    return allWorkflows;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN SERVER COMPONENT
// ─────────────────────────────────────────────────────────────────────────────

export default async function WorkflowGrid() {
  const workflows = await fetchWorkflows();

  return (
    <section>
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Workflow Status</h2>
        <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
          {workflows.length} / {WORKFLOW_IDS.length} loaded
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
          gap: 12,
        }}
      >
        {workflows.map((wf) => (
          <WorkflowCard key={wf.id} workflow={wf} />
        ))}
      </div>
    </section>
  );
}
