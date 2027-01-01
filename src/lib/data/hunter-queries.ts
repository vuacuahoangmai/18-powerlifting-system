import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/types/supabase';
import type {
  ClassType,
  DailyQuestItem,
  LeaderboardRow,
  MacroWeek,
  SystemQuestItem,
  TelemetryPoint,
} from '@/lib/types/domain';
import {
  calculateWeeklyProgressionPct,
  getVnDateIso,
  getVnMonthKey,
} from '@/lib/engine/gamification-engine';
import { calculateE1RM } from '@/lib/engine/progression-engine';

export interface HunterOverviewData {
  activeCycle: Database['public']['Tables']['program_cycles']['Row'] | null;
  macroWeeks: MacroWeek[];
  weeks: Database['public']['Tables']['program_weeks']['Row'][];
  currentWeek: Database['public']['Tables']['program_weeks']['Row'] | null;
  currentWorkouts: Array<
    Database['public']['Tables']['workouts']['Row'] & {
      exercise_count: number;
      total_target_sets: number;
      completed_sets: number;
    }
  >;
  checkins: Database['public']['Tables']['weekly_checkins']['Row'][];
  latestCheckin: Database['public']['Tables']['weekly_checkins']['Row'] | null;
  previousCheckin: Database['public']['Tables']['weekly_checkins']['Row'] | null;
  disciplineRate: number;
  streakDays: number;
  weeklyProgPct: number;
  weeklyProgDetail: string;
  currentBodyweightKg: number | null;
  bodyweightDeltaKg: number | null;
  focusMeasurementCm: number | null;
  focusMeasurementLabel: string;
  fitnessTestPr: string | null;
  weeklySetCompletion: {
    completedSets: number;
    targetSets: number;
    pct: number;
  };
  currentWeekVolumeKg: number;
  maxLiftPrKg: number;
  bestE1rm: {
    squat: number;
    bench: number;
    deadlift: number;
  };
  fitnessStats: {
    totalSetsLogged: number;
    totalVolumeKg: number;
    prCount: number;
  };
  dailyQuests: DailyQuestItem[];
  dailyGoalMetToday: boolean;
  dailyMinRequired: number;
  systemQuests: SystemQuestItem[];
  telemetryPoints: TelemetryPoint[];
  unlockedTitles: Array<{
    code: string;
    name: string;
    description: string;
    badge_color: string;
    unlocked_at: string;
  }>;
  recentXp: Database['public']['Tables']['xp_ledger']['Row'][];
  accessibleWorkoutsSummary: {
    done: number;
    total: number;
  };
  leaderboardPosition: {
    rank: number;
    total: number;
    monthXp: number;
    monthKey: string;
  } | null;
}

type ProfileSummaryInput = Pick<
  Database['public']['Tables']['profiles']['Row'],
  | 'id'
  | 'class_type'
  | 'discipline_rate'
  | 'streak_days'
  | 'starting_bodyweight_kg'
  | 'focus_measurement_cm'
  | 'focus_measurement_label'
  | 'fitness_test_pr'
>;

