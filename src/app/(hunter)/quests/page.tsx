import React from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Circle, Dumbbell } from 'lucide-react';
import { requireAuthProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { fetchHunterOverview } from '@/lib/data/hunter-queries';
import { METRIC_TOOLTIPS, getSystemTerms } from '@/lib/copy/system-copy';
import { DailyQuestChecklist, SystemQuestList } from '@/components/hunter/QuestChecklists';
import {
  HelpToggletip,
  SystemHeaderTag,
  SystemPanel,
} from '@/components/system-ui/SystemPrimitives';

export default async function HunterQuestsPage() {
  const { profile } = await requireAuthProfile();
  const supabase = await createClient();
  const terms = getSystemTerms(Boolean(profile.rpg_mode));

  const [overview, weeksRes] = await Promise.all([
    fetchHunterOverview(supabase, profile.id),
    supabase
      .from('program_cycles')
      .select('id')
      .eq('hunter_id', profile.id)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(async ({ data: cycle }) => {
        if (!cycle) return { data: [] };
        return supabase
          .from('program_weeks')
          .select('*, workouts(*, workout_exercises(id))')
          .eq('cycle_id', cycle.id)
          .in('status', ['published', 'completed'])
          .order('week_number', { ascending: false });
      }),
  ]);

  const visibleWeeks = weeksRes.data ?? [];

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-hud text-xs font-bold tracking-wider text-[var(--sys-accent)]">
            CHƯƠNG TRÌNH TẬP LUYỆN
          </p>
          <div className="mt-0.5 flex items-center gap-2">
            <h1 className="font-hud text-2xl font-extrabold text-[var(--sys-text-strong)] sm:text-3xl">
              Lịch tập &amp; {terms.dailyQuestTitle}
            </h1>
            <HelpToggletip
              label={METRIC_TOOLTIPS.SET_COMPLETION.label}
              content={METRIC_TOOLTIPS.SET_COMPLETION.content}
            />
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Weekly Training Workouts */}
        <div className="space-y-4 lg:col-span-7">
          {visibleWeeks.length === 0 ? (
            <SystemPanel>
              <p className="py-8 text-center text-sm text-[var(--sys-text-muted)]">
                Coach chưa ban hành tuần tập mới. Hệ thống sẽ hiển thị ngay khi Tuần 1 được mở khóa.
              </p>
            </SystemPanel>
          ) : (
            visibleWeeks.map((wk) => {
              const workoutsRaw = Array.isArray(wk.workouts) ? wk.workouts : [];
              const workouts = workoutsRaw
                .slice()
                .sort((a, b) => a.day_index - b.day_index);

              return (
                <SystemPanel key={wk.id}>
                  <SystemHeaderTag
                    label={`Tuần ${wk.week_number} • ${wk.phase_name}`}
                    rightText={wk.status === 'completed' ? 'Hoàn thành' : 'Đang mở'}
                  />
                  {wk.coach_note && (
                    <p className="mt-2.5 rounded-lg border border-[var(--sys-border)] bg-[var(--sys-accent-soft)] px-3 py-2 text-xs text-[var(--sys-text)]">
                      <strong className="text-[var(--sys-accent)]">Lưu ý Coach:</strong> {wk.coach_note}
                    </p>
                  )}

                  <ul className="mt-3 space-y-2.5">
                    {workouts.map((day) => {
                      const exs = Array.isArray(day.workout_exercises)
                        ? day.workout_exercises
                        : [];
                      return (
                        <li key={day.id}>
                          <Link
                            href={`/quests/${day.id}`}
                            className={`flex min-h-14 items-center justify-between gap-3 rounded-xl border p-3.5 transition ${
                              day.is_completed
                                ? 'border-[var(--sys-green)]/45 bg-emerald-500/10'
                                : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)] hover:border-[var(--sys-accent)]'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              {day.is_completed ? (
                                <CheckCircle2
                                  className="h-5 w-5 shrink-0 text-[var(--sys-green)]"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Circle
                                  className="h-5 w-5 shrink-0 text-[var(--sys-accent)]"
                                  aria-hidden="true"
                                />
                              )}
                              <div className="min-w-0">
                                <p className="truncate font-hud text-base font-bold text-[var(--sys-text-strong)]">
                                  {day.title}
                                </p>
                                <p className="tabular-nums text-xs text-[var(--sys-text-muted)]">
                                  <Dumbbell className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                                  {exs.length} bài tập trong buổi
                                </p>
                              </div>
                            </div>
                            <ArrowRight
                              className="h-4 w-4 shrink-0 text-[var(--sys-text-muted)]"
                              aria-hidden="true"
                            />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </SystemPanel>
              );
            })
          )}
        </div>

        {/* Habit & Challenge Sidebar Column */}
        <div className="space-y-5 lg:col-span-5">
          <DailyQuestChecklist
            initialQuests={overview.dailyQuests}
            initialMinRequired={overview.dailyMinRequired}
            streakDays={overview.streakDays}
          />
          <SystemQuestList initialQuests={overview.systemQuests} />
        </div>
      </div>
    </div>
  );
}
