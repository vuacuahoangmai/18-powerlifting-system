import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMacroSkeleton } from '../macro-skeleton.ts';
import { calculateHealthScore, getVitStatus } from '../health-rubric.ts';
import {
  WEEKLY_EXP_POOL,
  applyDisciplineMultiplier,
  calculateLevelFromXp,
  calculateWeeklyProgressionPct,
  evaluatePenaltyRisk,
  getCheckinDeadlineVn,
  getLevelProgress,
  getRankFromLevel,
} from '../gamification-engine.ts';
import { calculateE1RM, generateNextWeekDraft } from '../progression-engine.ts';
import { buildGoalsNoteWithIntake, parseGoalsNoteAndIntake } from '../onboarding-intake.ts';
import { EXERCISE_CATALOG, findExerciseByName, getExercisesForClass } from '../exercise-catalog.ts';
import { getTrackDailyQuests } from '../daily-quests-catalog.ts';
import { calculateAvatarBodyTier, calculateGoldBalance } from '../avatar-engine.ts';

test('Macro skeleton matches 16-week phases for all 3 classes', () => {
  const fitness = buildMacroSkeleton('FITNESS');
  assert.equal(fitness.length, 16);
  assert.equal(fitness[0].phase_name, 'Hypertrophy');
  assert.equal(fitness[5].phase_name, 'Deload');
  assert.equal(fitness[6].phase_name, 'Higher Volume Hypertrophy');
  assert.equal(fitness[11].phase_name, 'Deload');
  assert.equal(fitness[15].phase_name, 'Super Pump');

  const sp = buildMacroSkeleton('STRENGTH_POWER');
  assert.equal(sp.length, 16);
  assert.equal(sp[5].phase_name, 'Deload');
  assert.equal(sp[6].phase_name, 'Strength');
  assert.equal(sp[10].phase_name, 'Deload');
  assert.equal(sp[11].phase_name, 'Power');
  assert.equal(sp[15].phase_name, 'Taper');

  const hybrid = buildMacroSkeleton('HYBRID');
  assert.equal(hybrid.length, 16);
  assert.equal(hybrid[0].phase_name, 'Base');
  assert.equal(hybrid[5].phase_name, 'Deload');
  assert.equal(hybrid[6].phase_name, 'Hybrid');
  assert.equal(hybrid[11].phase_name, 'Deload');
  assert.equal(hybrid[12].phase_name, 'Peak');
});

test('Overall Health rubric formula rounds to 1 decimal place', () => {
  assert.equal(calculateHealthScore({ sleep: 10, stress: 10, fatigue: 10, soreness: 10 }), 100);
  assert.equal(calculateHealthScore({ sleep: 8, stress: 7, fatigue: 8, soreness: 8 }), 77.5);
  assert.equal(calculateHealthScore({ sleep: 5, stress: 5, fatigue: 6, soreness: 6 }), 55);
  assert.equal(calculateHealthScore({ sleep: 2, stress: 2, fatigue: 0, soreness: 2 }), 15);
  assert.equal(getVitStatus(77.5).code, 'OPTIMAL');
  assert.equal(getVitStatus(60).code, 'STABLE');
  assert.equal(getVitStatus(48).code, 'FATIGUE_ALERT');
});