export async function fetchHunterOverview(
  supabase: SupabaseClient<Database>,
  hunterId: string,
  existingProfile?: ProfileSummaryInput
): Promise<HunterOverviewData> {
  const vnToday = getVnDateIso();
  const vnMonthKey = getVnMonthKey();

  // Wave 1: Fire all hunter-scoped queries in parallel (zero waterfall)
  const [
    profileRes,
    onboardingRes,
    cyclesRes,
    logsRes,
    titlesRes,
    xpRes,
    lbRes,
    dailyQuestsRes,
    dailyLogsRes,
    systemCompletionsRes,
  ] = await Promise.all([
    existingProfile
      ? Promise.resolve({ data: existingProfile })
      : supabase
          .from('profiles')
          .select(
            'id, class_type, discipline_rate, streak_days, starting_bodyweight_kg, focus_measurement_cm, focus_measurement_label, fitness_test_pr'
          )
          .eq('id', hunterId)
          .maybeSingle(),
    supabase
      .from('onboarding_submissions')
      .select(
        'desired_class, bodyweight_kg, focus_measurement_cm, focus_measurement_label, fitness_test_pr, squat_1rm_kg, bench_1rm_kg, deadlift_1rm_kg'
      )
      .eq('hunter_id', hunterId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('program_cycles')
      .select('*')
      .eq('hunter_id', hunterId)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1),
    supabase
      .from('exercise_logs')
      .select(
        'workout_exercise_id, actual_weight, actual_reps, e1rm, is_pr, created_at, workout_exercises(exercise_name, workout_id)'
      )
      .eq('hunter_id', hunterId)
      .order('created_at', { ascending: false })
      .limit(600),
    supabase
      .from('hunter_titles')
      .select('unlocked_at, titles(code, name, description, badge_color)')
      .eq('hunter_id', hunterId)
      .order('unlocked_at', { ascending: false }),
    supabase
      .from('xp_ledger')
      .select('*')
      .eq('hunter_id', hunterId)
      .order('created_at', { ascending: false })
      .limit(30),
    supabase.rpc('get_leaderboard', { p_month: vnMonthKey }),
    supabase
      .from('daily_quests')
      .select('*')
      .eq('is_active', true)
      .or(`hunter_id.is.null,hunter_id.eq.${hunterId}`)
      .order('sort_order', { ascending: true }),
    supabase
      .from('daily_quest_logs')
      .select('daily_quest_id, is_completed')
      .eq('hunter_id', hunterId)
      .eq('quest_date', vnToday)
      .eq('is_completed', true),
    supabase
      .from('system_quest_completions')
      .select('system_quest_id, note')
      .eq('hunter_id', hunterId),
  ]);

  const profileRow = profileRes.data;
  const onboarding = onboardingRes.data;
  const activeCycle = cyclesRes.data?.[0] ?? null;
  const effectiveClass = (activeCycle?.class_type ??
    profileRow?.class_type ??
    onboarding?.desired_class ??
    'HYBRID') as ClassType;

  const macroWeeks = Array.isArray(activeCycle?.macro_structure_json)
    ? (activeCycle.macro_structure_json as unknown as MacroWeek[])
    : [];

  // Wave 2: Fire cycle- & class-dependent queries in parallel (nested weeks+workouts in 1 query)
  const [weeksWithWorkoutsRes, checkinsRes, systemQuestsRes] = await Promise.all([
    activeCycle
      ? supabase
          .from('program_weeks')
          .select(
            '*, workouts(id, program_week_id, day_index, title, is_completed, completed_at, created_at, workout_exercises(id, target_sets))'
          )
          .eq('cycle_id', activeCycle.id)
          .order('week_number', { ascending: true })
      : Promise.resolve({ data: [] as Array<Record<string, unknown>> }),
    activeCycle
      ? supabase
          .from('weekly_checkins')
          .select('*')
          .eq('cycle_id', activeCycle.id)
          .order('week_number', { ascending: false })
      : Promise.resolve({
          data: [] as Database['public']['Tables']['weekly_checkins']['Row'][],
        }),
    supabase
      .from('system_quests')
      .select('*')
      .eq('class_type', effectiveClass)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(10),
  ]);

  type RawWeekWithWorkouts = Database['public']['Tables']['program_weeks']['Row'] & {
    workouts?: Array<{
      id: string;
      program_week_id: string;
      day_index: number;
      title: string;
      is_completed: boolean;
      completed_at: string | null;
      created_at: string;
      workout_exercises?: Array<{ id: string; target_sets: number }>;
    }>;
  };

  const rawWeeks = (weeksWithWorkoutsRes.data ?? []) as RawWeekWithWorkouts[];
  const weeks: Database['public']['Tables']['program_weeks']['Row'][] = rawWeeks.map(
    (wk) => {
      const { workouts: _ignore, ...weekOnly } = wk;
      void _ignore;
      return weekOnly;
    }
  );

  const currentWeek: Database['public']['Tables']['program_weeks']['Row'] | null =
    weeks.find((w) => w.status === 'published') ??
    weeks.slice().reverse().find((w) => w.status === 'completed') ??
    weeks.find((w) => w.status === 'draft') ??
    weeks[0] ??
    null;

  const allAccessibleWorkouts: Array<{
    id: string;
    program_week_id: string;
    day_index: number;
    title: string;
    is_completed: boolean;
    completed_at: string | null;
    created_at: string;
    exercises: Array<{ id: string; target_sets: number }>;
  }> = [];

  for (const wk of rawWeeks) {
    if (wk.status !== 'published' && wk.status !== 'completed') continue;
    const wkWorkouts = Array.isArray(wk.workouts)
      ? wk.workouts.slice().sort((a, b) => a.day_index - b.day_index)
      : [];
    for (const w of wkWorkouts) {
      allAccessibleWorkouts.push({
        id: w.id,
        program_week_id: w.program_week_id,
        day_index: w.day_index,
        title: w.title,
        is_completed: w.is_completed,
        completed_at: w.completed_at,
        created_at: w.created_at,
        exercises: Array.isArray(w.workout_exercises)
          ? w.workout_exercises.map((e) => ({
              id: e.id,
              target_sets: Number(e.target_sets) || 0,
            }))
          : [],
      });
    }
  }

  const checkins = checkinsRes.data ?? [];
  const latestCheckin = checkins[0] ?? null;
  const previousCheckin = checkins[1] ?? null;

  const workoutToWeekMap = new Map<string, string>();
  for (const w of allAccessibleWorkouts) {
    workoutToWeekMap.set(w.id, w.program_week_id);
  }

  const logs = logsRes.data ?? [];
  let bestSquat = Number(onboarding?.squat_1rm_kg ?? 0);
  let bestBench = Number(onboarding?.bench_1rm_kg ?? 0);
  let bestDeadlift = Number(onboarding?.deadlift_1rm_kg ?? 0);
  let maxSingleWeightLogged = 0;
  let totalVolumeKg = 0;
  let prCount = 0;

  const logsCountByWorkout = new Map<string, number>();
  const logsCountByEx = new Map<string, number>();
  const logsByWeekId = new Map<
    string,
    Array<{ weight: number; reps: number; isPr: boolean }>
  >();

  for (const row of logs) {
    const w = Number(row.actual_weight) || 0;
    const r = Number(row.actual_reps) || 0;
    totalVolumeKg += w * r;
    if (w > maxSingleWeightLogged) maxSingleWeightLogged = w;
    if (row.is_pr) prCount += 1;

    logsCountByEx.set(
      row.workout_exercise_id,
      (logsCountByEx.get(row.workout_exercise_id) ?? 0) + 1
    );

    const rel = row.workout_exercises as {
      exercise_name?: string;
      workout_id?: string;
    } | null;

    if (rel?.workout_id) {
      logsCountByWorkout.set(
        rel.workout_id,
        (logsCountByWorkout.get(rel.workout_id) ?? 0) + 1
      );
      const weekId = workoutToWeekMap.get(rel.workout_id);
      if (weekId) {
        const list = logsByWeekId.get(weekId) ?? [];
        list.push({ weight: w, reps: r, isPr: row.is_pr });
        logsByWeekId.set(weekId, list);
      }
    }

    const name = (rel?.exercise_name ?? '').toLowerCase();
    const est = Number(row.e1rm) || calculateE1RM(w, r);

    if (name.includes('squat') && !name.includes('split')) {
      bestSquat = Math.max(bestSquat, est);
    } else if (name.includes('bench')) {
      bestBench = Math.max(bestBench, est);
    } else if (name.includes('deadlift') && !name.includes('romanian')) {
      bestDeadlift = Math.max(bestDeadlift, est);
    }
  }

  const currentWorkouts = currentWeek
    ? allAccessibleWorkouts
        .filter((w) => w.program_week_id === currentWeek!.id)
        .map((w) => {
          const totalTargetSets = w.exercises.reduce((acc, ex) => acc + ex.target_sets, 0);
          const completedSets = w.exercises.reduce(
            (acc, ex) => acc + Math.min(ex.target_sets, logsCountByEx.get(ex.id) ?? 0),
            0
          );
          return {
            id: w.id,
            program_week_id: w.program_week_id,
            day_index: w.day_index,
            title: w.title,
            is_completed: w.is_completed,
            completed_at: w.completed_at,
            created_at: w.created_at,
            exercise_count: w.exercises.length,
            total_target_sets: totalTargetSets,
            completed_sets: completedSets,
          };
        })
    : [];

  const targetSetsThisWeek = currentWorkouts.reduce((acc, w) => acc + w.total_target_sets, 0);
  const completedSetsThisWeek = currentWorkouts.reduce((acc, w) => acc + w.completed_sets, 0);
  const weeklySetPct =
    targetSetsThisWeek > 0
      ? Math.min(100, Math.round((completedSetsThisWeek / targetSetsThisWeek) * 100))
      : 0;

  const currentWeekLogs = currentWeek ? logsByWeekId.get(currentWeek.id) ?? [] : [];
  const currentWeekVolumeKg = Math.round(
    currentWeekLogs.reduce((acc, l) => acc + l.weight * l.reps, 0)
  );
  const currentWeekAvgWeight =
    currentWeekLogs.length > 0
      ? currentWeekLogs.reduce((acc, l) => acc + l.weight, 0) / currentWeekLogs.length
      : null;

  const prevWeek =
    currentWeek && currentWeek.week_number > 1
      ? weeks.find((w) => w.week_number === currentWeek!.week_number - 1)
      : null;
  const prevWeekLogs = prevWeek ? logsByWeekId.get(prevWeek.id) ?? [] : [];
  const prevWeekVolumeKg = prevWeekLogs.reduce((acc, l) => acc + l.weight * l.reps, 0);
  const prevWeekAvgWeight =
    prevWeekLogs.length > 0
      ? prevWeekLogs.reduce((acc, l) => acc + l.weight, 0) / prevWeekLogs.length
      : null;

  const { pct: weeklyProgPct, detail: weeklyProgDetail } = calculateWeeklyProgressionPct({
    completedSetsThisWeek,
    targetSetsThisWeek,
    previousWeekAvgWeight: prevWeekAvgWeight,
    currentWeekAvgWeight,
    previousWeekVolume: prevWeekVolumeKg,
    currentWeekVolume: currentWeekVolumeKg,
    prCountThisWeek: currentWeekLogs.filter((l) => l.isPr).length,
  });

  const startingBodyweightKg =
    profileRow?.starting_bodyweight_kg ?? onboarding?.bodyweight_kg ?? null;
  const currentBodyweightKg = latestCheckin?.bodyweight_kg ?? startingBodyweightKg;
  const bodyweightDeltaKg =
    latestCheckin && previousCheckin
      ? Math.round((latestCheckin.bodyweight_kg - previousCheckin.bodyweight_kg) * 10) / 10
      : latestCheckin && startingBodyweightKg !== null
        ? Math.round((latestCheckin.bodyweight_kg - startingBodyweightKg) * 10) / 10
        : null;

  const focusMeasurementCm =
    latestCheckin?.focus_measurement_cm ??
    profileRow?.focus_measurement_cm ??
    onboarding?.focus_measurement_cm ??
    null;
  const focusMeasurementLabel =
    profileRow?.focus_measurement_label ||
    onboarding?.focus_measurement_label ||
    'Vòng eo';
  const fitnessTestPr =
    latestCheckin?.fitness_test_pr ??
    profileRow?.fitness_test_pr ??
    onboarding?.fitness_test_pr ??
    null;

  const disciplineRate = Math.round(Number(profileRow?.discipline_rate ?? 100));
  const streakDays = Number(profileRow?.streak_days ?? 0);

  const dailyDoneSet = new Set((dailyLogsRes.data ?? []).map((d) => d.daily_quest_id));
  const dailyQuests: DailyQuestItem[] = (dailyQuestsRes.data ?? []).map((q) => ({
    id: q.id,
    title: q.title,
    description: q.description,
    target_label: q.target_label,
    sort_order: q.sort_order,
    is_completed: dailyDoneSet.has(q.id),
  }));
  const dailyMinRequired = Math.max(1, Math.min(3, dailyQuests.length));
  const dailyDoneCount = dailyQuests.filter((q) => q.is_completed).length;
  const dailyGoalMetToday = dailyQuests.length > 0 && dailyDoneCount >= dailyMinRequired;

  const completionMap = new Map<string, string | null>();
  for (const c of systemCompletionsRes.data ?? []) {
    completionMap.set(c.system_quest_id, c.note);
  }
  const systemQuests: SystemQuestItem[] = (systemQuestsRes.data ?? []).map((sq) => ({
    id: sq.id,
    class_type: sq.class_type as ClassType,
    title: sq.title,
    description: sq.description,
    xp_base: sq.xp_base,
    week_number: sq.week_number,
    due_date: sq.due_date,
    is_completed: completionMap.has(sq.id),
    completed_note: completionMap.get(sq.id) ?? null,
  }));

  const checkinByWeek = new Map(checkins.map((c) => [c.week_number, c]));
  const telemetryPoints: TelemetryPoint[] = weeks
    .filter(
      (w) =>
        w.status === 'published' ||
        w.status === 'completed' ||
        checkinByWeek.has(w.week_number)
    )
    .map((w) => {
      const ck = checkinByWeek.get(w.week_number);
      const wks = allAccessibleWorkouts.filter((wo) => wo.program_week_id === w.id);
      const targetS = wks.reduce(
        (acc, wo) => acc + wo.exercises.reduce((a, e) => a + e.target_sets, 0),
        0
      );
      const doneS = wks.reduce(
        (acc, wo) =>
          acc +
          wo.exercises.reduce(
            (a, e) => a + Math.min(e.target_sets, logsCountByEx.get(e.id) ?? 0),
            0
          ),
        0
      );
      const progVal =
        targetS > 0 ? Math.min(100, Math.round((doneS / targetS) * 100)) : null;

      const discVal =
        w.week_number === currentWeek?.week_number
          ? disciplineRate
          : wks.length > 0
            ? Math.round((wks.filter((wo) => wo.is_completed).length / wks.length) * 100)
            : ck
              ? ck.is_late
                ? 80
                : 100
              : null;

      const bwVal =
        ck?.bodyweight_kg ??
        (w.week_number === 1 && startingBodyweightKg !== null
          ? startingBodyweightKg
          : null);

      return {
        week: `T${w.week_number}`,
        weekNumber: w.week_number,
        progression: progVal,
        discipline: discVal,
        bodyweight: bwVal !== null ? Number(bwVal) : null,
        vit: ck ? Number(ck.overall_health_score) : null,
      };
    });

  const unlockedTitles = (titlesRes.data ?? [])
    .map((item) => {
      const t = item.titles as {
        code: string;
        name: string;
        description: string;
        badge_color: string;
      } | null;
      if (!t) return null;
      return {
        ...t,
        unlocked_at: item.unlocked_at,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const lbRows = (lbRes.data ?? []) as unknown as LeaderboardRow[];
  const selfLb = lbRows.find((r) => r.is_self);

  const maxLiftPrKg =
    Math.round(
      Math.max(bestSquat, bestBench, bestDeadlift, maxSingleWeightLogged) * 10
    ) / 10;

  return {
    activeCycle,
    macroWeeks,
    weeks,
    currentWeek,
    currentWorkouts,
    checkins,
    latestCheckin,
    previousCheckin,
    disciplineRate,
    streakDays,
    weeklyProgPct,
    weeklyProgDetail,
    currentBodyweightKg:
      currentBodyweightKg !== null ? Number(currentBodyweightKg) : null,
    bodyweightDeltaKg,
    focusMeasurementCm:
      focusMeasurementCm !== null ? Number(focusMeasurementCm) : null,
    focusMeasurementLabel,
    fitnessTestPr,
    weeklySetCompletion: {
      completedSets: completedSetsThisWeek,
      targetSets: targetSetsThisWeek,
      pct: weeklySetPct,
    },
    currentWeekVolumeKg,
    maxLiftPrKg,
    bestE1rm: {
      squat: Math.round(bestSquat * 10) / 10,
      bench: Math.round(bestBench * 10) / 10,
      deadlift: Math.round(bestDeadlift * 10) / 10,
    },
    fitnessStats: {
      totalSetsLogged: logs.length,
      totalVolumeKg: Math.round(totalVolumeKg),
      prCount,
    },
    dailyQuests,
    dailyGoalMetToday,
    dailyMinRequired,
    systemQuests,
    telemetryPoints,
    unlockedTitles,
    recentXp: xpRes.data ?? [],
    accessibleWorkoutsSummary: {
      done: allAccessibleWorkouts.filter((w) => w.is_completed).length,
      total: allAccessibleWorkouts.length,
    },
    leaderboardPosition: selfLb
      ? {
          rank: Number(selfLb.rank_position),
          total: Number(selfLb.total_hunters),
          monthXp: Number(selfLb.month_xp),
          monthKey: vnMonthKey,
        }
      : null,
  };
}

export async function fetchHunterQuestsPageData(
  supabase: SupabaseClient<Database>,
  profile: Pick<
    Database['public']['Tables']['profiles']['Row'],
    'id' | 'class_type' | 'streak_days'
  >
) {
  const vnToday = getVnDateIso();
  const effectiveClass = (profile.class_type || 'HYBRID') as ClassType;

  const [cycleRes, dailyQuestsRes, dailyLogsRes, systemQuestsRes, systemCompletionsRes] =
    await Promise.all([
      supabase
        .from('program_cycles')
        .select('id, class_type')
        .eq('hunter_id', profile.id)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('daily_quests')
        .select('*')
        .eq('is_active', true)
        .or(`hunter_id.is.null,hunter_id.eq.${profile.id}`)
        .order('sort_order', { ascending: true }),
      supabase
        .from('daily_quest_logs')
        .select('daily_quest_id, is_completed')
        .eq('hunter_id', profile.id)
        .eq('quest_date', vnToday)
        .eq('is_completed', true),
      supabase
        .from('system_quests')
        .select('*')
        .eq('class_type', effectiveClass)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(10),
      supabase
        .from('system_quest_completions')
        .select('system_quest_id, note')
        .eq('hunter_id', profile.id),
    ]);

  const cycle = cycleRes.data;
  const weeksRes = cycle
    ? await supabase
        .from('program_weeks')
        .select('*, workouts(*, workout_exercises(id))')
        .eq('cycle_id', cycle.id)
        .in('status', ['published', 'completed'])
        .order('week_number', { ascending: false })
    : { data: [] };

  const dailyDoneSet = new Set((dailyLogsRes.data ?? []).map((d) => d.daily_quest_id));
  const dailyQuests: DailyQuestItem[] = (dailyQuestsRes.data ?? []).map((q) => ({
    id: q.id,
    title: q.title,
    description: q.description,
    target_label: q.target_label,
    sort_order: q.sort_order,
    is_completed: dailyDoneSet.has(q.id),
  }));
  const dailyMinRequired = Math.max(1, Math.min(3, dailyQuests.length));

  const completionMap = new Map<string, string | null>();
  for (const c of systemCompletionsRes.data ?? []) {
    completionMap.set(c.system_quest_id, c.note);
  }
  const systemQuests: SystemQuestItem[] = (systemQuestsRes.data ?? []).map((sq) => ({
    id: sq.id,
    class_type: sq.class_type as ClassType,
    title: sq.title,
    description: sq.description,
    xp_base: sq.xp_base,
    week_number: sq.week_number,
    due_date: sq.due_date,
    is_completed: completionMap.has(sq.id),
    completed_note: completionMap.get(sq.id) ?? null,
  }));

  return {
    visibleWeeks: weeksRes.data ?? [],
    dailyQuests,
    dailyMinRequired,
    streakDays: Number(profile.streak_days ?? 0),
    systemQuests,
  };
}

export function formatClassLabel(classType: ClassType | string | null): string {
  if (classType === 'STRENGTH_POWER') return 'STRENGTH & POWER';
  if (classType === 'HYBRID') return 'HYBRID';
  if (classType === 'FITNESS') return 'FITNESS';
  return 'Chưa phân hệ';
}
