import React from 'react';

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  pending:    { label: 'Pending',    className: 'badge-pending' },
  starting:   { label: 'Starting',   className: 'badge-starting' },
  processing: { label: 'Processing', className: 'badge-processing' },
  training:   { label: 'Training',   className: 'badge-processing' },
  succeeded:  { label: 'Done',       className: 'badge-success' },
  failed:     { label: 'Failed',     className: 'badge-error' },
  canceled:   { label: 'Canceled',   className: 'badge-error' },
};

export default function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] || { label: status, className: 'badge-default' };
  return <span className={`status-badge ${cfg.className}`}>{cfg.label}</span>;
}
