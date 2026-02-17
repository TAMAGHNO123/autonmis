import { Suspense } from 'react';
import MetricsPanel from '@/components/MetricsPanel';
import AlertFeed from '@/components/AlertFeed';
import WorkflowGrid, { WorkflowGridSkeleton } from '@/components/WorkflowGrid';

export default function DashboardPage() {
  return (
    <main
      style={{
        fontFamily: 'Inter, -apple-system, sans-serif',
        minHeight: '100vh',
        background: '#f8fafc',
        padding: '24px',
      }}
    >
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#4f46e5', letterSpacing: '.12em', textTransform: 'uppercase', marginBottom: 6 }}>
          Autonmis
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0, color: '#1a1f36' }}>
          Operations Dashboard
        </h1>
        <p style={{ fontSize: 14, color: '#64748b', marginTop: 4 }}>
          Live operational intelligence across your integrations
        </p>
      </div>

      {/* Top row — Metrics + Alerts side by side */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 360px',
          gap: 20,
          marginBottom: 24,
        }}
      >
        <div style={{ background: '#fff', borderRadius: 12, padding: 24, border: '1px solid #e2e8f0' }}>
          <MetricsPanel />
        </div>
        <div style={{ background: '#fff', borderRadius: 12, padding: 24, border: '1px solid #e2e8f0' }}>
          <AlertFeed />
        </div>
      </div>

      {/* Workflow Grid */}
      <div style={{ background: '#fff', borderRadius: 12, padding: 24, border: '1px solid #e2e8f0' }}>
        <Suspense fallback={<WorkflowGridSkeleton />}>
          <WorkflowGrid />
        </Suspense>
      </div>
    </main>
  );
}
