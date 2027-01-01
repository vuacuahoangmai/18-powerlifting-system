import React from 'react';

export default function CoachRouteLoading() {
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Đang tải dữ liệu Coach">
      <div className="sys-panel rounded-xl p-5">
        <div className="h-3 w-32 rounded bg-[var(--sys-surface-muted)]" />
        <div className="mt-2 h-7 w-64 rounded bg-[var(--sys-surface-muted)]" />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="sys-panel rounded-xl p-4">
            <div className="h-3 w-24 rounded bg-[var(--sys-surface-muted)]" />
            <div className="mt-3 h-8 w-20 rounded bg-[var(--sys-surface-muted)]" />
          </div>
        ))}
      </div>

      <div className="sys-panel rounded-xl p-5">
        <div className="h-4 w-48 rounded bg-[var(--sys-surface-muted)]" />
        <div className="mt-4 space-y-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-12 rounded-lg bg-[var(--sys-surface-muted)]" />
          ))}
        </div>
      </div>
    </div>
  );
}
