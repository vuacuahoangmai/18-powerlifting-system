'use client';

import React from 'react';

export function HunterTabSkeleton({ targetPath = '/' }: { targetPath?: string }) {
  const isQuests = targetPath.startsWith('/quests');
  const isCheckin = targetPath.startsWith('/checkin');
  const isLeaderboard = targetPath.startsWith('/leaderboard');
  const isCard = targetPath.startsWith('/card');
  const isProfile = targetPath.startsWith('/profile');

  return (
    <div
      className="space-y-4 animate-pulse"
      aria-busy="true"
      aria-label="Đang tải nội dung tab"
    >
      {/* Top shimmer progress bar */}
      <div className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-transparent">
        <div
          className="h-full w-2/3 animate-pulse"
          style={{
            background:
              'linear-gradient(90deg, transparent, var(--sys-accent), var(--sys-accent-2), transparent)',
          }}
        />
      </div>

      {/* Header Skeleton */}
      <div className="sys-panel rounded-xl p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-2">
            <div className="h-3 w-32 rounded bg-[var(--sys-surface-muted)]" />
            <div className="h-6 w-56 rounded bg-[var(--sys-surface-muted)]" />
          </div>
          <div className="h-9 w-24 rounded-lg bg-[var(--sys-surface-muted)]" />
        </div>
      </div>

      {isQuests ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            {[0, 1].map((wk) => (
              <div key={wk} className="sys-panel rounded-xl p-4 space-y-3">
                <div className="h-4 w-44 rounded bg-[var(--sys-surface-muted)]" />
                {[0, 1, 2].map((day) => (
                  <div
                    key={day}
                    className="h-14 rounded-xl bg-[var(--sys-surface-muted)]"
                  />
                ))}
              </div>
            ))}
          </div>
          <div className="space-y-4 lg:col-span-5">
            <div className="sys-panel rounded-xl p-4 space-y-2.5">
              <div className="h-4 w-36 rounded bg-[var(--sys-surface-muted)]" />
              {[0, 1, 2, 3].map((q) => (
                <div key={q} className="h-11 rounded-lg bg-[var(--sys-surface-muted)]" />
              ))}
            </div>
          </div>
        </div>
      ) : isCheckin ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="sys-panel rounded-xl p-5 space-y-4 lg:col-span-7">
            <div className="h-4 w-48 rounded bg-[var(--sys-surface-muted)]" />
            <div className="grid grid-cols-2 gap-3">
              {[0, 1, 2, 3].map((f) => (
                <div key={f} className="h-12 rounded-lg bg-[var(--sys-surface-muted)]" />
              ))}
            </div>
            <div className="h-24 rounded-xl bg-[var(--sys-surface-muted)]" />
            <div className="h-11 rounded-lg bg-[var(--sys-surface-muted)]" />
          </div>
          <div className="sys-panel rounded-xl p-5 space-y-3 lg:col-span-5">
            <div className="h-4 w-36 rounded bg-[var(--sys-surface-muted)]" />
            {[0, 1, 2].map((h) => (
              <div key={h} className="h-16 rounded-xl bg-[var(--sys-surface-muted)]" />
            ))}
          </div>
        </div>
      ) : isLeaderboard ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="sys-panel rounded-xl p-4 space-y-2.5 lg:col-span-7">
            <div className="h-4 w-44 rounded bg-[var(--sys-surface-muted)]" />
            {[0, 1, 2, 3, 4, 5].map((r) => (
              <div key={r} className="h-14 rounded-xl bg-[var(--sys-surface-muted)]" />
            ))}
          </div>
          <div className="sys-panel rounded-xl p-4 space-y-3 lg:col-span-5">
            <div className="h-4 w-36 rounded bg-[var(--sys-surface-muted)]" />
            <div className="grid grid-cols-2 gap-2.5">
              {[0, 1, 2, 3].map((t) => (
                <div key={t} className="h-20 rounded-xl bg-[var(--sys-surface-muted)]" />
              ))}
            </div>
          </div>
        </div>
      ) : isCard ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="sys-panel rounded-xl p-5 lg:col-span-5 flex justify-center">
            <div className="aspect-[9/16] w-full max-w-[300px] rounded-2xl bg-[var(--sys-surface-muted)]" />
          </div>
          <div className="sys-panel rounded-xl p-5 space-y-3 lg:col-span-7">
            <div className="h-5 w-44 rounded bg-[var(--sys-surface-muted)]" />
            <div className="h-11 rounded-lg bg-[var(--sys-surface-muted)]" />
            <div className="h-11 rounded-lg bg-[var(--sys-surface-muted)]" />
            <div className="h-28 rounded-xl bg-[var(--sys-surface-muted)]" />
          </div>
        </div>
      ) : isProfile ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <div className="sys-panel rounded-xl p-5 space-y-3">
              <div className="h-4 w-40 rounded bg-[var(--sys-surface-muted)]" />
              <div className="grid grid-cols-2 gap-2">
                <div className="h-11 rounded-xl bg-[var(--sys-surface-muted)]" />
                <div className="h-11 rounded-xl bg-[var(--sys-surface-muted)]" />
              </div>
              <div className="h-16 rounded-xl bg-[var(--sys-surface-muted)]" />
            </div>
            <div className="sys-panel rounded-xl p-5 space-y-3">
              <div className="h-4 w-44 rounded bg-[var(--sys-surface-muted)]" />
              <div className="h-11 rounded-lg bg-[var(--sys-surface-muted)]" />
              <div className="h-11 rounded-lg bg-[var(--sys-surface-muted)]" />
            </div>
          </div>
          <div className="space-y-4 lg:col-span-6">
            <div className="sys-panel rounded-xl p-5 space-y-3">
              <div className="h-4 w-48 rounded bg-[var(--sys-surface-muted)]" />
              <div className="h-20 rounded-xl bg-[var(--sys-surface-muted)]" />
              {[0, 1, 2].map((tr) => (
                <div key={tr} className="h-16 rounded-xl bg-[var(--sys-surface-muted)]" />
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Default Overview Skeleton */
        <>
          <div className="sys-panel rounded-xl p-5">
            <div className="h-48 rounded-xl bg-[var(--sys-surface-muted)]" />
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map((s) => (
              <div key={s} className="sys-panel rounded-xl p-4 space-y-2">
                <div className="h-3 w-20 rounded bg-[var(--sys-surface-muted)]" />
                <div className="h-7 w-24 rounded bg-[var(--sys-surface-muted)]" />
                <div className="h-2.5 w-28 rounded bg-[var(--sys-surface-muted)]" />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
