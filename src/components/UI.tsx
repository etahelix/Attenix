import React from 'react';
import { Loader2 } from 'lucide-react';
import type { AttendanceStatus } from '../types/domain';

export const STATUS_META: Record<
  AttendanceStatus | 'CANCELLED',
  { label: string; short: string; bg: string; text: string; border: string }
> = {
  P: {
    label: 'Present',
    short: 'P',
    bg: 'bg-emerald-800 dark:bg-emerald-700',
    text: 'text-white',
    border: 'border-emerald-950 dark:border-emerald-500',
  },
  A: {
    label: 'Absent',
    short: 'A',
    bg: 'bg-red-800 dark:bg-red-700',
    text: 'text-white',
    border: 'border-red-950 dark:border-red-500',
  },
  L: {
    label: 'Late',
    short: 'L',
    bg: 'bg-amber-700 dark:bg-amber-600',
    text: 'text-white',
    border: 'border-amber-950 dark:border-amber-500',
  },
  OD: {
    label: 'On Duty',
    short: 'OD',
    bg: 'bg-blue-800 dark:bg-blue-700',
    text: 'text-white',
    border: 'border-blue-950 dark:border-blue-500',
  },
  LV: {
    label: 'Leave',
    short: 'LV',
    bg: 'bg-indigo-800 dark:bg-indigo-700',
    text: 'text-white',
    border: 'border-indigo-950 dark:border-indigo-500',
  },
  Sus: {
    label: 'Suspended',
    short: 'Sus',
    bg: 'bg-purple-900 dark:bg-purple-800',
    text: 'text-white',
    border: 'border-purple-950 dark:border-purple-500',
  },
  NM: {
    label: 'Not Marked',
    short: 'NM',
    bg: 'bg-slate-600 dark:bg-slate-700',
    text: 'text-white',
    border: 'border-slate-800 dark:border-slate-500',
  },
  CANCELLED: {
    label: 'Cancelled',
    short: 'CX',
    bg: 'bg-slate-500 dark:bg-slate-800',
    text: 'text-white dark:text-slate-200',
    border: 'border-slate-700 dark:border-slate-600',
  },
};

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-5 border-b border-slate-200 dark:border-slate-800 animate-fade-up min-w-0">
    <div className="min-w-0">
      <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 break-words">
        {title}
      </h1>
      {subtitle && (
        <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400 break-words">{subtitle}</p>
      )}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2 shrink-0 max-w-full">{actions}</div>}
  </div>
);

export const StatCard: React.FC<{
  label: string;
  value: string | number;
  hint?: string;
  tone?: 'default' | 'success' | 'warning' | 'danger';
}> = ({ label, value, hint, tone = 'default' }) => {
  const toneText =
    tone === 'success'
      ? 'text-emerald-700 dark:text-emerald-400'
      : tone === 'warning'
        ? 'text-amber-700 dark:text-amber-400'
        : tone === 'danger'
          ? 'text-red-700 dark:text-red-400'
          : 'text-slate-900 dark:text-slate-100';

  return (
    <div className="min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 sm:p-4 animate-fade-up animate-card-hover">
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">{label}</p>
      <p className={`mt-1.5 text-xl sm:text-2xl font-semibold tabular-nums ${toneText}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">{hint}</p>}
    </div>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
    <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
      {description}
    </p>
    {action && <div className="mt-5 flex justify-center">{action}</div>}
  </div>
);

export const LoadingSkeleton: React.FC<{ rows?: number }> = ({ rows = 5 }) => (
  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
      <Loader2 className="w-4 h-4 animate-spin" />
      <span>Loading institutional records...</span>
    </div>
    {Array.from({ length: rows }).map((_, i) => (
      <div
        key={i}
        className="h-9 w-full rounded bg-slate-100 dark:bg-slate-800 animate-pulse"
      />
    ))}
  </div>
);

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, description, confirmLabel = 'Confirm', destructive = false, onConfirm, onCancel }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {description}
        </p>
        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors ${
              destructive ? 'bg-red-600 hover:bg-red-700' : 'bg-[#0F294A] hover:bg-[#173B69]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export const StatusLabel: React.FC<{ status: AttendanceStatus | 'CANCELLED' }> = ({ status }) => {
  const meta = STATUS_META[status] || STATUS_META.NM;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${meta.bg} ${meta.text} ${meta.border}`}
    >
      <span className="font-mono">{meta.short}</span>
      <span>·</span>
      <span>{meta.label}</span>
    </span>
  );
};
