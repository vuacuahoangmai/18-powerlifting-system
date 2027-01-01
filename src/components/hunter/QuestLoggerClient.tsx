'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, CheckCircle2, Dumbbell, Minus, Plus, Trophy } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useSystemToast } from '@/components/system-ui/SystemToastProvider';
import { useTheme } from '@/components/system-ui/ThemeProvider';
import { METRIC_TOOLTIPS, getSystemTerms } from '@/lib/copy/system-copy';
import { HelpToggletip, SystemPanel } from '@/components/system-ui/SystemPrimitives';
import {
  enqueueCompleteWorkout,
  enqueueSetLog,
  getOfflineQueue,
  isLikelyNetworkError,
} from '@/lib/offline/offline-queue';

export interface QuestSetLog {
  set_number: number;
  actual_weight: number;
  actual_reps: number;
  actual_rir_rpe: number | null;
  e1rm: number | null;
  is_pr: boolean;
}

export interface PreviousSetRef {
  set_number: number;
  actual_weight: number;
  actual_reps: number;
  actual_rir_rpe: number | null;
}

export interface QuestExerciseItem {
  id: string;
  order_index: number;
  exercise_name: string;
  metric_type: 'RIR' | 'RPE_PCT';
  target_sets: number;
  target_reps: string;
  target_intensity: string | null;
  target_weight: number | null;
  coach_cue: string | null;
  logs: QuestSetLog[];
  previousLogs: PreviousSetRef[];
}

interface SetInputState {
  weight: string;
  reps: string;
  rirRpe: string;
  saved: boolean;
  isPr: boolean;
  e1rm: number | null;
  saving: boolean;
}

function defaultRepsPlaceholder(targetReps: string, prev?: PreviousSetRef): string {
  if (prev) return String(prev.actual_reps);
  const firstNum = targetReps.match(/^\d+/);
  return firstNum ? firstNum[0] : '8';
}

function defaultIntensityPlaceholder(
  intensity: string | null,
  prev?: PreviousSetRef
): string {
  if (prev && prev.actual_rir_rpe !== null) return String(prev.actual_rir_rpe);
  const m = intensity?.match(/(?:RIR|RPE)\s*(\d+(?:\.\d+)?)/i);
  return m ? m[1] : '';
}

