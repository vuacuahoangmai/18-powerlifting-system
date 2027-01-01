import type {
  ClassType,
  MetricType,
  ProgressionSuggestionItem,
  TemplateDayItem,
  WeekSystemSuggestion,
} from '@/lib/types/domain';

export function calculateE1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 100) / 100;
  return Math.round(weightKg * (1 + reps / 30) * 100) / 100;
}

export function roundToNearest25(weightKg: number): number {
  return Math.round(weightKg / 2.5) * 2.5;
}

export interface PreviousExerciseSummary {
  workout_day_index: number;
  workout_title: string;
  order_index: number;
  exercise_name: string;
  is_main_quest: boolean;
  metric_type: MetricType;
  target_sets: number;
  target_reps: string;
  target_intensity: string | null;
  target_weight: number | null;
  coach_cue: string | null;
  logged_sets: number;
  avg_logged_weight: number | null;
  max_logged_weight: number | null;
  avg_logged_reps: number | null;
}

export interface GenerateWeekInput {
  classType: ClassType;
  targetWeekNumber: number;
  previousPhaseName: string;
  targetPhaseName: string;
  previousDays: Array<{
    day_index: number;
    title: string;
    is_completed: boolean;
    exercises: PreviousExerciseSummary[];
  }>;
  latestHealthScore: number | null;
  latestReadinessScore?: number | null;
  phaseTemplateDays?: TemplateDayItem[] | null;
}

const PHILOSOPHY_LABELS: Record<ClassType, string> = {
  FITNESS: 'RP Volume Landmarks (MEV → MAV → MRV)',
  STRENGTH_POWER: 'Westside Conjugate × RTS (RPE Autoregulation)',
  HYBRID: 'Concurrent Powerbuilding (RTS Big 3 × RP Capped MRV)',
};

function adjustRirLabel(intensity: string | null, delta: number): string | null {
  if (!intensity) return null;
  const match = intensity.match(/RIR\s*(\d+(?:\.\d+)?)/i);
  if (!match) return intensity;
  const current = parseFloat(match[1]);
  const next = Math.max(0, Math.min(5, current + delta));
  return intensity.replace(/RIR\s*\d+(?:\.\d+)?/i, `RIR ${next}`);
}

function bumpRepRange(reps: string, delta: number): string {
  const rangeMatch = reps.match(/^(\d+)\s*-\s*(\d+)$/);
  if (rangeMatch) {
    const low = Math.max(1, parseInt(rangeMatch[1], 10) + delta);
    const high = Math.max(low, parseInt(rangeMatch[2], 10) + delta);
    return `${low}-${high}`;
  }
  const singleMatch = reps.match(/^(\d+)$/);
  if (singleMatch) {
    return String(Math.max(1, parseInt(singleMatch[1], 10) + delta));
  }
  return reps;
}

function isBarbellMainLift(name: string): boolean {
  const lower = name.toLowerCase();
  return (
    lower.includes('squat') ||
    lower.includes('bench') ||
    lower.includes('deadlift') ||
    lower.includes('overhead press') ||
    lower.includes('barbell') ||
    lower.includes('leg press') ||
    lower.includes('hack squat')
  );
}

