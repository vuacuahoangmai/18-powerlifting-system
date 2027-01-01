import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { generateNextWeekDraft, type PreviousExerciseSummary } from '@/lib/engine/progression-engine';
import type { ClassType, MetricType, TemplateDayItem } from '@/lib/types/domain';
import type { Database } from '@/lib/types/supabase';

const BodySchema = z.object({
  cycleId: z.string().uuid(),
  targetWeekNumber: z.number().int().min(1).max(16),
});

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims?.sub;
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: coachProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .maybeSingle();

    if (coachProfile?.role !== 'head_coach') {
      return NextResponse.json({ error: 'Head Coach privilege required' }, { status: 403 });
    }

    const json = await req.json();
    const parsed = BodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    const { cycleId, targetWeekNumber } = parsed.data;

    const { data: cycle } = await supabase
      .from('program_cycles')
      .select('*')
      .eq('id', cycleId)
      .single();

    if (!cycle) {
      return NextResponse.json({ error: 'Cycle not found' }, { status: 404 });
    }

    const { data: weeks } = await supabase
      .from('program_weeks')
      .select('*')
      .eq('cycle_id', cycleId)
      .order('week_number', { ascending: true });

    const targetWeek = weeks?.find((w) => w.week_number === targetWeekNumber);
    if (!targetWeek) {
      return NextResponse.json({ error: 'Target week not found' }, { status: 404 });
    }

    const classType = cycle.class_type as ClassType;

    // Fetch matching phase template
    const { data: tplRows } = await supabase
      .from('program_templates')
      .select('*')
      .eq('class_type', classType)
      .eq('phase_name', targetWeek.phase_name)
      .order('created_at', { ascending: true })
      .limit(1);

    const templateDays = (tplRows?.[0]?.template_days_json ?? null) as TemplateDayItem[] | null;

    let draftDays: TemplateDayItem[] = [];
    let suggestionPayload: Record<string, unknown> | null = null;

    if (targetWeekNumber === 1) {
      draftDays = templateDays ?? [];
      suggestionPayload = {
        status: 'PHASE_TRANSITION',
        headline: `[HỆ THỐNG] Áp dụng Template Tuần 1 (${targetWeek.phase_name})`,
        summary: 'Khởi tạo cấu trúc giáo án Tuần 1 từ Template chuẩn của Class.',
        completion_rate: 100,
        latest_vit: null,
        fatigue_alert: false,
        items: [],
      };
    } else {
      const prevWeek = weeks?.find((w) => w.week_number === targetWeekNumber - 1);
      if (!prevWeek) {
        return NextResponse.json({ error: 'Previous week not found' }, { status: 404 });
      }

      const { data: prevWorkouts } = await supabase
        .from('workouts')
        .select('*, workout_exercises(*, exercise_logs(*))')
        .eq('program_week_id', prevWeek.id)
        .order('day_index', { ascending: true });

      const { data: checkins } = await supabase
        .from('weekly_checkins')
        .select('*')
        .eq('cycle_id', cycleId)
        .lte('week_number', prevWeek.week_number)
        .order('week_number', { ascending: false })
        .limit(1);

      const latestVit = checkins?.[0]?.overall_health_score
        ? Number(checkins[0].overall_health_score)
        : null;
      const latestReadiness =
        checkins?.[0]?.readiness_score !== null && checkins?.[0]?.readiness_score !== undefined
          ? Number(checkins[0].readiness_score)
          : null;

      const previousDays = (prevWorkouts ?? []).map((wk) => {
        const exercisesRaw = Array.isArray(wk.workout_exercises) ? wk.workout_exercises : [];
        const sortedEx = exercisesRaw
          .slice()
          .sort((a, b) => a.order_index - b.order_index);

        const exercises: PreviousExerciseSummary[] = sortedEx.map((ex) => {
          const logs = Array.isArray(ex.exercise_logs) ? ex.exercise_logs : [];
          const weights = logs.map((l) => Number(l.actual_weight)).filter((w) => w > 0);
          const reps = logs.map((l) => Number(l.actual_reps)).filter((r) => r > 0);
          const avgW =
            weights.length > 0
              ? Math.round((weights.reduce((a, b) => a + b, 0) / weights.length) * 10) / 10
              : null;
          const maxW = weights.length > 0 ? Math.max(...weights) : null;
          const avgR =
            reps.length > 0
              ? Math.round((reps.reduce((a, b) => a + b, 0) / reps.length) * 10) / 10
              : null;

          return {
            workout_day_index: wk.day_index,
            workout_title: wk.title,
            order_index: ex.order_index,
            exercise_name: ex.exercise_name,
            is_main_quest: ex.is_main_quest,
            metric_type: ex.metric_type as MetricType,
            target_sets: ex.target_sets,
            target_reps: ex.target_reps,
            target_intensity: ex.target_intensity,
            target_weight: ex.target_weight ? Number(ex.target_weight) : null,
            coach_cue: ex.coach_cue,
            logged_sets: logs.length,
            avg_logged_weight: avgW,
            max_logged_weight: maxW,
            avg_logged_reps: avgR,
          };
        });

        return {
          day_index: wk.day_index,
          title: wk.title,
          is_completed: wk.is_completed,
          exercises,
        };
      });

      if (previousDays.length === 0 && templateDays) {
        draftDays = templateDays;
      } else {
        const result = generateNextWeekDraft({
          classType,
          targetWeekNumber,
          previousPhaseName: prevWeek.phase_name,
          targetPhaseName: targetWeek.phase_name,
          previousDays,
          latestHealthScore: latestVit,
          latestReadinessScore: latestReadiness,
          phaseTemplateDays: templateDays,
        });
        draftDays = result.days;
        suggestionPayload = result.suggestion as unknown as Record<string, unknown>;
      }
    }

    // Replace existing workouts in targetWeek and move status from locked -> draft
    await supabase.from('workouts').delete().eq('program_week_id', targetWeek.id);

    const createdDays: Array<Record<string, unknown>> = [];

    for (const day of draftDays) {
      const { data: insertedWorkout, error: wkErr } = await supabase
        .from('workouts')
        .insert({
          program_week_id: targetWeek.id,
          day_index: day.day_index,
          title: day.title,
        })
        .select('id, day_index, title, is_completed')
        .single();

      if (wkErr || !insertedWorkout) continue;

      let insertedExercises: unknown[] = [];
      if (day.exercises.length > 0) {
        const { data: exRows } = await supabase
          .from('workout_exercises')
          .insert(
            day.exercises.map((ex, idx) => ({
              workout_id: insertedWorkout.id,
              order_index: ex.order_index || idx + 1,
              exercise_name: ex.exercise_name,
              is_main_quest: ex.is_main_quest,
              metric_type: ex.metric_type,
              target_sets: ex.target_sets,
              target_reps: ex.target_reps,
              target_intensity: ex.target_intensity ?? null,
              target_weight: ex.target_weight ?? null,
              coach_cue: ex.coach_cue ?? null,
            }))
          )
          .select('*');
        insertedExercises = exRows ?? [];
      }

      createdDays.push({
        id: insertedWorkout.id,
        day_index: insertedWorkout.day_index,
        title: insertedWorkout.title,
        is_completed: insertedWorkout.is_completed,
        exercises: insertedExercises,
      });
    }

    await supabase
      .from('program_weeks')
      .update({
        status: targetWeek.status === 'locked' ? 'draft' : targetWeek.status,
        system_suggestion_json: suggestionPayload as Database['public']['Tables']['program_weeks']['Update']['system_suggestion_json'],
      })
      .eq('id', targetWeek.id);

    return NextResponse.json({
      ok: true,
      weekId: targetWeek.id,
      suggestion: suggestionPayload,
      days: createdDays,
    });
  } catch (err) {
    console.error('generate-week error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
