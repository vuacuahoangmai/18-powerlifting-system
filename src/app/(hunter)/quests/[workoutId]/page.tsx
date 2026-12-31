import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { requireAuthProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import {
  QuestLoggerClient,
  type PreviousSetRef,
  type QuestExerciseItem,
} from '@/components/hunter/QuestLoggerClient';
import type { MetricType } from '@/lib/types/domain';

export default async function HunterWorkoutDetailPage({
  params,
}: {
  params: Promise<{ workoutId: string }>;
}) {
  const { profile } = await requireAuthProfile();
  const { workoutId } = await params;
  const supabase = await createClient();

  const { data: workout } = await supabase
    .from('workouts')
    .select('*, program_weeks!inner(id, cycle_id, week_number, phase_name)')
    .eq('id', workoutId)
    .maybeSingle();

  if (!workout) {
    notFound();
  }

  const weekMeta = workout.program_weeks as {
    id: string;
    cycle_id: string;
    week_number: number;
    phase_name: string;
  };

  const { data: exercisesRows } = await supabase
    .from('workout_exercises')
    .select('*, exercise_logs(*)')
    .eq('workout_id', workoutId)
    .order('order_index', { ascending: true });

  const prevLogsByName = new Map<string, PreviousSetRef[]>();
  if (weekMeta.week_number > 1) {
    const { data: prevWeek } = await supabase
      .from('program_weeks')
      .select('id')
      .eq('cycle_id', weekMeta.cycle_id)
      .eq('week_number', weekMeta.week_number - 1)
      .maybeSingle();

    if (prevWeek) {
      const { data: prevWorkouts } = await supabase
        .from('workouts')
        .select('workout_exercises(exercise_name, exercise_logs(set_number, actual_weight, actual_reps, actual_rir_rpe))')
        .eq('program_week_id', prevWeek.id);

      for (const pw of prevWorkouts ?? []) {
        const pExs = Array.isArray(pw.workout_exercises) ? pw.workout_exercises : [];
        for (const pex of pExs) {
          const pLogs = Array.isArray(pex.exercise_logs) ? pex.exercise_logs : [];
          if (pLogs.length > 0) {
            prevLogsByName.set(
              pex.exercise_name.toLowerCase(),
              pLogs
                .slice()
                .sort((a, b) => a.set_number - b.set_number)
                .map((l) => ({
                  set_number: l.set_number,
                  actual_weight: Number(l.actual_weight),
                  actual_reps: Number(l.actual_reps),
                  actual_rir_rpe: l.actual_rir_rpe !== null ? Number(l.actual_rir_rpe) : null,
                }))
            );
          }
        }
      }
    }
  }

  const exercises: QuestExerciseItem[] = (exercisesRows ?? []).map((ex) => {
    const logs = Array.isArray(ex.exercise_logs) ? ex.exercise_logs : [];
    return {
      id: ex.id,
      order_index: ex.order_index,
      exercise_name: ex.exercise_name,
      metric_type: ex.metric_type as MetricType,
      target_sets: ex.target_sets,
      target_reps: ex.target_reps,
      target_intensity: ex.target_intensity,
      target_weight: ex.target_weight !== null ? Number(ex.target_weight) : null,
      coach_cue: ex.coach_cue,
      logs: logs
        .filter((l) => l.hunter_id === profile.id)
        .map((l) => ({
          set_number: l.set_number,
          actual_weight: Number(l.actual_weight),
          actual_reps: Number(l.actual_reps),
          actual_rir_rpe: l.actual_rir_rpe !== null ? Number(l.actual_rir_rpe) : null,
          e1rm: l.e1rm !== null ? Number(l.e1rm) : null,
          is_pr: l.is_pr,
        })),
      previousLogs: prevLogsByName.get(ex.exercise_name.toLowerCase()) ?? [],
    };
  });

  return (
    <div className="space-y-4">
      <Link
        href="/quests"
        className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-[var(--sys-text-muted)] hover:text-[var(--sys-accent)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Quay lại danh sách buổi tập
      </Link>

      <QuestLoggerClient
        workoutId={workout.id}
        workoutTitle={workout.title}
        weekNumber={weekMeta.week_number}
        phaseName={weekMeta.phase_name}
        isCompleted={workout.is_completed}
        exercises={exercises}
      />
    </div>
  );
}
