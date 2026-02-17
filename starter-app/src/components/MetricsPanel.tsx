// ─── MetricsPanel.tsx ────────────────────────────────────────────────────────
// FIXED VERSION — All 6 bugs resolved:
//   1. ✅ MetricCard memoized with React.memo — only re-renders when props change
//   2. ✅ key={metric.id} instead of array index — correct React reconciliation
//   3. ✅ SSE events throttled to 100ms — reduces render frequency
//   4. ✅ Style objects moved outside component (stable references)
//   5. ✅ Exponential backoff reconnection on SSE disconnect (max 30s)
//   6. ✅ getStatusColor() defined outside component (stable reference)
//   7. ✅ Value change threshold — skip re-render if metric value changes < 0.5%
//   8. ✅ Proper cleanup on unmount

'use client';

import { useEffect, useState, useRef, useCallback, memo } from 'react';
import type { Metric } from '@/lib/types';

// ────────────────────────────────────────────────────────────────────────────
// CONSTANTS — Configurable thresholds
// ────────────────────────────────────────────────────────────────────────────

/** Minimum interval (ms) between UI updates from SSE events */
const THROTTLE_INTERVAL_MS = 100;

/** Skip re-render if value changed by less than this fraction (0.005 = 0.5%) */
const VALUE_CHANGE_THRESHOLD = 0.005;

/** Initial reconnection delay in ms */
const INITIAL_RECONNECT_DELAY_MS = 1000;

/** Maximum reconnection delay in ms (30 seconds) */
const MAX_RECONNECT_DELAY_MS = 30_000;

/** SSE stream URL — connect directly to mock API (same as WorkflowGrid approach) */
const SSE_URL = 'http://localhost:3001/api/stream';

// ────────────────────────────────────────────────────────────────────────────
// STABLE STYLES — Defined outside the component so they keep the same
// reference across all renders. This prevents React from seeing "new" style
// objects and re-painting the DOM for no reason.
// ────────────────────────────────────────────────────────────────────────────

const cardStyle: React.CSSProperties = {
  padding: '16px',
  border: '1px solid #e2e8f0',
  borderRadius: '8px',
  background: '#fff',
};

const cardHeaderStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  marginBottom: 8,
};

const labelStyle: React.CSSProperties = {
  fontSize: 12,
  color: '#64748b',
  fontWeight: 600,
};

const valueStyle: React.CSSProperties = {
  fontSize: 24,
  fontWeight: 700,
};

const unitStyle: React.CSSProperties = {
  fontSize: 12,
  marginLeft: 4,
  color: '#94a3b8',
};

const trendStyle: React.CSSProperties = {
  marginTop: 6,
  fontSize: 12,
  color: '#64748b',
};

const gridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
  gap: 12,
};

const headerRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  marginBottom: 16,
};

const headingStyle: React.CSSProperties = {
  margin: 0,
  fontSize: 16,
  fontWeight: 700,
};

const connectingTextStyle: React.CSSProperties = {
  color: '#94a3b8',
  fontSize: 14,
};

// ────────────────────────────────────────────────────────────────────────────
// HELPER — Pure function, defined once at module level (not recreated).
// ────────────────────────────────────────────────────────────────────────────

function getStatusColor(status: Metric['status']): string {
  if (status === 'healthy') return '#10b981';
  if (status === 'warning') return '#f59e0b';
  return '#ef4444';
}

// ────────────────────────────────────────────────────────────────────────────
// MetricCard — wrapped in React.memo so it only re-renders when its `metric`
// prop actually changes (shallow compare). Because we also filter out tiny
// value changes *before* updating state, most cards skip re-rendering entirely.
// ────────────────────────────────────────────────────────────────────────────

const MetricCard = memo(function MetricCard({ metric }: { metric: Metric }) {
  const statusColor = getStatusColor(metric.status);

  // Status dot style — only the color changes, so we compute it here.
  const dotStyle: React.CSSProperties = {
    width: 8,
    height: 8,
    borderRadius: '50%',
    background: statusColor,
    display: 'inline-block',
    marginTop: 3,
  };

  return (
    <div style={cardStyle}>
      <div style={cardHeaderStyle}>
        <span style={labelStyle}>{metric.label}</span>
        <span style={dotStyle} />
      </div>
      <div style={valueStyle}>
        {metric.value.toFixed(2)}
        <span style={unitStyle}>{metric.unit}</span>
      </div>
      <div style={trendStyle}>
        {metric.trend === 'up' ? '↑' : metric.trend === 'down' ? '↓' : '→'}{' '}
        {metric.trend}
      </div>
    </div>
  );
});

// ────────────────────────────────────────────────────────────────────────────
// hasMetricChanged — Returns true if this metric differs enough from its
// previous version to warrant a re-render.
//
// We check:
//   1. status changed  (e.g. healthy → warning)
//   2. trend changed   (e.g. up → down)
//   3. value moved by ≥ VALUE_CHANGE_THRESHOLD (0.5%)
//
// If none of those are true, we keep the OLD object reference so
// React.memo's shallow compare skips the re-render.
// ────────────────────────────────────────────────────────────────────────────

