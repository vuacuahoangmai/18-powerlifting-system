import type { RankCode } from '@/lib/types/domain';

export const RANK_META: Record<
  RankCode,
  { label: string; rpgLabel: string; color: string; glow: string; minLevel: number }
> = {
  E: {
    label: 'Cấp độ Kỷ luật E',
    rpgLabel: 'E-Rank Hunter',
    color: '#94A3B8',
    glow: 'rgba(148, 163, 184, 0.35)',
    minLevel: 1,
  },
  D: {
    label: 'Cấp độ Kỷ luật D',
    rpgLabel: 'D-Rank Hunter',
    color: '#22C55E',
    glow: 'rgba(34, 197, 94, 0.35)',
    minLevel: 5,
  },
  C: {
    label: 'Cấp độ Kỷ luật C',
    rpgLabel: 'C-Rank Hunter',
    color: '#3B82F6',
    glow: 'rgba(59, 130, 246, 0.45)',
    minLevel: 10,
  },
  B: {
    label: 'Cấp độ Kỷ luật B',
    rpgLabel: 'B-Rank Hunter',
    color: '#00F0FF',
    glow: 'rgba(0, 240, 255, 0.5)',
    minLevel: 16,
  },
  A: {
    label: 'Cấp độ Kỷ luật A',
    rpgLabel: 'A-Rank Hunter',
    color: '#F59E0B',
    glow: 'rgba(245, 158, 11, 0.5)',
    minLevel: 23,
  },
  S: {
    label: 'Cấp độ Kỷ luật S',
    rpgLabel: 'S-Rank Monarch',
    color: '#FF2A85',
    glow: 'rgba(255, 42, 133, 0.55)',
    minLevel: 31,
  },
};

/**
 * Quỹ EXP chuẩn hóa mỗi tuần = 1.000 EXP gốc cho mọi học viên
 * nhằm đảm bảo công bằng giữa lịch tập 3 buổi và 5–6 buổi/tuần.
 */
export const WEEKLY_EXP_POOL = {
  total: 1000,
  trainingMax: 500,
  trainingSetMax: 400,
  trainingWorkoutMax: 100,
  dailyQuestMax: 200,
  systemQuestMax: 150,
  systemQuestEach: 75,
  checkinOnTime: 150,
} as const;

export function applyDisciplineMultiplier(baseXp: number, disciplineRate: number): number {
  const safeBase = Math.max(0, Number(baseXp) || 0);
  const clampedRate = Math.max(0, Math.min(100, Number(disciplineRate) || 0));
  return Math.round(safeBase * (clampedRate / 100));
}

