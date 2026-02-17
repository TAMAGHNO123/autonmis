// ─── Autonmis Frontend Assignment · Types ───────────────────────────────────

export interface Metric {
  id: string;
  label: string;
  value: number;
  unit: string;
  status: 'healthy' | 'warning' | 'critical';
  trend: 'up' | 'down' | 'stable';
  updatedAt: number; // unix ms
}

export interface Alert {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  message: string;
  source: string;
  workflow?: string;
  timestamp: number; // unix ms
  resolved: boolean;
}

export interface Workflow {
  id: string;
  name: string;
  status: 'running' | 'paused' | 'failed' | 'idle';
  lastRun: number; // unix ms
  successRate: number; // 0-100
  avgDurationMs: number;
  owner: string;
}

export interface SSEMetricsEvent {
  type: 'metrics_update';
  payload: Metric[];
}

export interface SSEAlertEvent {
  type: 'alert';
  payload: Alert;
}

export type SSEEvent = SSEMetricsEvent | SSEAlertEvent;