export function QuestLoggerClient({
  workoutId,
  workoutTitle,
  weekNumber,
  phaseName,
  isCompleted: initialCompleted,
  exercises,
}: {
  workoutId: string;
  workoutTitle: string;
  weekNumber: number;
  phaseName: string;
  isCompleted: boolean;
  exercises: QuestExerciseItem[];
}) {
  const router = useRouter();
  const { pushToast } = useSystemToast();
  const { rpgMode } = useTheme();
  const terms = getSystemTerms(rpgMode);

  const [isCompleted, setIsCompleted] = useState(initialCompleted);
  const [completingWorkout, setCompletingWorkout] = useState(false);

  const [inputs, setInputs] = useState<Record<string, SetInputState>>(() => {
    const initial: Record<string, SetInputState> = {};
    for (const ex of exercises) {
      for (let s = 1; s <= ex.target_sets; s++) {
        const key = `${ex.id}:${s}`;
        const existing = ex.logs.find((l) => l.set_number === s);
        initial[key] = {
          weight: existing ? String(existing.actual_weight) : '',
          reps: existing ? String(existing.actual_reps) : '',
          rirRpe:
            existing && existing.actual_rir_rpe !== null
              ? String(existing.actual_rir_rpe)
              : '',
          saved: Boolean(existing),
          isPr: existing?.is_pr ?? false,
          e1rm: existing?.e1rm ?? null,
          saving: false,
        };
      }
    }
    return initial;
  });

  // Restore any locally queued offline sets/completion for this workout
  useEffect(() => {
    const queued = getOfflineQueue();
    if (queued.length === 0) return;
    let hasCompletion = false;
    const setUpdates: Record<string, Partial<SetInputState>> = {};
    for (const item of queued) {
      if (
        item.type === 'record_exercise_set' &&
        item.payload.workout_id === workoutId
      ) {
        const key = `${item.payload.workout_exercise_id}:${item.payload.set_number}`;
        setUpdates[key] = {
          weight: String(item.payload.weight),
          reps: String(item.payload.reps),
          rirRpe: item.payload.rir_rpe !== null ? String(item.payload.rir_rpe) : '',
          saved: true,
          saving: false,
        };
      } else if (
        item.type === 'complete_workout_quest' &&
        item.payload.workout_id === workoutId
      ) {
        hasCompletion = true;
      }
    }

    if (Object.keys(setUpdates).length > 0) {
      setInputs((prev) => {
        const next = { ...prev };
        for (const [k, patch] of Object.entries(setUpdates)) {
          if (next[k]) {
            next[k] = { ...next[k], ...patch };
          }
        }
        return next;
      });
    }
    if (hasCompletion) {
      setIsCompleted(true);
    }
  }, [workoutId]);

  const totalSets = exercises.reduce((sum, ex) => sum + ex.target_sets, 0);
  const completedSets = Object.values(inputs).filter((v) => v.saved).length;

  const hasRpeExercises = exercises.some((e) => e.metric_type === 'RPE_PCT');
  const hasRirExercises = exercises.some((e) => e.metric_type === 'RIR');

  function updateField(key: string, field: 'weight' | 'reps' | 'rirRpe', value: string) {
    setInputs((prev) => ({
      ...prev,
      [key]: { ...prev[key], [field]: value },
    }));
  }

  function nudgeWeight(key: string, delta: number, fallbackWeight: string) {
    const curr = inputs[key]?.weight || fallbackWeight || '0';
    const next = Math.max(0, Math.round((parseFloat(curr) + delta) * 10) / 10);
    updateField(key, 'weight', String(next));
  }

  async function saveSet(ex: QuestExerciseItem, setNumber: number) {
    const key = `${ex.id}:${setNumber}`;
    const prevLog =
      ex.previousLogs.find((l) => l.set_number === setNumber) ??
      ex.previousLogs[0];

    const fallbackWeight =
      ex.target_weight !== null
        ? String(ex.target_weight)
        : prevLog
          ? String(prevLog.actual_weight)
          : '';
    const fallbackReps = defaultRepsPlaceholder(ex.target_reps, prevLog);
    const fallbackRir = defaultIntensityPlaceholder(ex.target_intensity, prevLog);

    const rawState = inputs[key];
    const weightVal = parseFloat(rawState.weight || fallbackWeight);
    const repsVal = parseInt(rawState.reps || fallbackReps, 10);
    const rirStr = rawState.rirRpe || fallbackRir;
    const rirVal = rirStr ? parseFloat(rirStr) : null;

    if (Number.isNaN(weightVal) || weightVal < 0 || Number.isNaN(repsVal) || repsVal <= 0) {
      pushToast({
        title: '[LƯU Ý]',
        message: 'Vui lòng nhập mức tạ (kg) và số lần tập hợp lệ.',
        tone: 'warning',
      });
      return;
    }

    setInputs((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        weight: String(weightVal),
        reps: String(repsVal),
        rirRpe: rirVal !== null ? String(rirVal) : '',
        saving: true,
      },
    }));

    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        throw new Error('Failed to fetch (offline)');
      }
      const supabase = createClient();
      const { data, error } = await supabase.rpc('record_exercise_set', {
        p_workout_exercise_id: ex.id,
        p_set_number: setNumber,
        p_weight: weightVal,
        p_reps: repsVal,
        p_rir_rpe: rirVal ?? undefined,
      });

      if (error) throw error;
      const result = data as { e1rm?: number; is_pr?: boolean; xp_gained?: number } | null;

      setInputs((prev) => ({
        ...prev,
        [key]: {
          ...prev[key],
          saved: true,
          saving: false,
          isPr: Boolean(result?.is_pr),
          e1rm: result?.e1rm ?? null,
        },
      }));

      pushToast({
        title: result?.is_pr ? '[PHÁ KỶ LỤC PR!]' : terms.questCompleteToast,
        message: result?.is_pr
          ? `${ex.exercise_name}: ${weightVal}kg × ${repsVal} (e1RM ${result.e1rm}kg)`
          : `${ex.exercise_name} — Hiệp ${setNumber}: ${weightVal}kg × ${repsVal}`,
        xpDelta: result?.xp_gained ?? 0,
        tone: 'quest',
      });
    } catch (err: unknown) {
      if (isLikelyNetworkError(err)) {
        enqueueSetLog({
          workout_id: workoutId,
          workout_exercise_id: ex.id,
          exercise_name: ex.exercise_name,
          set_number: setNumber,
          weight: weightVal,
          reps: repsVal,
          rir_rpe: rirVal,
        });
        setInputs((prev) => ({
          ...prev,
          [key]: { ...prev[key], saved: true, saving: false },
        }));
        pushToast({
          title: '[ĐÃ LƯU NGOẠI TUYẾN]',
          message: `${ex.exercise_name} — Hiệp ${setNumber} (${weightVal}kg × ${repsVal}) đã lưu vào máy, sẽ tự đồng bộ khi có mạng.`,
          tone: 'info',
        });
        return;
      }

      setInputs((prev) => ({
        ...prev,
        [key]: { ...prev[key], saving: false },
      }));
      pushToast({
        title: '[LƯU Ý]',
        message: err instanceof Error ? err.message : 'Không thể lưu hiệp tập',
        tone: 'warning',
      });
    }
  }

  async function handleCompleteWorkout() {
    setCompletingWorkout(true);
    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        throw new Error('Failed to fetch (offline)');
      }
      const supabase = createClient();
      const { data, error } = await supabase.rpc('complete_workout_quest', {
        p_workout_id: workoutId,
      });
      if (error) throw error;
      const result = data as { week_completed?: boolean; xp_gained?: number } | null;
      setIsCompleted(true);
      pushToast({
        title: result?.week_completed
          ? '[HOÀN TẤT TUẦN TẬP]'
          : terms.questCompleteToast,
        message: result?.week_completed
          ? `Bạn đã hoàn thành toàn bộ buổi tập Tuần ${weekNumber}!`
          : `Đã ghi nhận hoàn tất buổi tập ${workoutTitle}.`,
        xpDelta: result?.xp_gained ?? 0,
        tone: 'quest',
      });
      router.refresh();
    } catch (err: unknown) {
      if (isLikelyNetworkError(err)) {
        enqueueCompleteWorkout({
          workout_id: workoutId,
          workout_title: workoutTitle,
        });
        setIsCompleted(true);
        pushToast({
          title: '[ĐÃ LƯU NGOẠI TUYẾN]',
          message: `Đã lưu hoàn tất buổi ${workoutTitle} vào máy — sẽ tự đồng bộ EXP ngay khi có mạng.`,
          tone: 'info',
        });
        return;
      }
      pushToast({
        title: '[LƯU Ý]',
        message: err instanceof Error ? err.message : 'Lỗi hoàn thành buổi tập',
        tone: 'warning',
      });
    } finally {
      setCompletingWorkout(false);
    }
  }

  return (
    <div className="space-y-4">
      <SystemPanel>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-hud text-xs font-bold text-[var(--sys-accent)]">
              Tuần {weekNumber} • {phaseName}
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <h1 className="font-hud text-2xl font-extrabold text-[var(--sys-text-strong)]">
                {workoutTitle}
              </h1>
              <HelpToggletip
                label={METRIC_TOOLTIPS.WEEKLY_VOLUME.label}
                content={METRIC_TOOLTIPS.WEEKLY_VOLUME.content}
              />
            </div>
          </div>
          <span className="tabular-nums rounded-lg border border-[var(--sys-border-strong)] bg-[var(--sys-accent-soft)] px-3 py-1 font-hud text-sm font-bold text-[var(--sys-accent)]">
            {completedSets}/{totalSets} sets
          </span>
        </div>

        {/* Beginner-friendly quick legend for RIR / RPE / Volume right at top */}
        <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-[var(--sys-text-muted)]">
          <span>
            Chạm nút +/- 2.5kg hoặc chạm thẳng <strong className="text-[var(--sys-accent)]">✓</strong> để lưu số gợi ý.
          </span>
          {hasRirExercises && (
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--sys-text)]">
              RIR là gì?
              <HelpToggletip
                label={METRIC_TOOLTIPS.RIR.label}
                content={METRIC_TOOLTIPS.RIR.content}
              />
            </span>
          )}
          {hasRpeExercises && (
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--sys-text)]">
              RPE là gì?
              <HelpToggletip
                label={METRIC_TOOLTIPS.RPE.label}
                content={METRIC_TOOLTIPS.RPE.content}
              />
            </span>
          )}
        </div>
      </SystemPanel>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {exercises.map((ex, idx) => {
          const isRpe = ex.metric_type === 'RPE_PCT';
          const intensityTooltip = isRpe ? METRIC_TOOLTIPS.RPE : METRIC_TOOLTIPS.RIR;

          return (
            <SystemPanel key={ex.id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[var(--sys-accent-soft)] font-hud text-xs font-bold text-[var(--sys-accent)]">
                      {idx + 1}
                    </span>
                    <h2 className="font-hud text-lg font-bold text-[var(--sys-text-strong)]">
                      {ex.exercise_name}
                    </h2>
                  </div>
                  <p className="tabular-nums mt-1 text-xs font-medium text-[var(--sys-text-muted)]">
                    {ex.target_sets} sets × {ex.target_reps} reps
                    {ex.target_intensity ? ` • ${ex.target_intensity}` : ''}
                    {ex.target_weight ? ` • Mục tiêu ${ex.target_weight}kg` : ''}
                  </p>
                </div>
                <Dumbbell className="h-4 w-4 shrink-0 text-[var(--sys-text-muted)]" aria-hidden="true" />
              </div>

              {ex.coach_cue && (
                <p className="mt-2.5 rounded-lg border border-[var(--sys-border)] bg-[var(--sys-surface-muted)] px-3 py-1.5 text-xs text-[var(--sys-text)]">
                  <strong className="text-[var(--sys-accent)]">Lưu ý kỹ thuật:</strong> {ex.coach_cue}
                </p>
              )}

              {ex.previousLogs.length > 0 && (
                <p className="tabular-nums mt-2 text-xs text-[var(--sys-text-muted)]">
                  Tuần trước:{' '}
                  {ex.previousLogs
                    .map(
                      (l) =>
                        `${l.actual_weight}kg×${l.actual_reps}${
                          l.actual_rir_rpe !== null ? ` @${l.actual_rir_rpe}` : ''
                        }`
                    )
                    .join(' | ')}
                </p>
              )}

              <div className="mt-3 space-y-2">
                <div className="grid grid-cols-12 items-center gap-1.5 px-1 font-hud text-xs font-semibold text-[var(--sys-text-muted)]">
                  <div className="col-span-1">Set</div>
                  <div className="col-span-4">Tạ (kg)</div>
                  <div className="col-span-3">Reps</div>
                  <div className="col-span-2 flex items-center justify-center gap-1">
                    <span>{isRpe ? 'RPE' : 'RIR'}</span>
                    <HelpToggletip
                      label={intensityTooltip.label}
                      content={intensityTooltip.content}
                    />
                  </div>
                  <div className="col-span-2 text-center">Lưu</div>
                </div>

                {Array.from({ length: ex.target_sets }, (_, i) => i + 1).map((setNum) => {
                  const key = `${ex.id}:${setNum}`;
                  const st = inputs[key];
                  const prevLog =
                    ex.previousLogs.find((l) => l.set_number === setNum) ??
                    ex.previousLogs[0];

                  const phWeight =
                    ex.target_weight !== null
                      ? String(ex.target_weight)
                      : prevLog
                        ? String(prevLog.actual_weight)
                        : '0';
                  const phReps = defaultRepsPlaceholder(ex.target_reps, prevLog);
                  const phRir = defaultIntensityPlaceholder(ex.target_intensity, prevLog);

                  return (
                    <div
                      key={key}
                      className={`rounded-xl border p-2 transition ${
                        st.saved
                          ? 'border-[var(--sys-green)]/55 bg-emerald-500/10'
                          : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)]'
                      }`}
                    >
                      <div className="grid grid-cols-12 items-center gap-1.5">
                        <div className="tabular-nums col-span-1 text-center font-hud text-sm font-bold text-[var(--sys-text)]">
                          {setNum}
                        </div>

                        <div className="col-span-4">
                          <input
                            type="text"
                            inputMode="decimal"
                            aria-label={`${ex.exercise_name} Set ${setNum} Tạ kg`}
                            placeholder={phWeight}
                            value={st.weight}
                            onChange={(e) => updateField(key, 'weight', e.target.value)}
                            className="sys-input tabular-nums min-h-11 w-full rounded-lg px-2 text-center font-semibold placeholder:text-[var(--sys-text-muted)]/55"
                          />
                        </div>

                        <div className="col-span-3">
                          <input
                            type="text"
                            inputMode="numeric"
                            aria-label={`${ex.exercise_name} Set ${setNum} Reps`}
                            placeholder={phReps}
                            value={st.reps}
                            onChange={(e) => updateField(key, 'reps', e.target.value)}
                            className="sys-input tabular-nums min-h-11 w-full rounded-lg px-2 text-center font-semibold placeholder:text-[var(--sys-text-muted)]/55"
                          />
                        </div>

                        <div className="col-span-2">
                          <input
                            type="text"
                            inputMode="decimal"
                            aria-label={`${ex.exercise_name} Set ${setNum} ${isRpe ? 'RPE' : 'RIR'}`}
                            placeholder={phRir || (isRpe ? '8' : '2')}
                            value={st.rirRpe}
                            onChange={(e) => updateField(key, 'rirRpe', e.target.value)}
                            className="sys-input tabular-nums min-h-11 w-full rounded-lg px-1 text-center text-sm placeholder:text-[var(--sys-text-muted)]/55"
                          />
                        </div>

                        <div className="col-span-2 flex justify-center">
                          <button
                            type="button"
                            disabled={st.saving}
                            onClick={() => saveSet(ex, setNum)}
                            aria-label={`Hoàn thành Set ${setNum} ${ex.exercise_name}`}
                            className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border transition ${
                              st.saved
                                ? 'border-[var(--sys-green)] bg-[var(--sys-green)] text-white'
                                : 'border-[var(--sys-border-strong)] bg-[var(--sys-accent-soft)] text-[var(--sys-accent)] active:scale-95'
                            }`}
                          >
                            <Check className="h-5 w-5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-1.5 flex items-center justify-between px-1">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => nudgeWeight(key, -2.5, phWeight)}
                            className="sys-compact-btn inline-flex h-7 items-center gap-0.5 rounded border border-[var(--sys-border)] bg-[var(--sys-surface)] px-2 text-xs text-[var(--sys-text-muted)] hover:text-[var(--sys-text-strong)]"
                          >
                            <Minus className="h-3 w-3" /> 2.5kg
                          </button>
                          <button
                            type="button"
                            onClick={() => nudgeWeight(key, 2.5, phWeight)}
                            className="sys-compact-btn inline-flex h-7 items-center gap-0.5 rounded border border-[var(--sys-border)] bg-[var(--sys-surface)] px-2 text-xs font-semibold text-[var(--sys-accent)]"
                          >
                            <Plus className="h-3 w-3" /> 2.5kg
                          </button>
                        </div>

                        <div className="tabular-nums flex items-center gap-1.5 text-xs">
                          {st.e1rm && st.e1rm > 0 ? (
                            <span className="text-[var(--sys-text-muted)]">e1RM: {st.e1rm}kg</span>
                          ) : null}
                          {st.isPr && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 font-hud text-[11px] font-bold text-[var(--sys-amber)]">
                              <Trophy className="h-3 w-3" /> PR
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </SystemPanel>
          );
        })}
      </div>

      <div className="pt-2">
        <button
          type="button"
          disabled={completingWorkout}
          onClick={handleCompleteWorkout}
          className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 font-hud text-base font-bold transition ${
            isCompleted
              ? 'border border-[var(--sys-green)] bg-emerald-500/15 text-[var(--sys-green)]'
              : 'sys-glow-btn'
          }`}
        >
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          {completingWorkout
            ? 'Đang xác nhận...'
            : isCompleted
              ? 'Đã hoàn thành buổi tập (Cập nhật lại)'
              : 'Xác nhận hoàn thành buổi tập'}
        </button>
      </div>
    </div>
  );
}