export function getVnDateIso(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function getVnMonthKey(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  return `${year}-${month}`;
}

export function getCheckinDeadlineVn(
  cycleStartDate: string,
  weekNumber: number,
  now: Date = new Date()
): {
  sundayDate: string;
  deadlineIso: string;
  deadlineLabel: string;
  isOverdue: boolean;
} {
  const cleanDate = cycleStartDate.slice(0, 10);
  const anchor = new Date(`${cleanDate}T00:00:00.000Z`);
  if (Number.isNaN(anchor.getTime())) {
    const today = getVnDateIso(now);
    const [y, m, d] = today.split('-');
    return {
      sundayDate: today,
      deadlineIso: `${today}T23:59:59+07:00`,
      deadlineLabel: `23:59 Chủ Nhật ${d}/${m}/${y} (GMT+7)`,
      isOverdue: false,
    };
  }

  anchor.setUTCDate(anchor.getUTCDate() + Math.max(0, weekNumber - 1) * 7);
  const utcDay = anchor.getUTCDay(); // 0 = Sun, 1..6 = Mon..Sat
  const isoDow = utcDay === 0 ? 7 : utcDay;
  const daysToSunday = (7 - isoDow) % 7;
  anchor.setUTCDate(anchor.getUTCDate() + daysToSunday);

  const sundayDate = anchor.toISOString().slice(0, 10);
  const [y, m, d] = sundayDate.split('-');
  const deadlineIso = `${sundayDate}T23:59:59+07:00`;
  const deadlineDate = new Date(deadlineIso);

  return {
    sundayDate,
    deadlineIso,
    deadlineLabel: `23:59 Chủ Nhật ${d}/${m}/${y} (GMT+7)`,
    isOverdue: now.getTime() > deadlineDate.getTime(),
  };
}

export function calculateWeeklyProgressionPct(input: {
  completedSetsThisWeek: number;
  targetSetsThisWeek: number;
  previousWeekAvgWeight?: number | null;
  currentWeekAvgWeight?: number | null;
  previousWeekVolume?: number;
  currentWeekVolume?: number;
  prCountThisWeek?: number;
}): { pct: number; detail: string } {
  const targetSets = Math.max(0, input.targetSetsThisWeek);
  const completedSets = Math.max(0, input.completedSetsThisWeek);

  if (targetSets === 0) {
    return { pct: 0, detail: 'Chưa có buổi tập tuần này' };
  }

  const completionRatio = Math.min(1, completedSets / targetSets);
  const prevWeight = input.previousWeekAvgWeight ?? null;
  const currWeight = input.currentWeekAvgWeight ?? null;
  const prevVol = input.previousWeekVolume ?? 0;
  const currVol = input.currentWeekVolume ?? 0;
  const prs = input.prCountThisWeek ?? 0;

  const hasBaselineHistory = (prevWeight !== null && prevWeight > 0) || prevVol > 0;

  if (!hasBaselineHistory || completedSets === 0) {
    const pct = Math.min(100, Math.round(completionRatio * 100));
    return {
      pct,
      detail: `${completedSets}/${targetSets} set hoàn thành tuần này`,
    };
  }

  let score = completionRatio * 70;
  const signals: string[] = [];

  if (currWeight !== null && prevWeight !== null && prevWeight > 0) {
    const diffPct = ((currWeight - prevWeight) / prevWeight) * 100;
    if (currWeight > prevWeight) {
      score += 15;
      signals.push(`tải TB +${Math.max(0.5, Math.round(diffPct * 10) / 10)}%`);
    } else if (diffPct >= -2) {
      score += 8;
      signals.push('giữ ổn định mức tạ');
    }
  } else {
    score += completionRatio * 15;
  }

  if (currVol > 0 && prevVol > 0) {
    if (currVol > prevVol) {
      score += 15;
      signals.push('khối lượng tuần tăng');
    } else if (currVol >= prevVol * 0.92) {
      score += 8;
    }
  } else {
    score += completionRatio * 15;
  }

  if (prs > 0) {
    score += Math.min(10, prs * 5);
    signals.push(`${prs} PR`);
  }

  const pct = Math.min(100, Math.max(0, Math.round(score)));
  const detail =
    signals.length > 0
      ? `${completedSets}/${targetSets} set • ${signals.join(', ')}`
      : `${completedSets}/${targetSets} set tuần này`;

  return { pct, detail };
}

export function calculateLevelFromXp(totalXp: number): number {
  const safeXp = Math.max(0, totalXp);
  return Math.max(1, Math.floor(Math.sqrt(safeXp / 45)) + 1);
}

export function getXpFloorForLevel(level: number): number {
  if (level <= 1) return 0;
  return (level - 1) * (level - 1) * 45;
}

export function getRankFromLevel(level: number): RankCode {
  if (level >= 31) return 'S';
  if (level >= 23) return 'A';
  if (level >= 16) return 'B';
  if (level >= 10) return 'C';
  if (level >= 5) return 'D';
  return 'E';
}

export function getLevelProgress(totalXp: number): {
  level: number;
  rank: RankCode;
  currentLevelFloorXp: number;
  nextLevelXp: number;
  xpIntoLevel: number;
  xpRequiredForNext: number;
  progressPct: number;
} {
  const safeXp = Math.max(0, totalXp);
  const level = calculateLevelFromXp(safeXp);
  const rank = getRankFromLevel(level);
  const currentLevelFloorXp = getXpFloorForLevel(level);
  const nextLevelXp = getXpFloorForLevel(level + 1);
  const xpIntoLevel = safeXp - currentLevelFloorXp;
  const xpRequiredForNext = Math.max(1, nextLevelXp - currentLevelFloorXp);
  const progressPct = Math.min(100, Math.max(0, Math.round((xpIntoLevel / xpRequiredForNext) * 100)));

  return {
    level,
    rank,
    currentLevelFloorXp,
    nextLevelXp,
    xpIntoLevel,
    xpRequiredForNext,
    progressPct,
  };
}

export function evaluatePenaltyRisk(params: {
  missedWorkoutsThisWeek: number;
  checkinOverdue: boolean;
}): { shouldTrigger: boolean; reason: string | null } {
  if (params.missedWorkoutsThisWeek >= 2 && params.checkinOverdue) {
    return {
      shouldTrigger: true,
      reason: 'Bỏ >= 2 buổi tập và quá hạn Check-in GMT+7.',
    };
  }
  if (params.missedWorkoutsThisWeek >= 2) {
    return {
      shouldTrigger: true,
      reason: `Bỏ ${params.missedWorkoutsThisWeek} buổi tập trong tuần chưa báo Coach.`,
    };
  }
  if (params.checkinOverdue) {
    return {
      shouldTrigger: true,
      reason: 'Quá hạn nộp Check-in Chủ Nhật (23:59 GMT+7).',
    };
  }
  return { shouldTrigger: false, reason: null };
}