test('Gamification level, rank curve, penalty evaluation, and Weekly EXP pool', () => {
  assert.equal(calculateLevelFromXp(0), 1);
  assert.equal(getRankFromLevel(1), 'E');
  assert.equal(getRankFromLevel(5), 'D');
  assert.equal(getRankFromLevel(10), 'C');
  assert.equal(getRankFromLevel(16), 'B');
  assert.equal(getRankFromLevel(23), 'A');
  assert.equal(getRankFromLevel(31), 'S');

  assert.equal(
    WEEKLY_EXP_POOL.trainingMax +
      WEEKLY_EXP_POOL.dailyQuestMax +
      WEEKLY_EXP_POOL.systemQuestMax +
      WEEKLY_EXP_POOL.checkinOnTime,
    WEEKLY_EXP_POOL.total
  );
  assert.equal(applyDisciplineMultiplier(100, 85), 85);
  assert.equal(applyDisciplineMultiplier(150, 80), 120);

  const onTimeCheck = getCheckinDeadlineVn(
    '2026-12-28',
    1,
    new Date('2027-01-03T16:59:58Z') // 23:59:58 GMT+7 Sunday 2027-01-03
  );
  assert.equal(onTimeCheck.sundayDate, '2027-01-03');
  assert.equal(onTimeCheck.isOverdue, false);

  const lateCheck = getCheckinDeadlineVn(
    '2026-12-28',
    1,
    new Date('2027-01-03T17:00:05Z') // 00:00:05 GMT+7 Monday 2027-01-04
  );
  assert.equal(lateCheck.isOverdue, true);

  const wkProg = calculateWeeklyProgressionPct({
    completedSetsThisWeek: 16,
    targetSetsThisWeek: 16,
    previousWeekAvgWeight: 100,
    currentWeekAvgWeight: 102.5,
    previousWeekVolume: 5000,
    currentWeekVolume: 5200,
    prCountThisWeek: 0,
  });
  assert.equal(wkProg.pct, 100);

  const prog = getLevelProgress(200);
  assert.equal(prog.level >= 2, true);
  assert.equal(prog.progressPct >= 0 && prog.progressPct <= 100, true);

  assert.equal(evaluatePenaltyRisk({ missedWorkoutsThisWeek: 2, checkinOverdue: false }).shouldTrigger, true);
  assert.equal(evaluatePenaltyRisk({ missedWorkoutsThisWeek: 1, checkinOverdue: false }).shouldTrigger, false);
});

