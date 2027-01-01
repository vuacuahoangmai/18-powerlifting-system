import React from 'react';

export default function HunterRouteLoading() {
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Đang tải dữ liệu">
      {/* Header skeleton */}
      <div className="sys-panel rounded-xl p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-2">
            <div className="h-3 w-28 rounded bg-[var(--sys-surface-muted)]" />
            <div className="h-6 w-52 rounded bg-[var(--sys-surface-muted)]" />
          </div>
          <div className="h-10 w-24 rounded-lg bg-[var(--sys-surface-muted)]" />
        </div>
      </div>

      {/* 3 Stat Cards skeleton */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="sys-panel rounded-xl p-4">
            <div className="h-3 w-24 rounded bg-[var(--sys-surface-muted)]" />
            <div className="mt-3 h-7 w-28 rounded bg-[var(--sys-surface-muted)]" />
            <div className="mt-2 h-2.5 w-36 rounded bg-[var(--sys-surface-muted)]" />
          </div>
        ))}
      </div>

      {/* Main Content Panel skeleton */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="sys-panel rounded-xl p-5 lg:col-span-7">
          <div className="h-4 w-40 rounded bg-[var(--sys-surface-muted)]" />
          <div className="mt-4 space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 rounded-xl bg-[var(--sys-surface-muted)]" />
            ))}
          </div>
        </div>
        <div className="sys-panel rounded-xl p-5 lg:col-span-5">
          <div className="h-4 w-36 rounded bg-[var(--sys-surface-muted)]" />
          <div className="mt-4 h-56 rounded-xl bg-[var(--sys-surface-muted)]" />
        </div>
      </div>
    </div>
  );
}