function hasMetricChanged(prev: Metric, next: Metric): boolean {
  if (prev.status !== next.status) return true;
  if (prev.trend !== next.trend) return true;

  // Value change check — relative to the previous value
  const denominator = prev.value === 0 ? 1 : Math.abs(prev.value);
  const relativeChange = Math.abs(next.value - prev.value) / denominator;
  return relativeChange >= VALUE_CHANGE_THRESHOLD;
}

// ────────────────────────────────────────────────────────────────────────────
// MetricsPanel — Main container component
// ────────────────────────────────────────────────────────────────────────────

export default function MetricsPanel() {
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [connected, setConnected] = useState(false);

  // Refs for throttle + reconnection logic
  const latestDataRef = useRef<Metric[] | null>(null);
  const throttleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectDelayRef = useRef(INITIAL_RECONNECT_DELAY_MS);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const esRef = useRef<EventSource | null>(null);
  const mountedRef = useRef(true);

  // ── Smart state updater ──────────────────────────────────────────────────
  // Compares each incoming metric to its previous version.
  // If a metric hasn't meaningfully changed, we reuse the old object reference
  // so that React.memo on MetricCard sees no prop change → skips re-render.

  const applyMetrics = useCallback((incoming: Metric[]) => {
    setMetrics((prev) => {
      // Build a quick lookup of previous metrics by id
      const prevMap = new Map(prev.map((m) => [m.id, m]));
      let anyChanged = false;

      const next = incoming.map((m) => {
        const old = prevMap.get(m.id);
        if (old && !hasMetricChanged(old, m)) {
          return old; // same reference → React.memo skips re-render
        }
        anyChanged = true;
        return m; // new reference → MetricCard will re-render
      });

      // If absolutely nothing changed, return the same array reference
      // so even the parent component avoids unnecessary work.
      return anyChanged ? next : prev;
    });
  }, []);

  // ── SSE connection with reconnection ──────────────────────────────────────

  const connect = useCallback(() => {
    if (!mountedRef.current) return;

    const es = new EventSource(SSE_URL);
    esRef.current = es;

    es.addEventListener('metrics_update', (e) => {
      const data = JSON.parse(e.data) as Metric[];

      // ── Throttle: buffer the latest data, flush at most every 100ms ────
      latestDataRef.current = data;

      if (!throttleTimerRef.current) {
        throttleTimerRef.current = setTimeout(() => {
          throttleTimerRef.current = null;
          if (latestDataRef.current) {
            applyMetrics(latestDataRef.current);
            latestDataRef.current = null;
          }
        }, THROTTLE_INTERVAL_MS);
      }
    });

    es.onopen = () => {
      setConnected(true);
      // Reset reconnect delay on successful connection
      reconnectDelayRef.current = INITIAL_RECONNECT_DELAY_MS;
    };

    es.onerror = () => {
      setConnected(false);
      es.close();
      esRef.current = null;

      if (!mountedRef.current) return;

      // ── Exponential backoff reconnection ──────────────────────────────
      const delay = reconnectDelayRef.current;
      console.warn(
        `[MetricsPanel] SSE disconnected. Reconnecting in ${delay}ms…`
      );

      reconnectTimerRef.current = setTimeout(() => {
        reconnectTimerRef.current = null;
        connect(); // try again
      }, delay);

      // Double the delay for next time, capped at MAX
      reconnectDelayRef.current = Math.min(
        delay * 2,
        MAX_RECONNECT_DELAY_MS
      );
    };
  }, [applyMetrics]);

  // ── Effect: connect on mount, clean up on unmount ─────────────────────────

  useEffect(() => {
    mountedRef.current = true;
    connect();

    return () => {
      mountedRef.current = false;

      // Clean up EventSource
      if (esRef.current) {
        esRef.current.close();
        esRef.current = null;
      }

      // Clean up throttle timer
      if (throttleTimerRef.current) {
        clearTimeout(throttleTimerRef.current);
        throttleTimerRef.current = null;
      }

      // Clean up reconnection timer
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
    };
  }, [connect]);

  // ── Connection status dot ─────────────────────────────────────────────────
  const statusDotStyle: React.CSSProperties = {
    width: 8,
    height: 8,
    borderRadius: '50%',
    background: connected ? '#10b981' : '#ef4444',
  };

  return (
    <section>
      <div style={headerRowStyle}>
        <h2 style={headingStyle}>Live Metrics</h2>
        <span style={statusDotStyle} />
      </div>

      {metrics.length === 0 && (
        <p style={connectingTextStyle}>Connecting to metrics stream…</p>
      )}

      <div style={gridStyle}>
        {/* ✅ FIX: key={metric.id} gives React a stable identity per card */}
        {metrics.map((metric) => (
          <MetricCard key={metric.id} metric={metric} />
        ))}
      </div>
    </section>
  );
}