test('Progression engine handles overload, stabilize, and fatigue alert', () => {
  assert.equal(calculateE1RM(100, 5), 116.67);
  assert.equal(calculateE1RM(140, 1), 140);

  const baseDays = [
    {
      day_index: 1,
      title: 'Day 1: Squat',
      is_completed: true,
      exercises: [
        {
          workout_day_index: 1,
          workout_title: 'Day 1: Squat',
          order_index: 1,
          exercise_name: 'Competition Squat',
          is_main_quest: true,
          metric_type: 'RPE_PCT' as const,
          target_sets: 4,
          target_reps: '5',
          target_intensity: '75% 1RM / RPE 8',
          target_weight: 120,
          coach_cue: 'Depth check',
          logged_sets: 4,
          avg_logged_weight: 120,
          max_logged_weight: 120,
          avg_logged_reps: 5,
        },
      ],
    },
  ];

  // Optimal VIT >= 75 -> +2.5kg
  const overload = generateNextWeekDraft({
    classType: 'STRENGTH_POWER',
    targetWeekNumber: 2,
    previousPhaseName: 'Hypertrophy',
    targetPhaseName: 'Hypertrophy',
    previousDays: baseDays,
    latestHealthScore: 82.5,
  });
  assert.equal(overload.suggestion.status, 'PROGRESSIVE_OVERLOAD');
  assert.equal(overload.days[0].exercises[0].target_weight, 122.5);

  // Mid VIT 62 -> stabilize
  const stable = generateNextWeekDraft({
    classType: 'STRENGTH_POWER',
    targetWeekNumber: 2,
    previousPhaseName: 'Hypertrophy',
    targetPhaseName: 'Hypertrophy',
    previousDays: baseDays,
    latestHealthScore: 62,
  });
  assert.equal(stable.suggestion.status, 'STABILIZE');
  assert.equal(stable.days[0].exercises[0].target_weight, 120);

  // Low VIT < 55 -> Fatigue Alert & deloaded target weight
  const fatigue = generateNextWeekDraft({
    classType: 'STRENGTH_POWER',
    targetWeekNumber: 2,
    previousPhaseName: 'Hypertrophy',
    targetPhaseName: 'Hypertrophy',
    previousDays: baseDays,
    latestHealthScore: 48,
  });
  assert.equal(fatigue.suggestion.status, 'FATIGUE_ALERT');
  assert.equal(fatigue.suggestion.fatigue_alert, true);
  assert.equal((fatigue.days[0].exercises[0].target_weight ?? 0) < 120, true);

  // Low Readiness <= 4 triggers Fatigue Alert even when VIT is high
  const lowReadiness = generateNextWeekDraft({
    classType: 'STRENGTH_POWER',
    targetWeekNumber: 2,
    previousPhaseName: 'Hypertrophy',
    targetPhaseName: 'Hypertrophy',
    previousDays: baseDays,
    latestHealthScore: 82,
    latestReadinessScore: 4,
  });
  assert.equal(lowReadiness.suggestion.status, 'FATIGUE_ALERT');
  assert.equal(lowReadiness.suggestion.latest_readiness, 4);

  // FITNESS (RP MEV -> MAV -> MRV): adds +1 set when below ceiling, cuts 1 set on fatigue
  const fitnessDays = [
    {
      day_index: 1,
      title: 'Day 1: Upper Push',
      is_completed: true,
      exercises: [
        {
          workout_day_index: 1,
          workout_title: 'Day 1: Upper Push',
          order_index: 1,
          exercise_name: 'Incline Dumbbell Bench Press',
          is_main_quest: true,
          metric_type: 'RIR' as const,
          target_sets: 3,
          target_reps: '8-10',
          target_intensity: 'RIR 2',
          target_weight: 30,
          coach_cue: null,
          logged_sets: 3,
          avg_logged_weight: 30,
          max_logged_weight: 30,
          avg_logged_reps: 10,
        },
      ],
    },
  ];
  const rpProgress = generateNextWeekDraft({
    classType: 'FITNESS',
    targetWeekNumber: 2,
    previousPhaseName: 'Hypertrophy',
    targetPhaseName: 'Hypertrophy',
    previousDays: fitnessDays,
    latestHealthScore: 85,
    latestReadinessScore: 8,
  });
  assert.equal(rpProgress.suggestion.status, 'PROGRESSIVE_OVERLOAD');
  assert.equal(rpProgress.days[0].exercises[0].target_sets, 4);

  const rpFatigue = generateNextWeekDraft({
    classType: 'FITNESS',
    targetWeekNumber: 2,
    previousPhaseName: 'Hypertrophy',
    targetPhaseName: 'Hypertrophy',
    previousDays: fitnessDays,
    latestHealthScore: 50,
    latestReadinessScore: 4,
  });
  assert.equal(rpFatigue.suggestion.status, 'FATIGUE_ALERT');
  assert.equal(rpFatigue.days[0].exercises[0].target_sets, 2);

  // HYBRID (RTS Big 3 + RP Capped Hypertrophy): progresses Big 3 weight & adds +1 accessory set
  const hybridDays = [
    {
      day_index: 1,
      title: 'Day 1: Hybrid Squat',
      is_completed: true,
      exercises: [
        baseDays[0].exercises[0],
        {
          workout_day_index: 1,
          workout_title: 'Day 1: Hybrid Squat',
          order_index: 2,
          exercise_name: 'Leg Extension',
          is_main_quest: false,
          metric_type: 'RIR' as const,
          target_sets: 3,
          target_reps: '12-15',
          target_intensity: 'RIR 2',
          target_weight: 50,
          coach_cue: null,
          logged_sets: 3,
          avg_logged_weight: 50,
          max_logged_weight: 50,
          avg_logged_reps: 14,
        },
      ],
    },
  ];
  const hybridProgress = generateNextWeekDraft({
    classType: 'HYBRID',
    targetWeekNumber: 8,
    previousPhaseName: 'Hybrid',
    targetPhaseName: 'Hybrid',
    previousDays: hybridDays,
    latestHealthScore: 80,
    latestReadinessScore: 8,
  });
  assert.equal(hybridProgress.days[0].exercises[0].target_weight, 122.5);
  assert.equal(hybridProgress.days[0].exercises[1].target_sets, 4);

  const hybridFatigue = generateNextWeekDraft({
    classType: 'HYBRID',
    targetWeekNumber: 8,
    previousPhaseName: 'Hybrid',
    targetPhaseName: 'Hybrid',
    previousDays: hybridDays,
    latestHealthScore: 52,
    latestReadinessScore: 4,
  });
  assert.equal(hybridFatigue.days[0].exercises[0].target_weight, 120); // Protects Big 3 on mild fatigue
  assert.equal(hybridFatigue.days[0].exercises[1].target_sets, 2); // Cuts hypertrophy volume first
});

