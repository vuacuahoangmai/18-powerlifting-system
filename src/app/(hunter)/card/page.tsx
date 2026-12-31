import React from 'react';
import { requireAuthProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { fetchHunterOverview, formatClassLabel } from '@/lib/data/hunter-queries';
import { getVnMonthKey } from '@/lib/engine/gamification-engine';
import {
  AchievementCardClient,
  type AchievementCardData,
} from '@/components/hunter/AchievementCardClient';
import { HelpToggletip } from '@/components/system-ui/SystemPrimitives';
import type { RankCode } from '@/lib/types/domain';

export default async function HunterCardPage() {
  const { profile } = await requireAuthProfile();
  const supabase = await createClient();
  const overview = await fetchHunterOverview(supabase, profile.id);

  const monthLabel = getVnMonthKey();

  let workoutsDone = 0;
  let workoutsTotal = 0;
  if (overview.activeCycle) {
    const accessibleIds = overview.weeks
      .filter((w) => w.status === 'published' || w.status === 'completed')
      .map((w) => w.id);
    if (accessibleIds.length > 0) {
      const { data: wks } = await supabase
        .from('workouts')
        .select('is_completed')
        .in('program_week_id', accessibleIds);
      workoutsTotal = wks?.length ?? 0;
      workoutsDone = (wks ?? []).filter((w) => w.is_completed).length;
    }
  }

  const checkinsAsc = overview.checkins.slice().reverse();
  const startBw = checkinsAsc[0]
    ? Number(checkinsAsc[0].bodyweight_kg)
    : profile.starting_bodyweight_kg !== null
      ? Number(profile.starting_bodyweight_kg)
      : null;
  const currentBw = overview.currentBodyweightKg;
  const avgVit =
    overview.checkins.length > 0
      ? Math.round(
          (overview.checkins.reduce(
            (sum, c) => sum + Number(c.overall_health_score),
            0
          ) /
            overview.checkins.length) *
            10
        ) / 10
      : null;

  const isFitness = profile.class_type === 'FITNESS';
  const isStrengthPower = profile.class_type === 'STRENGTH_POWER';

  const highlightText = isFitness
    ? `Hoàn thành ${overview.weeklySetCompletion.pct}% set tuần (${
        overview.weeklySetCompletion.completedSets
      }/${overview.weeklySetCompletion.targetSets}) • ${overview.focusMeasurementLabel}: ${
        overview.focusMeasurementCm ?? '--'
      }cm`
    : isStrengthPower
      ? `PRs: ${overview.maxLiftPrKg > 0 ? `${overview.maxLiftPrKg}kg` : '--'} • Tổng Volume tuần: ${overview.currentWeekVolumeKg.toLocaleString('vi-VN')}kg${
          overview.fitnessTestPr ? ` • Fitness Test: ${overview.fitnessTestPr}` : ''
        }`
      : `${overview.focusMeasurementLabel}: ${overview.focusMeasurementCm ?? '--'}cm • PRs bài chính: ${
          overview.maxLiftPrKg > 0 ? `${overview.maxLiftPrKg}kg` : '--'
        }`;

  const cardData: AchievementCardData = {
    monthLabel,
    fullName: profile.full_name || 'Thành viên',
    classLabel: formatClassLabel(profile.class_type),
    level: profile.current_level,
    rank: (profile.current_rank as RankCode) || 'E',
    activeTitle: profile.active_title,
    rankPosition: overview.leaderboardPosition?.rank ?? 1,
    totalHunters: overview.leaderboardPosition?.total ?? 1,
    workoutsDone,
    workoutsTotal,
    disciplineRate: overview.disciplineRate,
    startBw,
    currentBw,
    avgVit,
    prCount: overview.fitnessStats.prCount,
    streakDays: overview.streakDays,
    highlightText,
  };

  return (
    <div className="space-y-4">
      <header>
        <p className="font-hud text-xs font-bold tracking-wider text-[var(--sys-accent)]">
          TỔNG KẾT THÁNG
        </p>
        <div className="mt-0.5 flex items-center gap-2">
          <h1 className="font-hud text-2xl font-extrabold text-[var(--sys-text-strong)] sm:text-3xl">
            Xuất Card thành tích
          </h1>
          <HelpToggletip
            label="Xuất Card Thành Tích"
            content="Tải ảnh chuẩn Story (9:16) hoặc Feed (4:5) để chia sẻ kết quả tập luyện, hoặc copy tóm tắt gửi Coach trên Zalo."
          />
        </div>
      </header>
      <AchievementCardClient data={cardData} />
    </div>
  );
}
