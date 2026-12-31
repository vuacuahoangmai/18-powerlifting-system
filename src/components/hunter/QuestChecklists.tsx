'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, CheckCircle2, Flame, Sparkles, Zap } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { DailyQuestItem, SystemQuestItem } from '@/lib/types/domain';
import { SystemPanel, HelpToggletip } from '@/components/system-ui/SystemPrimitives';
import { useSystemToast } from '@/components/system-ui/SystemToastProvider';
import { useTheme } from '@/components/system-ui/ThemeProvider';
import { getSystemTerms } from '@/lib/copy/system-copy';

export function DailyQuestChecklist({
  initialQuests,
  initialMinRequired,
  streakDays,
}: {
  initialQuests: DailyQuestItem[];
  initialMinRequired: number;
  streakDays: number;
}) {
  const router = useRouter();
  const { pushToast } = useSystemToast();
  const { rpgMode } = useTheme();
  const terms = getSystemTerms(rpgMode);

  const [quests, setQuests] = useState(initialQuests);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [liveStreak, setLiveStreak] = useState(streakDays);

  const doneCount = quests.filter((q) => q.is_completed).length;
  const goalMet = quests.length > 0 && doneCount >= initialMinRequired;
  const pct = Math.min(100, Math.round((doneCount / Math.max(1, initialMinRequired)) * 100));

  async function toggleQuest(item: DailyQuestItem) {
    const nextState = !item.is_completed;
    setBusyId(item.id);
    setQuests((prev) =>
      prev.map((q) => (q.id === item.id ? { ...q, is_completed: nextState } : q))
    );

    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc('toggle_daily_quest', {
        p_daily_quest_id: item.id,
        p_completed: nextState,
      });

      if (error) {
        setQuests((prev) =>
          prev.map((q) => (q.id === item.id ? { ...q, is_completed: !nextState } : q))
        );
        pushToast({
          title: '[LƯU Ý]',
          message: error.message,
          tone: 'warning',
        });
        return;
      }

      const res = data as {
        goal_met?: boolean;
        streak_days?: number;
        xp_gained?: number;
      } | null;

      if (typeof res?.streak_days === 'number') {
        setLiveStreak(res.streak_days);
      }

      if (res?.goal_met && (res?.xp_gained ?? 0) > 0) {
        pushToast({
          title: '[CHUỖI NGÀY DUY TRÌ]',
          message: `Đạt chỉ tiêu hôm nay! Chuỗi hiện tại: ${res.streak_days ?? liveStreak} ngày.`,
          xpDelta: res.xp_gained,
          tone: 'quest',
        });
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <SystemPanel>
      <div className="flex items-start justify-between gap-2 border-b border-[var(--sys-border)] pb-2.5">
        <div className="flex items-center gap-2">
          <Flame className="h-4 w-4 text-[var(--sys-accent-2)]" aria-hidden="true" />
          <h2 className="font-hud text-base font-bold text-[var(--sys-text-strong)]">
            {terms.dailyQuestTitle}
          </h2>
          <HelpToggletip
            label={terms.dailyQuestTitle}
            content="Tick đủ số thói quen tối thiểu mỗi ngày để giữ chuỗi liên tiếp và nhận tối đa 200 EXP gốc/tuần (nhân Hệ số Kỷ luật)."
          />
        </div>
        <span
          className={`tabular-nums rounded-md px-2 py-0.5 font-hud text-xs font-bold ${
            goalMet
              ? 'bg-emerald-500/15 text-[var(--sys-green)]'
              : 'bg-[var(--sys-accent2-soft)] text-[var(--sys-accent-2)]'
          }`}
        >
          {doneCount}/{initialMinRequired} mục
        </span>
      </div>

      <div className="mt-3">
        <div className="flex items-center justify-between text-xs text-[var(--sys-text-muted)]">
          <span>
            {goalMet
              ? 'Đã hoàn thành chỉ tiêu giữ chuỗi hôm nay'
              : `Cần thêm ${Math.max(0, initialMinRequired - doneCount)} mục để giữ chuỗi`}
          </span>
          <span className="tabular-nums font-semibold text-[var(--sys-text-strong)]">
            {liveStreak} ngày
          </span>
        </div>
        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--sys-surface-muted)]">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${pct}%`,
              backgroundColor: goalMet ? 'var(--sys-green)' : 'var(--sys-accent-2)',
            }}
          />
        </div>
      </div>

      <ul className="mt-3 space-y-2">
        {quests.map((q) => (
          <li key={q.id}>
            <button
              type="button"
              disabled={busyId === q.id}
              onClick={() => toggleQuest(q)}
              aria-pressed={q.is_completed}
              className={`flex min-h-11 w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                q.is_completed
                  ? 'border-[var(--sys-green)]/50 bg-emerald-500/10'
                  : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)] hover:border-[var(--sys-accent)]'
              }`}
            >
              <span
                className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
                  q.is_completed
                    ? 'border-[var(--sys-green)] bg-[var(--sys-green)] text-white'
                    : 'border-[var(--sys-border-strong)] bg-[var(--sys-surface)] text-transparent'
                }`}
              >
                <Check className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className={`block text-sm font-semibold ${
                    q.is_completed
                      ? 'text-[var(--sys-green)] line-through opacity-85'
                      : 'text-[var(--sys-text-strong)]'
                  }`}
                >
                  {q.title}
                </span>
                {q.description && (
                  <span className="block truncate text-xs text-[var(--sys-text-muted)]">
                    {q.description}
                  </span>
                )}
              </span>
              {q.target_label && (
                <span className="shrink-0 rounded bg-[var(--sys-surface)] px-2 py-0.5 font-hud text-[11px] font-bold text-[var(--sys-accent)]">
                  {q.target_label}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </SystemPanel>
  );
}

export function SystemQuestList({
  initialQuests,
}: {
  initialQuests: SystemQuestItem[];
}) {
  const router = useRouter();
  const { pushToast } = useSystemToast();
  const { rpgMode } = useTheme();
  const terms = getSystemTerms(rpgMode);

  const [quests, setQuests] = useState(initialQuests);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  async function completeQuest(quest: SystemQuestItem) {
    if (quest.is_completed) return;
    setBusyId(quest.id);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc('complete_system_quest', {
        p_system_quest_id: quest.id,
        p_note: notes[quest.id]?.trim() || undefined,
      });

      if (error) {
        pushToast({
          title: '[LƯU Ý]',
          message: error.message,
          tone: 'warning',
        });
        return;
      }

      const res = data as { xp_gained?: number } | null;
      setQuests((prev) =>
        prev.map((q) =>
          q.id === quest.id
            ? {
                ...q,
                is_completed: true,
                completed_note: notes[quest.id]?.trim() || null,
              }
            : q
        )
      );

      pushToast({
        title: terms.questCompleteToast,
        message: quest.title,
        xpDelta: res?.xp_gained ?? 0,
        tone: 'quest',
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <SystemPanel>
      <div className="flex items-start justify-between gap-2 border-b border-[var(--sys-border)] pb-2.5">
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-[var(--sys-accent)]" aria-hidden="true" />
          <h2 className="font-hud text-base font-bold text-[var(--sys-text-strong)]">
            {terms.systemQuestTitle}
          </h2>
          <HelpToggletip
            label={terms.systemQuestTitle}
            content="Thử thách bổ sung (2 lần/tuần) do Coach giao riêng theo nhánh tập của bạn. Hoàn thành mỗi thử thách nhận 75 EXP gốc (tối đa 150 EXP/tuần)."
          />
        </div>
        <span className="tabular-nums font-hud text-xs font-bold text-[var(--sys-accent)]">
          2 lần / tuần
        </span>
      </div>

      {quests.length === 0 ? (
        <p className="mt-3 text-sm text-[var(--sys-text-muted)]">
          Hiện chưa có thử thách mới từ Coach cho nhánh tập của bạn.
        </p>
      ) : (
        <div className="mt-3 space-y-2.5">
          {quests.map((sq) => (
            <div
              key={sq.id}
              className={`rounded-xl border p-3.5 ${
                sq.is_completed
                  ? 'border-[var(--sys-green)]/50 bg-emerald-500/10'
                  : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <Sparkles
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      sq.is_completed ? 'text-[var(--sys-green)]' : 'text-[var(--sys-accent)]'
                    }`}
                    aria-hidden="true"
                  />
                  <h3 className="font-hud text-sm font-bold text-[var(--sys-text-strong)]">
                    {sq.title}
                  </h3>
                </div>
                <span className="tabular-nums shrink-0 rounded bg-[var(--sys-accent-soft)] px-2 py-0.5 font-hud text-xs font-bold text-[var(--sys-accent)]">
                  +{sq.xp_base} EXP gốc
                </span>
              </div>

              <p className="mt-1.5 text-xs leading-relaxed text-[var(--sys-text)]">
                {sq.description}
              </p>

              {sq.is_completed ? (
                <div className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--sys-green)]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Đã hoàn thành
                  {sq.completed_note ? ` — "${sq.completed_note}"` : ''}
                </div>
              ) : (
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={notes[sq.id] ?? ''}
                    onChange={(e) =>
                      setNotes((prev) => ({ ...prev, [sq.id]: e.target.value }))
                    }
                    placeholder="Ghi chú nhanh cho Coach (tuỳ chọn)..."
                    className="sys-input flex-1 rounded-lg px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    disabled={busyId === sq.id}
                    onClick={() => completeQuest(sq)}
                    className="sys-glow-btn inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg px-3.5 font-hud text-xs font-bold disabled:opacity-50"
                  >
                    {busyId === sq.id ? 'Đang gửi...' : 'Xác nhận hoàn thành'}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </SystemPanel>
  );
}