test('Onboarding intake formatter & parser preserves track-specific programming parameters', () => {
  const fitnessNote = buildGoalsNoteWithIntake('FITNESS', 'Giảm 4kg mỡ', {
    session_duration: '60m',
    gym_equipment: 'commercial_gym',
    recovery_baseline: 'moderate',
    fitness_goal: 'recomp',
    priority_muscles: ['Vai', 'Lưng xô', 'Mông'],
    current_volume_tier: 'low',
    familiar_with_rir: false,
  });
  const parsedFitness = parseGoalsNoteAndIntake(fitnessNote);
  assert.equal(parsedFitness.goalText, 'Giảm 4kg mỡ');
  assert.equal(parsedFitness.intakeLines.some((l) => l.includes('Vai, Lưng xô, Mông')), true);
  assert.equal(parsedFitness.intakeLines.some((l) => l.includes('MEV thấp')), true);

  const spNote = buildGoalsNoteWithIntake('STRENGTH_POWER', '', {
    session_duration: '75_90m',
    gym_equipment: 'strength_gym',
    recovery_baseline: 'high',
    squat_weakpoint: 'Yếu ở đáy (thoát hole)',
    bench_weakpoint: 'Yếu tay sau (lockout)',
    deadlift_weakpoint: 'Kẹt ngang gối',
    strength_gear: ['Đai lưng (Belt)', 'Box / Pin Rack / Safety Bar'],
  });
  const parsedSp = parseGoalsNoteAndIntake(spNote);
  assert.equal(parsedSp.goalText, null);
  assert.equal(parsedSp.intakeLines.some((l) => l.includes('Yếu ở đáy')), true);
});

test('Exercise catalog & track-specific daily quests cover all 3 training philosophies', () => {
  assert.equal(EXERCISE_CATALOG.length, 32);
  assert.equal(getExercisesForClass('FITNESS').length > 10, true);
  assert.equal(getExercisesForClass('STRENGTH_POWER').some((e) => e.effort_tier === 'DE'), true);
  assert.equal(getExercisesForClass('HYBRID').some((e) => e.is_big3), true);
  assert.equal(findExerciseByName('Competition Squat')?.effort_tier, 'ME');

  assert.equal(getTrackDailyQuests('FITNESS').length, 4);
  assert.equal(getTrackDailyQuests('STRENGTH_POWER').length, 4);
  assert.equal(getTrackDailyQuests('HYBRID').length, 4);

  assert.equal(calculateAvatarBodyTier({ level: 1, bodyweightKg: 70, totalSbdKg: 100 }), 1);
  assert.equal(calculateAvatarBodyTier({ level: 10, bodyweightKg: 75, totalSbdKg: 260 }), 3);
  assert.equal(calculateAvatarBodyTier({ level: 25, bodyweightKg: 80, totalSbdKg: 450 }), 5);
  assert.equal(calculateGoldBalance({ totalXp: 1000, streakDays: 5, spentGold: 250 }), 550);
});