export function generateNextWeekDraft(input: GenerateWeekInput): {
  days: TemplateDayItem[];
  suggestion: WeekSystemSuggestion;
} {
  const totalDays = input.previousDays.length || 1;
  const completedDays = input.previousDays.filter((d) => d.is_completed).length;

  const allExercises = input.previousDays.flatMap((d) => d.exercises);
  const totalTargetSets = allExercises.reduce((acc, ex) => acc + ex.target_sets, 0);
  const totalLoggedSets = allExercises.reduce((acc, ex) => acc + Math.min(ex.logged_sets, ex.target_sets), 0);
  const setCompletionRate = totalTargetSets > 0 ? totalLoggedSets / totalTargetSets : completedDays / totalDays;
  const completionRate = Math.round(setCompletionRate * 100);

  const missedSessions = totalDays - completedDays;
  const vit = input.latestHealthScore;
  const readiness =
    typeof input.latestReadinessScore === 'number' && !Number.isNaN(input.latestReadinessScore)
      ? input.latestReadinessScore
      : null;
  const isPhaseTransition = input.previousPhaseName !== input.targetPhaseName;
  const philosophyLabel = PHILOSOPHY_LABELS[input.classType];

  // Determine overall rule engine directive combining Vitality Score + Readiness (1-10)
  const fatigueAlert =
    (vit !== null && vit < 55) ||
    (readiness !== null && readiness <= 4) ||
    missedSessions >= 2 ||
    completionRate < 70;
  const severeFatigue =
    (vit !== null && vit < 45) || (readiness !== null && readiness <= 3);
  const canProgress =
    !fatigueAlert &&
    completionRate >= 85 &&
    (vit === null || vit >= 75) &&
    (readiness === null || readiness >= 7);

  const readinessText = readiness !== null ? `${readiness}/10` : 'Chưa nhập';

  const suggestionItems: ProgressionSuggestionItem[] = [];

  // If entering a new phase and a matching template exists, hydrate structure from phase template
  if (isPhaseTransition && input.phaseTemplateDays && input.phaseTemplateDays.length > 0) {
    const previousBestByName = new Map<string, number>();
    for (const ex of allExercises) {
      const refWeight = ex.max_logged_weight ?? ex.target_weight;
      if (refWeight && refWeight > 0) {
        previousBestByName.set(ex.exercise_name.toLowerCase(), refWeight);
      }
    }

    const days: TemplateDayItem[] = input.phaseTemplateDays.map((day) => ({
      day_index: day.day_index,
      title: day.title,
      exercises: day.exercises.map((ex) => {
        const prevW = previousBestByName.get(ex.exercise_name.toLowerCase()) ?? ex.target_weight ?? null;
        let nextW = prevW;
        if (prevW && input.targetPhaseName === 'Deload') {
          nextW = roundToNearest25(prevW * 0.8);
        } else if (prevW && fatigueAlert) {
          nextW = roundToNearest25(prevW * 0.925);
        }

        suggestionItems.push({
          exercise_name: ex.exercise_name,
          previous_weight: prevW,
          suggested_weight: nextW,
          previous_reps: ex.target_reps,
          suggested_reps: ex.target_reps,
          previous_intensity: ex.target_intensity,
          suggested_intensity: ex.target_intensity,
          set_delta: 0,
          rationale:
            input.targetPhaseName === 'Deload'
              ? 'Chuyển sang tuần Deload — giảm tải ~20% để hồi phục CNS.'
              : `Áp dụng template Phase mới: ${input.targetPhaseName}.`,
        });

        return {
          ...ex,
          target_weight: nextW,
        };
      }),
    }));

    return {
      days,
      suggestion: {
        status: fatigueAlert ? 'FATIGUE_ALERT' : 'PHASE_TRANSITION',
        philosophy_label: philosophyLabel,
        headline: fatigueAlert
          ? `[FATIGUE ALERT] Chuyển Phase ${input.targetPhaseName} kèm cảnh báo mỏi (VIT ${vit ?? 'N/A'} · Sẵn sàng ${readinessText})`
          : `[CHUYỂN PHASE] Khởi tạo ${input.targetPhaseName} từ Template chuẩn`,
        summary: `[${philosophyLabel}] Bước từ ${input.previousPhaseName} → ${input.targetPhaseName}. Hoàn thành tuần trước: ${completionRate}%, VIT: ${vit ?? 'Chưa check-in'}, Sẵn sàng: ${readinessText}.`,
        completion_rate: completionRate,
        latest_vit: vit,
        latest_readiness: readiness,
        fatigue_alert: fatigueAlert,
        items: suggestionItems,
      },
    };
  }

  // Otherwise clone previous week and apply philosophy-specific deterministic progression rules
  const fitnessMaxSetsPerExercise =
    input.targetPhaseName === 'Higher Volume Hypertrophy' || input.targetPhaseName === 'Super Pump'
      ? 5
      : 4;
  const hybridHypertrophyMaxSets = 4; // 80-85% of Fitness MRV to protect Big 3 CNS recovery

  const days: TemplateDayItem[] = input.previousDays.map((day) => ({
    day_index: day.day_index,
    title: day.title,
    exercises: day.exercises.map((ex) => {
      const baseWeight = ex.avg_logged_weight ?? ex.target_weight ?? null;
      let nextWeight = baseWeight;
      let nextReps = ex.target_reps;
      let nextIntensity = ex.target_intensity;
      let nextSets = ex.target_sets;
      let rationale = 'Giữ nguyên mức tạ và số set để ổn định kỹ thuật.';

      const isPrimaryLift = ex.is_main_quest || isBarbellMainLift(ex.exercise_name);

      if (fatigueAlert) {
        if (input.classType === 'FITNESS') {
          // RP: pull volume back toward MEV/MV and ease RIR first
          if (ex.target_sets > 2) {
            nextSets = ex.target_sets - 1;
          }
          const easedRir = adjustRirLabel(ex.target_intensity, 1);
          if (easedRir) nextIntensity = easedRir;
          if (severeFatigue && baseWeight && baseWeight > 0) {
            nextWeight = Math.max(2.5, roundToNearest25(baseWeight * 0.95));
            rationale = '[RP FATIGUE] Kéo volume về gần MEV (-1 set, +1 RIR) và hạ 5% tạ do phục hồi thấp.';
          } else {
            rationale = '[RP FATIGUE] Cắt 1 set về gần MEV và nới +1 RIR để giải tỏa mỏi tích tụ.';
          }
        } else if (input.classType === 'HYBRID') {
          // Concurrent Powerbuilding: cut hypertrophy volume first to protect Big 3 CNS
          if (!isPrimaryLift && ex.target_sets > 2) {
            nextSets = ex.target_sets - 1;
            const easedRir = adjustRirLabel(ex.target_intensity, 1);
            if (easedRir) nextIntensity = easedRir;
            rationale = '[HYBRID FATIGUE] Cắt 1 set nhóm Hypertrophy trước để bảo vệ quỹ hồi phục cho Big 3.';
          } else if (severeFatigue && baseWeight && baseWeight > 0) {
            nextWeight = Math.max(2.5, roundToNearest25(baseWeight * 0.95));
            rationale = '[HYBRID FATIGUE] Hạ 5% tạ bài chính do mỏi nặng (VIT/Sẵn sàng thấp).';
          } else {
            rationale = '[HYBRID FATIGUE] Giữ tải bài chính, ưu tiên giảm mệt mỏi ở phần bổ trợ.';
          }
        } else {
          // STRENGTH_POWER (Westside × RTS): drop ME/main load ~7.5%, trim RE volume
          if (baseWeight && baseWeight > 0) {
            nextWeight = Math.max(2.5, roundToNearest25(baseWeight * 0.925));
          }
          if (!ex.is_main_quest && ex.target_sets > 2) {
            nextSets = ex.target_sets - 1;
          }
          rationale = '[WESTSIDE × RTS FATIGUE] Hạ ~7.5% tạ (Top-set/Back-off) và cắt 1 set RE do VIT/Sẵn sàng thấp.';
        }
      } else if (canProgress) {
        if (input.classType === 'FITNESS') {
          // RP: MEV -> MAV -> MRV progression (add +1 set up to phase ceiling, then tighten RIR or add reps/weight)
          if (ex.target_sets < fitnessMaxSetsPerExercise) {
            nextSets = ex.target_sets + 1;
            rationale = `[RP MEV→MAV→MRV] Phục hồi tốt → Tăng +1 set (tiến lên ${nextSets} set/bài).`;
          } else {
            const tighterRir = adjustRirLabel(ex.target_intensity, -1);
            if (tighterRir && tighterRir !== ex.target_intensity) {
              nextIntensity = tighterRir;
              rationale = '[RP MAV/MRV] Đã đạt trần set pha hiện tại → Siết thêm 1 RIR.';
            } else if (baseWeight && baseWeight > 0) {
              const bumped = roundToNearest25(baseWeight * 1.025);
              nextWeight = bumped > baseWeight ? bumped : baseWeight + 2.5;
              rationale = '[RP DOUBLE PROGRESSION] Chạm trần volume & RIR → Tăng +2.5kg.';
            } else {
              nextReps = bumpRepRange(ex.target_reps, 1);
              rationale = '[RP DOUBLE PROGRESSION] Tăng +1 rep mỗi set.';
            }
          }
        } else if (input.classType === 'HYBRID') {
          // Concurrent Powerbuilding: RTS load progression on Big 3 + RP capped volume on hypertrophy
          if (isPrimaryLift && baseWeight && baseWeight > 0) {
            const bumped = roundToNearest25(baseWeight * 1.025);
            nextWeight = bumped > baseWeight ? bumped : baseWeight + 2.5;
            rationale = '[HYBRID · RTS] Phục hồi tốt → Tăng +2.5kg (+2.5%) ở khung Big 3/Top-set.';
          } else if (!isPrimaryLift && ex.target_sets < hybridHypertrophyMaxSets) {
            nextSets = ex.target_sets + 1;
            rationale = `[HYBRID · RP] Tăng +1 set bổ trợ (trần MRV rút gọn ${hybridHypertrophyMaxSets} set/bài).`;
          } else {
            const tighterRir = adjustRirLabel(ex.target_intensity, -1);
            if (tighterRir && tighterRir !== ex.target_intensity) {
              nextIntensity = tighterRir;
              rationale = '[HYBRID · RP] Đạt trần set bổ trợ → Siết thêm 1 RIR.';
            } else {
              nextReps = bumpRepRange(ex.target_reps, 1);
              rationale = '[HYBRID · RP] Tăng +1 rep mỗi set bổ trợ.';
            }
          }
        } else {
          // STRENGTH_POWER (Westside × RTS): progressive overload on ME/Main lifts, RIR/reps on RE
          if (baseWeight && baseWeight > 0 && isPrimaryLift) {
            const bumped = roundToNearest25(baseWeight * 1.025);
            nextWeight = bumped > baseWeight ? bumped : baseWeight + 2.5;
            rationale = '[WESTSIDE × RTS] VIT & Sẵn sàng tối ưu → Đề xuất tăng +2.5kg (+2.5%) cho Top-set/Back-off.';
          } else if (ex.metric_type === 'RIR') {
            const adjustedRir = adjustRirLabel(ex.target_intensity, -1);
            if (adjustedRir && adjustedRir !== ex.target_intensity) {
              nextIntensity = adjustedRir;
              rationale = '[WESTSIDE RE] Đủ chỉ tiêu & phục hồi tốt → Siết thêm 1 RIR.';
            } else {
              nextReps = bumpRepRange(ex.target_reps, 1);
              rationale = '[WESTSIDE RE] Đủ chỉ tiêu & phục hồi tốt → Tăng +1 rep mỗi set.';
            }
          } else {
            nextReps = bumpRepRange(ex.target_reps, 1);
            rationale = '[RTS] Tăng +1 rep hoặc giữ chắc kỹ thuật ở RPE mục tiêu.';
          }
        }
      } else {
        rationale =
          (vit !== null && vit >= 55 && vit < 75) || (readiness !== null && readiness >= 5 && readiness <= 6)
            ? `Phục hồi mức trung bình (VIT ${vit ?? 'N/A'} · Sẵn sàng ${readinessText}): Giữ nguyên tải để ổn định.`
            : 'Chưa hoàn thành đủ khối lượng tuần trước: giữ nguyên tải.';
      }

      suggestionItems.push({
        exercise_name: ex.exercise_name,
        previous_weight: baseWeight,
        suggested_weight: nextWeight,
        previous_reps: ex.target_reps,
        suggested_reps: nextReps,
        previous_intensity: ex.target_intensity,
        suggested_intensity: nextIntensity,
        set_delta: nextSets - ex.target_sets,
        rationale,
      });

      return {
        order_index: ex.order_index,
        exercise_name: ex.exercise_name,
        is_main_quest: ex.is_main_quest,
        metric_type: ex.metric_type,
        target_sets: nextSets,
        target_reps: nextReps,
        target_intensity: nextIntensity,
        target_weight: nextWeight,
        coach_cue: ex.coach_cue,
      };
    }),
  }));

  let status: WeekSystemSuggestion['status'] = 'STABILIZE';
  let headline = `[HỆ THỐNG] Duy trì tải ổn định (${philosophyLabel})`;
  if (fatigueAlert) {
    status = 'FATIGUE_ALERT';
    headline = `[FATIGUE ALERT] Cảnh báo quá tải — Giảm tải theo ${philosophyLabel}`;
  } else if (canProgress) {
    status = 'PROGRESSIVE_OVERLOAD';
    headline =
      input.classType === 'FITNESS'
        ? '[RP · TĂNG TIẾN] Sẵn sàng nâng volume MEV → MAV → MRV'
        : input.classType === 'HYBRID'
          ? '[HYBRID · TĂNG TIẾN] Nâng tải Big 3 (RTS) & volume bổ trợ (RP)'
          : '[WESTSIDE × RTS · TĂNG TIẾN] Sẵn sàng nâng tải +2.5% / +2.5kg';
  }

  return {
    days,
    suggestion: {
      status,
      philosophy_label: philosophyLabel,
      headline,
      summary: `[${philosophyLabel}] Hoàn thành: ${completionRate}% (${completedDays}/${totalDays} buổi) • VIT: ${vit ?? 'Chưa nộp'} • Sẵn sàng: ${readinessText}.`,
      completion_rate: completionRate,
      latest_vit: vit,
      latest_readiness: readiness,
      fatigue_alert: fatigueAlert,
      items: suggestionItems,
    },
  };
}
