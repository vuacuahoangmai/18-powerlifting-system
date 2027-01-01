import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Camera,
  ClipboardCheck,
  Dumbbell,
  Flame,
  HeartPulse,
  Scale,
  ShieldCheck,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { requireAuthProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { fetchHunterOverview, formatClassLabel } from '@/lib/data/hunter-queries';
import { getLevelProgress } from '@/lib/engine/gamification-engine';
import { METRIC_TOOLTIPS, getSystemTerms } from '@/lib/copy/system-copy';
import {
  ClassBadge,
  HelpToggletip,
  PenaltyZoneBanner,
  RankBadge,
  SystemHeaderTag,
  SystemPanel,
} from '@/components/system-ui/SystemPrimitives';
import { DailyQuestChecklist, SystemQuestList } from '@/components/hunter/QuestChecklists';
import { StatusTrendChart } from '@/components/hunter/StatusCharts';
import { AvatarRpgStage } from '@/components/hunter/AvatarRpgStage';
import type { RankCode } from '@/lib/types/domain';

export default async function HunterOverviewPage() {
  const { profile } = await requireAuthProfile();
  const supabase = await createClient();
  const overview = await fetchHunterOverview(supabase, profile.id, profile);

  const rpgMode = Boolean(profile.rpg_mode);
  const terms = getSystemTerms(rpgMode);
  const progress = getLevelProgress(profile.current_xp);
  const fullName = profile.full_name || terms.memberNoun;

  const nextWorkout = overview.currentWorkouts.find((w) => !w.is_completed) ?? null;
  const currentWeekNum = overview.currentWeek?.week_number ?? 1;
  const isEvenWeek = currentWeekNum % 2 === 0;
  const latestVit = overview.latestCheckin?.overall_health_score ?? null;
  const bw = overview.currentBodyweightKg;
  const bwDelta = overview.bodyweightDeltaKg;

  const isFitness = profile.class_type === 'FITNESS';
  const isStrengthPower = profile.class_type === 'STRENGTH_POWER';

  const setPct = overview.weeklySetCompletion.pct;
  const setPctColor =
    setPct >= 85
      ? 'text-[var(--sys-green)]'
      : setPct < 70
        ? 'text-[var(--sys-amber)]'
        : 'text-[var(--sys-accent)]';

  return (
    <div className="space-y-5">
      {profile.is_in_penalty_zone && (
        <PenaltyZoneBanner reason={profile.penalty_reason} />
      )}

      {/* Identity & EXP Window */}
      <SystemPanel>
        <SystemHeaderTag
          label={terms.overviewHeading}
          rightText={
            overview.currentWeek
              ? `Tuần ${overview.currentWeek.week_number}/16 • ${overview.currentWeek.phase_name}`
              : 'Lộ trình 16 tuần'
          }
          helpText="Theo dõi tiến độ tuần, điểm kỷ luật, chuỗi ngày duy trì thói quen và cấp độ tích lũy trong lộ trình 16 tuần."
        />

        <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5">
            <RankBadge rank={(profile.current_rank as RankCode) || 'E'} rpgMode={rpgMode} />
            <div className="min-w-0 flex-1">
              <h1 className="truncate font-hud text-2xl font-extrabold text-[var(--sys-text-strong)] sm:text-3xl">
                {fullName}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <ClassBadge classType={profile.class_type} />
                {profile.active_title && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-[var(--sys-amber)]/45 bg-amber-500/10 px-2 py-0.5 font-hud text-xs font-bold text-[var(--sys-amber)]">
                    <Award className="h-3.5 w-3.5" aria-hidden="true" />
                    {rpgMode ? profile.active_title : `Danh hiệu: ${profile.active_title}`}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="sys-subcard rounded-xl p-3 lg:w-80">
            <div className="flex items-center justify-between text-xs">
              <span className="tabular-nums font-hud text-base font-extrabold text-[var(--sys-accent)]">
                Cấp {progress.level}
              </span>
              <span className="tabular-nums font-medium text-[var(--sys-text)]">
                {progress.xpIntoLevel} / {progress.xpRequiredForNext} EXP (Tổng: {profile.current_xp})
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[var(--sys-surface)]">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${progress.progressPct}%`,
                  background: 'linear-gradient(90deg, var(--sys-accent-2), var(--sys-accent))',
                }}
              />
            </div>
          </div>
        </div>
      </SystemPanel>

      {/* Avatar RPG Stage & Gold Shop */}
      <AvatarRpgStage
        hunterId={profile.id}
        initialGender={null}
        level={progress.level}
        totalXp={profile.current_xp}
        streakDays={profile.streak_days ?? 0}
        bodyweightKg={bw}
        heightCm={null}
        totalSbdKg={
          overview.bestE1rm.squat +
            overview.bestE1rm.bench +
            overview.bestE1rm.deadlift || null
        }
      />

      {/* Main Responsive Grid: Left Metrics + Telemetry, Right 3 Training/Habit Modules */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Column */}
        <div className="space-y-5 lg:col-span-7">
          {/* 4 General Stats Grid */}
          <div className="grid grid-cols-2 gap-3">
            {/* Ô 1: TĂNG TIẾN */}
            <SystemPanel className="p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-1">
                <span className="font-hud text-xs font-bold tracking-wide text-[var(--sys-text-muted)] sm:text-sm">
                  TĂNG TIẾN
                </span>
                <HelpToggletip
                  label="Tăng tiến tuần"
                  content="Đo mức tiến bộ thực tế từ tỷ lệ hoàn thành bài tập và mức tạ/khối lượng tuần này so với tuần trước. Tăng thêm 1 rep hoặc giữ tạ ổn định đều được ghi nhận."
                />
              </div>
              <p className="tabular-nums mt-1.5 font-hud text-3xl font-extrabold text-[var(--sys-accent)] sm:text-4xl">
                {overview.weeklyProgPct}%
              </p>
              <p className="mt-1 truncate text-xs text-[var(--sys-text-muted)]">
                {overview.weeklyProgDetail}
              </p>
            </SystemPanel>

            {/* Ô 2: KỶ LUẬT + CHUỖI NGÀY */}
            <SystemPanel className="p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-1">
                <span className="font-hud text-xs font-bold tracking-wide text-[var(--sys-text-muted)] sm:text-sm">
                  KỶ LUẬT &amp; CHUỖI
                </span>
                <HelpToggletip
                  label="Kỷ luật & Chuỗi ngày"
                  content="Kỷ luật (%) là hệ số nhân trực tiếp vào điểm EXP bạn nhận mỗi tuần. Chuỗi ngày tăng lên mỗi khi bạn tick đủ thói quen cơ bản trong ngày."
                />
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Flame className="h-6 w-6 shrink-0 text-[var(--sys-accent-2)]" aria-hidden="true" />
                  <span className="tabular-nums font-hud text-3xl font-extrabold text-[var(--sys-accent-2)] sm:text-4xl">
                    {overview.streakDays}
                  </span>
                  <span className="font-hud text-sm font-bold text-[var(--sys-text)]">ngày</span>
                </div>
                <span className="tabular-nums inline-flex items-center gap-1 rounded-md bg-emerald-500/12 px-2 py-0.5 font-hud text-sm font-bold text-[var(--sys-green)]">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {overview.disciplineRate}%
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--sys-text-muted)]">
                {overview.dailyGoalMetToday
                  ? `Hệ số EXP ${overview.disciplineRate}% • Đã giữ chuỗi hôm nay`
                  : `Hệ số EXP ${overview.disciplineRate}% • Hoàn thành mục tiêu ngày`}
              </p>
            </SystemPanel>

            {/* Ô 3: CÂN NẶNG (BW) */}
            <SystemPanel className="p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-1">
                <span className="font-hud text-xs font-bold tracking-wide text-[var(--sys-text-muted)] sm:text-sm">
                  CÂN NẶNG (BW)
                </span>
                <HelpToggletip
                  label={METRIC_TOOLTIPS.AVG_BW.label}
                  content={METRIC_TOOLTIPS.AVG_BW.content}
                />
              </div>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <Scale className="h-5 w-5 text-[var(--sys-accent)]" aria-hidden="true" />
                <p className="tabular-nums font-hud text-3xl font-extrabold text-[var(--sys-text-strong)] sm:text-4xl">
                  {bw !== null ? `${bw}` : '--'}
                </p>
                {bw !== null && (
                  <span className="font-hud text-sm font-bold text-[var(--sys-text-muted)]">kg</span>
                )}
              </div>
              <p className="tabular-nums mt-1 text-xs text-[var(--sys-text-muted)]">
                {bwDelta !== null
                  ? `${bwDelta > 0 ? `+${bwDelta}` : bwDelta} kg so với tuần trước`
                  : bw !== null
                    ? 'Mốc cân nặng khởi điểm'
                    : 'Cập nhật ở Check-in tuần'}
              </p>
            </SystemPanel>

            {/* Ô 4: XẾP HẠNG THÁNG */}
            <SystemPanel className="p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-1">
                <span className="font-hud text-xs font-bold tracking-wide text-[var(--sys-text-muted)] sm:text-sm">
                  {rpgMode ? 'RANK THÁNG' : 'XẾP HẠNG THÁNG'}
                </span>
                <HelpToggletip
                  label="Xếp hạng tháng"
                  content="Thứ hạng dựa trên tổng điểm EXP bạn tích lũy trong tháng này. Hệ thống tự động bắt đầu chu kỳ xếp hạng mới vào ngày 1 hàng tháng."
                />
              </div>
              <Link href="/leaderboard" className="mt-1.5 flex items-baseline gap-1.5 hover:opacity-90">
                <Trophy className="h-5 w-5 text-[var(--sys-amber)]" aria-hidden="true" />
                <p className="tabular-nums font-hud text-3xl font-extrabold text-[var(--sys-amber)] sm:text-4xl">
                  {overview.leaderboardPosition ? `#${overview.leaderboardPosition.rank}` : '--'}
                </p>
                {overview.leaderboardPosition && (
                  <span className="tabular-nums font-hud text-sm font-bold text-[var(--sys-text-muted)]">
                    /{overview.leaderboardPosition.total}
                  </span>
                )}
              </Link>
              <p className="tabular-nums mt-1 text-xs text-[var(--sys-text-muted)]">
                {overview.leaderboardPosition
                  ? `${overview.leaderboardPosition.monthXp.toLocaleString('vi-VN')} EXP • Reset đầu tháng`
                  : 'Reset đầu tháng (GMT+7)'}
              </p>
            </SystemPanel>
          </div>

          {/* VITALITY SCORE */}
          <SystemPanel>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <HeartPulse className="h-5 w-5 text-[var(--sys-green)]" aria-hidden="true" />
                <span className="font-hud text-base font-bold text-[var(--sys-text-strong)]">
                  Vitality Score (Sức khỏe tổng hợp)
                </span>
                <HelpToggletip
                  label={METRIC_TOOLTIPS.VITALITY.label}
                  content={METRIC_TOOLTIPS.VITALITY.content}
                />
              </div>

              <div className="flex items-baseline gap-1.5">
                <span
                  className={`tabular-nums font-hud text-3xl font-extrabold ${
                    latestVit === null
                      ? 'text-[var(--sys-text-muted)]'
                      : Number(latestVit) >= 75
                        ? 'text-[var(--sys-green)]'
                        : Number(latestVit) >= 55
                          ? 'text-[var(--sys-amber)]'
                          : 'text-[var(--sys-red)]'
                  }`}
                >
                  {latestVit !== null ? latestVit : '--'}
                </span>
                <span className="font-hud text-sm font-semibold text-[var(--sys-text-muted)]">
                  / 100
                </span>
              </div>
            </div>

            <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[var(--sys-surface-muted)]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${latestVit !== null ? Math.min(100, Number(latestVit)) : 0}%`,
                  backgroundColor:
                    latestVit === null
                      ? 'var(--sys-border)'
                      : Number(latestVit) >= 75
                        ? 'var(--sys-green)'
                        : Number(latestVit) >= 55
                          ? 'var(--sys-amber)'
                          : 'var(--sys-red)',
                }}
              />
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--sys-text-muted)]">
              <span>
                {overview.latestCheckin
                  ? `Cập nhật gần nhất: Tuần ${overview.latestCheckin.week_number}`
                  : 'Chưa có dữ liệu Check-in tuần'}
              </span>
              {overview.latestCheckin?.readiness_score && (
                <span className="tabular-nums font-semibold text-[var(--sys-accent)]">
                  Sẵn sàng tuần tới: {overview.latestCheckin.readiness_score}/10
                </span>
              )}
            </div>
          </SystemPanel>

          {/* 3 Track-Specific Stat-Cards */}
          <SystemPanel>
            <SystemHeaderTag
              label={`Chỉ số trọng tâm • ${formatClassLabel(profile.class_type)}`}
              helpText="3 chỉ số cốt lõi được tinh gọn riêng cho nhánh tập luyện của bạn, không cần thiết bị đo phức tạp."
            />

            {isFitness && (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sys-subcard rounded-xl p-3 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <p className="text-xs font-medium text-[var(--sys-text-muted)]">
                      Số đo vòng ({overview.focusMeasurementLabel})
                    </p>
                    <HelpToggletip
                      label={METRIC_TOOLTIPS.MEASUREMENT.label}
                      content={METRIC_TOOLTIPS.MEASUREMENT.content}
                    />
                  </div>
                  <p className="tabular-nums mt-1 font-hud text-2xl font-extrabold text-[var(--sys-accent)]">
                    {overview.focusMeasurementCm !== null
                      ? `${overview.focusMeasurementCm} cm`
                      : 'Chưa nhập'}
                  </p>
                </div>

                <div className="sys-subcard rounded-xl p-3 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <p className="text-xs font-medium text-[var(--sys-text-muted)]">
                      Cân nặng TB tuần
                    </p>
                    <HelpToggletip
                      label={METRIC_TOOLTIPS.AVG_BW.label}
                      content={METRIC_TOOLTIPS.AVG_BW.content}
                    />
                  </div>
                  <p className="tabular-nums mt-1 font-hud text-2xl font-extrabold text-[var(--sys-text-strong)]">
                    {bw !== null ? `${bw} kg` : 'Chưa nhập'}
                  </p>
                </div>

                <div className="sys-subcard rounded-xl p-3 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <p className="text-xs font-medium text-[var(--sys-text-muted)]">
                      % Hoàn thành set
                    </p>
                    <HelpToggletip
                      label={METRIC_TOOLTIPS.SET_COMPLETION.label}
                      content={METRIC_TOOLTIPS.SET_COMPLETION.content}
                    />
                  </div>
                  <p className={`tabular-nums mt-1 font-hud text-3xl font-extrabold ${setPctColor}`}>
                    {setPct}%
                  </p>
                  <p className="tabular-nums mt-0.5 text-xs text-[var(--sys-text-muted)]">
                    {overview.weeklySetCompletion.completedSets}/
                    {overview.weeklySetCompletion.targetSets} sets
                  </p>
                </div>
              </div>
            )}

            {isStrengthPower && (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sys-subcard rounded-xl p-3 text-center">
                  <p className="text-xs font-medium text-[var(--sys-text-muted)]">PRs (kg)</p>
                  <p className="tabular-nums mt-1 font-hud text-2xl font-extrabold text-[var(--sys-accent)]">
                    {overview.maxLiftPrKg > 0 ? `${overview.maxLiftPrKg} kg` : 'Chưa nhập'}
                  </p>
                  {(overview.bestE1rm.squat > 0 ||
                    overview.bestE1rm.bench > 0 ||
                    overview.bestE1rm.deadlift > 0) && (
                    <p className="tabular-nums mt-0.5 text-[11px] text-[var(--sys-text-muted)]">
                      S:{overview.bestE1rm.squat || '-'} / B:{overview.bestE1rm.bench || '-'} / D:
                      {overview.bestE1rm.deadlift || '-'}
                    </p>
                  )}
                </div>

                <div className="sys-subcard rounded-xl p-3 text-center">
                  <p className="text-xs font-medium text-[var(--sys-text-muted)]">
                    Bài test thể lực (Fitness Test)
                  </p>
                  <p className="tabular-nums mt-1 font-hud text-xl font-extrabold text-[var(--sys-accent-2)]">
                    {overview.fitnessTestPr || 'Chưa test'}
                  </p>
                </div>

                <div className="sys-subcard rounded-xl p-3 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <p className="text-xs font-medium text-[var(--sys-text-muted)]">
                      Tổng Volume tuần (kg)
                    </p>
                    <HelpToggletip
                      label={METRIC_TOOLTIPS.WEEKLY_VOLUME.label}
                      content={METRIC_TOOLTIPS.WEEKLY_VOLUME.content}
                    />
                  </div>
                  <p className="tabular-nums mt-1 font-hud text-2xl font-extrabold text-[var(--sys-green)]">
                    {overview.currentWeekVolumeKg.toLocaleString('vi-VN')} kg
                  </p>
                </div>
              </div>
            )}

            {!isFitness && !isStrengthPower && (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sys-subcard rounded-xl p-3 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <p className="text-xs font-medium text-[var(--sys-text-muted)]">
                      Số đo vòng ({overview.focusMeasurementLabel})
                    </p>
                    <HelpToggletip
                      label={METRIC_TOOLTIPS.MEASUREMENT.label}
                      content={METRIC_TOOLTIPS.MEASUREMENT.content}
                    />
                  </div>
                  <p className="tabular-nums mt-1 font-hud text-2xl font-extrabold text-[var(--sys-accent)]">
                    {overview.focusMeasurementCm !== null
                      ? `${overview.focusMeasurementCm} cm`
                      : 'Chưa nhập'}
                  </p>
                </div>

                <div className="sys-subcard rounded-xl p-3 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <p className="text-xs font-medium text-[var(--sys-text-muted)]">
                      Cân nặng TB tuần
                    </p>
                    <HelpToggletip
                      label={METRIC_TOOLTIPS.AVG_BW.label}
                      content={METRIC_TOOLTIPS.AVG_BW.content}
                    />
                  </div>
                  <p className="tabular-nums mt-1 font-hud text-2xl font-extrabold text-[var(--sys-text-strong)]">
                    {bw !== null ? `${bw} kg` : 'Chưa nhập'}
                  </p>
                </div>

                <div className="sys-subcard rounded-xl p-3 text-center">
                  <p className="text-xs font-medium text-[var(--sys-text-muted)]">
                    PRs bài chính (kg)
                  </p>
                  <p className="tabular-nums mt-1 font-hud text-2xl font-extrabold text-[var(--sys-green)]">
                    {overview.maxLiftPrKg > 0 ? `${overview.maxLiftPrKg} kg` : 'Chưa nhập'}
                  </p>
                  {(overview.bestE1rm.squat > 0 ||
                    overview.bestE1rm.bench > 0 ||
                    overview.bestE1rm.deadlift > 0) && (
                    <p className="tabular-nums mt-0.5 text-[11px] text-[var(--sys-text-muted)]">
                      S:{overview.bestE1rm.squat || '-'} / B:{overview.bestE1rm.bench || '-'} / D:
                      {overview.bestE1rm.deadlift || '-'}
                    </p>
                  )}
                </div>
              </div>
            )}
          </SystemPanel>

          {/* 16-Week Telemetry Chart */}
          <SystemPanel>
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[var(--sys-accent)]" aria-hidden="true" />
                <h2 className="font-hud text-base font-bold text-[var(--sys-text-strong)]">
                  Biểu đồ tiến độ 16 tuần
                </h2>
                <HelpToggletip
                  label="Biểu đồ tiến độ 16 tuần"
                  content="Hiển thị đường xu hướng Tăng tiến (%), Kỷ luật (%), Vitality Score (/100) và Cân nặng (kg). Bấm từng nhãn bên dưới để lọc riêng từng chỉ số."
                />
              </div>
            </div>
            <StatusTrendChart data={overview.telemetryPoints} />
          </SystemPanel>
        </div>

        {/* Right Column: Training + Daily Habit + Coach Challenges */}
        <div className="space-y-5 lg:col-span-5">
          <SystemPanel>
            <SystemHeaderTag
              label={terms.mainWorkoutHeading}
              rightText={
                overview.currentWeek ? `Tuần ${overview.currentWeek.week_number}` : undefined
              }
              helpText="Lịch tập tuần này được Coach gửi trực tiếp. Hoàn thành đủ set đóng góp tối đa 500 EXP gốc vào Quỹ tuần."
            />

            {nextWorkout && overview.currentWeek?.status === 'published' ? (
              <div className="mt-3">
                <p className="font-hud text-lg font-bold text-[var(--sys-text-strong)]">
                  {nextWorkout.title}
                </p>
                <p className="tabular-nums mt-1 text-xs text-[var(--sys-text-muted)]">
                  {nextWorkout.exercise_count} bài tập • {nextWorkout.completed_sets}/
                  {nextWorkout.total_target_sets} set đã log
                </p>
                <Link
                  href={`/quests/${nextWorkout.id}`}
                  className="sys-glow-btn mt-3.5 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg px-4 font-hud text-base font-bold"
                >
                  <Dumbbell className="h-4 w-4" aria-hidden="true" />
                  Bắt đầu buổi tập <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            ) : overview.currentWeek?.status === 'draft' ? (
              <div className="mt-3 text-sm text-[var(--sys-text)]">
                Tuần {overview.currentWeek.week_number} đang được Coach hoàn thiện &amp; ban hành. Vui lòng chờ thông báo.
              </div>
            ) : (
              <div className="mt-3 flex flex-col gap-2.5">
                <p className="text-sm font-medium text-[var(--sys-green)]">
                  {terms.questCompleteToast} Bạn đã hoàn thành toàn bộ buổi tập tuần này!
                </p>
                <Link
                  href="/quests"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[var(--sys-border)] bg-[var(--sys-surface-muted)] px-4 font-hud text-sm font-bold text-[var(--sys-text)] hover:border-[var(--sys-accent)]"
                >
                  Xem lịch tập cả tuần
                </Link>
              </div>
            )}

            <div className="mt-3.5 grid grid-cols-2 gap-2.5 border-t border-[var(--sys-border)] pt-3.5">
              <Link
                href="/checkin"
                className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-[var(--sys-border)] bg-[var(--sys-surface-muted)] px-3 text-xs font-semibold text-[var(--sys-text)] hover:border-[var(--sys-accent)]"
              >
                <ClipboardCheck className="h-4 w-4 text-[var(--sys-accent)]" aria-hidden="true" />
                Check-in tuần
              </Link>
              <Link
                href="/checkin#photos"
                className={`flex min-h-11 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold ${
                  isEvenWeek
                    ? 'border-[var(--sys-amber)]/60 bg-amber-500/10 text-[var(--sys-amber)]'
                    : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)] text-[var(--sys-text-muted)]'
                }`}
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                {isEvenWeek ? `Ảnh tiến độ T${currentWeekNum}` : 'Ảnh 2 tuần'}
              </Link>
            </div>
          </SystemPanel>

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
