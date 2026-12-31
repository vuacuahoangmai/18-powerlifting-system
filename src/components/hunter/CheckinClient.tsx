'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  HeartPulse,
  Ruler,
  Scale,
  Upload,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useSystemToast } from '@/components/system-ui/SystemToastProvider';
import {
  HEALTH_RUBRIC,
  type HealthMetricKey,
} from '@/lib/engine/health-rubric';
import { getCheckinDeadlineVn } from '@/lib/engine/gamification-engine';
import { METRIC_TOOLTIPS } from '@/lib/copy/system-copy';
import {
  HelpToggletip,
  SystemHeaderTag,
  SystemPanel,
} from '@/components/system-ui/SystemPrimitives';
import type { ClassType } from '@/lib/types/domain';
import type { Database } from '@/lib/types/supabase';

type CheckinRow = Database['public']['Tables']['weekly_checkins']['Row'];
type PhotoRow = Database['public']['Tables']['progress_photos']['Row'];

export function CheckinClient({
  hunterId,
  cycleId,
  cycleStartDate,
  classType,
  lockedWeekNumber,
  phaseName,
  defaultFocusLabel,
  defaultFocusCm,
  defaultFitnessTestPr,
  startingBodyweightKg,
  existingCheckins,
  existingPhotos,
}: {
  hunterId: string;
  cycleId: string;
  cycleStartDate: string;
  classType: ClassType;
  lockedWeekNumber: number;
  phaseName: string;
  defaultFocusLabel: string;
  defaultFocusCm: number | null;
  defaultFitnessTestPr: string | null;
  startingBodyweightKg: number | null;
  existingCheckins: CheckinRow[];
  existingPhotos: PhotoRow[];
}) {
  const router = useRouter();
  const { pushToast } = useSystemToast();

  const weekNumber = lockedWeekNumber;
  const currentCheckin = existingCheckins.find((c) => c.week_number === weekNumber) ?? null;
  const previousCheckin =
    existingCheckins.find((c) => c.week_number === weekNumber - 1) ??
    existingCheckins.find((c) => c.week_number < weekNumber) ??
    null;

  const deadlineInfo = getCheckinDeadlineVn(cycleStartDate, weekNumber);

  const [scores, setScores] = useState<Record<HealthMetricKey, number>>({
    sleep: currentCheckin?.sleep_score ?? 8,
    stress: currentCheckin?.stress_score ?? 8,
    fatigue: currentCheckin?.fatigue_score ?? 8,
    soreness: currentCheckin?.soreness_score ?? 8,
  });
  const [readinessScore, setReadinessScore] = useState<number>(
    currentCheckin?.readiness_score ?? 8
  );
  const [bodyweight, setBodyweight] = useState<string>(
    currentCheckin
      ? String(currentCheckin.bodyweight_kg)
      : previousCheckin
        ? String(previousCheckin.bodyweight_kg)
        : startingBodyweightKg !== null
          ? String(startingBodyweightKg)
          : ''
  );
  const [focusCm, setFocusCm] = useState<string>(
    currentCheckin?.focus_measurement_cm !== null &&
      currentCheckin?.focus_measurement_cm !== undefined
      ? String(currentCheckin.focus_measurement_cm)
      : defaultFocusCm !== null
        ? String(defaultFocusCm)
        : ''
  );
  const [fitnessTestPr, setFitnessTestPr] = useState<string>(
    currentCheckin?.fitness_test_pr ?? defaultFitnessTestPr ?? ''
  );
  const [notes, setNotes] = useState<string>(currentCheckin?.notes ?? '');
  const [submitting, setSubmitting] = useState(false);

  const currentPhotoRow = existingPhotos.find((p) => p.week_number === weekNumber) ?? null;
  const [photoPaths, setPhotoPaths] = useState<{
    front: string | null;
    side: string | null;
    back: string | null;
  }>({
    front: currentPhotoRow?.front_path ?? null,
    side: currentPhotoRow?.side_path ?? null,
    back: currentPhotoRow?.back_path ?? null,
  });
  const [photoPreviews, setPhotoPreviews] = useState<Record<string, string>>({});
  const [uploadingAngle, setUploadingAngle] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const paths = [photoPaths.front, photoPaths.side, photoPaths.back].filter(
      (p): p is string => Boolean(p)
    );
    if (paths.length === 0) return;

    Promise.all(
      paths.map(async (p) => {
        const { data } = await supabase.storage
          .from('progress-photos')
          .createSignedUrl(p, 3600);
        return [p, data?.signedUrl ?? ''] as const;
      })
    )
      .then((entries) => {
        const map: Record<string, string> = {};
        for (const [k, v] of entries) {
          if (v) map[k] = v;
        }
        setPhotoPreviews(map);
      })
      .catch(() => {});
  }, [photoPaths]);

  const bwNum = parseFloat(bodyweight);
  const baseBw = previousCheckin ? Number(previousCheckin.bodyweight_kg) : startingBodyweightKg;
  const bwDelta =
    !Number.isNaN(bwNum) && baseBw !== null
      ? Math.round((bwNum - Number(baseBw)) * 10) / 10
      : null;
  const isEvenWeek = weekNumber % 2 === 0;
  const needsMeasurement = classType === 'FITNESS' || classType === 'HYBRID';

  async function handleSubmitCheckin(e: React.FormEvent) {
    e.preventDefault();
    if (Number.isNaN(bwNum) || bwNum < 25 || bwNum > 300) {
      pushToast({
        title: '[LƯU Ý]',
        message: 'Vui lòng nhập cân nặng hợp lệ (kg).',
        tone: 'warning',
      });
      return;
    }

    const parsedFocus = focusCm.trim() ? parseFloat(focusCm) : null;
    if (parsedFocus !== null && (Number.isNaN(parsedFocus) || parsedFocus <= 10)) {
      pushToast({
        title: '[LƯU Ý]',
        message: 'Số đo vòng chưa hợp lệ (cm).',
        tone: 'warning',
      });
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc('submit_weekly_checkin', {
        p_cycle_id: cycleId,
        p_week_number: weekNumber,
        p_sleep: scores.sleep,
        p_stress: scores.stress,
        p_fatigue: scores.fatigue,
        p_soreness: scores.soreness,
        p_bodyweight: bwNum,
        p_notes: notes.trim() || undefined,
        p_readiness_score: readinessScore,
        p_focus_measurement_cm: parsedFocus ?? undefined,
        p_fitness_test_pr: fitnessTestPr.trim() || undefined,
      });
      if (error) throw error;

      const res = data as {
        overall_health_score?: number;
        is_late?: boolean;
        discipline_rate?: number;
        xp_gained?: number;
      } | null;

      pushToast({
        title: res?.is_late ? '[CHECK-IN QUÁ HẠN]' : '[CHECK-IN THÀNH CÔNG]',
        message: res?.is_late
          ? `Check-in Tuần ${weekNumber} quá hạn GMT+7. Kỷ luật còn ${res.discipline_rate ?? 95}%.`
          : `Check-in Tuần ${weekNumber} đã gửi Coach • Sẵn sàng ${readinessScore}/10.`,
        xpDelta: res?.xp_gained ?? 0,
        tone: res?.is_late ? 'warning' : 'quest',
      });
      router.refresh();
    } catch (err: unknown) {
      pushToast({
        title: '[LƯU Ý]',
        message: err instanceof Error ? err.message : 'Không thể lưu Check-in tuần',
        tone: 'warning',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePhotoUpload(
    angle: 'front' | 'side' | 'back',
    file: File | undefined
  ) {
    if (!file || !isEvenWeek) return;
    setUploadingAngle(angle);
    try {
      const supabase = createClient();
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const storagePath = `${hunterId}/cycle_${cycleId}/week_${weekNumber}/${angle}.${ext}`;

      const { error: uploadErr } = await supabase.storage
        .from('progress-photos')
        .upload(storagePath, file, { upsert: true });

      if (uploadErr) throw uploadErr;

      const nextPaths = { ...photoPaths, [angle]: storagePath };
      setPhotoPaths(nextPaths);

      const { data, error: rpcErr } = await supabase.rpc('record_progress_photos', {
        p_cycle_id: cycleId,
        p_week_number: weekNumber,
        p_front_path: nextPaths.front ?? undefined,
        p_side_path: nextPaths.side ?? undefined,
        p_back_path: nextPaths.back ?? undefined,
      });

      if (rpcErr) throw rpcErr;
      const res = data as { xp_gained?: number } | null;

      pushToast({
        title: '[CẬP NHẬT ẢNH TIẾN ĐỘ]',
        message: `Đã lưu ảnh góc ${angle.toUpperCase()} cho Tuần ${weekNumber}.`,
        xpDelta: res?.xp_gained ?? 0,
        tone: 'quest',
      });
      router.refresh();
    } catch (err: unknown) {
      pushToast({
        title: '[LƯU Ý]',
        message: err instanceof Error ? err.message : 'Lỗi tải ảnh lên Storage',
        tone: 'warning',
      });
    } finally {
      setUploadingAngle(null);
    }
  }

  return (
    <div className="space-y-5">
      <SystemPanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-hud text-xs font-bold tracking-wider text-[var(--sys-accent)]">
              CHỐT CHỈ SỐ TUẦN HIỆN TẠI
            </p>
            <div className="mt-0.5 flex items-center gap-2">
              <h1 className="font-hud text-2xl font-extrabold text-[var(--sys-text-strong)] sm:text-3xl">
                Check-in Tuần {weekNumber} / 16
              </h1>
              <HelpToggletip
                label="Check-in Chủ Nhật (GMT+7)"
                content="Chốt chỉ số vào cuối tuần trước 23:59 Chủ Nhật giờ Việt Nam để nhận 150 EXP gốc và giúp Coach điều chỉnh giáo án tuần kế tiếp sát với sức khỏe thực tế."
              />
            </div>
            <p className="mt-1 text-xs text-[var(--sys-text-muted)]">
              Giai đoạn: <strong className="text-[var(--sys-text-strong)]">{phaseName}</strong>
            </p>
          </div>

          <div
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
              deadlineInfo.isOverdue
                ? 'border-[var(--sys-red)]/60 bg-[var(--sys-danger-bg)] text-[var(--sys-danger-text)]'
                : 'border-[var(--sys-border-strong)] bg-[var(--sys-accent-soft)] text-[var(--sys-accent)]'
            }`}
          >
            <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-hud text-xs font-bold">
                {deadlineInfo.isOverdue ? 'Đã quá hạn chốt tuần (GMT+7)' : 'Hạn chốt đúng giờ'}
              </p>
              <p className="tabular-nums text-[11px] opacity-90">{deadlineInfo.deadlineLabel}</p>
            </div>
          </div>
        </div>
      </SystemPanel>

      <form onSubmit={handleSubmitCheckin} className="space-y-5">
        {/* Physical Measurements */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SystemPanel>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Scale className="h-4 w-4 text-[var(--sys-accent)]" aria-hidden="true" />
                <label
                  htmlFor="bodyweight-input"
                  className="font-hud text-sm font-bold text-[var(--sys-accent)]"
                >
                  Cân nặng trung bình tuần (kg)
                </label>
                <HelpToggletip
                  label={METRIC_TOOLTIPS.AVG_BW.label}
                  content={METRIC_TOOLTIPS.AVG_BW.content}
                />
              </div>
              {bwDelta !== null && (
                <span
                  className={`tabular-nums rounded px-2 py-0.5 font-hud text-xs font-bold ${
                    bwDelta > 0
                      ? 'bg-[var(--sys-accent2-soft)] text-[var(--sys-accent-2)]'
                      : bwDelta < 0
                        ? 'bg-emerald-500/15 text-[var(--sys-green)]'
                        : 'bg-[var(--sys-surface-muted)] text-[var(--sys-text-muted)]'
                  }`}
                >
                  {bwDelta > 0 ? `+${bwDelta}` : bwDelta} kg
                </span>
              )}
            </div>
            <input
              id="bodyweight-input"
              type="text"
              inputMode="decimal"
              required
              value={bodyweight}
              onChange={(e) => setBodyweight(e.target.value)}
              placeholder="74.2"
              className="sys-input tabular-nums mt-2.5 min-h-12 w-full rounded-xl px-4 font-hud text-2xl font-bold"
            />
          </SystemPanel>

          <SystemPanel>
            {needsMeasurement ? (
              <>
                <div className="flex items-center gap-1.5">
                  <Ruler className="h-4 w-4 text-[var(--sys-accent-2)]" aria-hidden="true" />
                  <label
                    htmlFor="focus-measurement-input"
                    className="font-hud text-sm font-bold text-[var(--sys-accent-2)]"
                  >
                    Số đo {defaultFocusLabel.toLowerCase()} (cm)
                  </label>
                  <HelpToggletip
                    label={METRIC_TOOLTIPS.MEASUREMENT.label}
                    content={METRIC_TOOLTIPS.MEASUREMENT.content}
                  />
                </div>
                <input
                  id="focus-measurement-input"
                  type="text"
                  inputMode="decimal"
                  value={focusCm}
                  onChange={(e) => setFocusCm(e.target.value)}
                  placeholder="78.5"
                  className="sys-input tabular-nums mt-2.5 min-h-12 w-full rounded-xl px-4 font-hud text-2xl font-bold"
                />
              </>
            ) : (
              <>
                <div className="flex items-center gap-1.5">
                  <Ruler className="h-4 w-4 text-[var(--sys-accent-2)]" aria-hidden="true" />
                  <label
                    htmlFor="fitness-test-pr-input"
                    className="font-hud text-sm font-bold text-[var(--sys-accent-2)]"
                  >
                    Bài test thể lực (Fitness Test — rep / cm)
                  </label>
                  <HelpToggletip
                    label="Bài test thể lực (Fitness Test)"
                    content="Kết quả bài kiểm tra sức bền, bật xa hoặc vận động định kỳ giúp đánh giá sức khỏe thực dụng sau mỗi giai đoạn."
                  />
                </div>
                <input
                  id="fitness-test-pr-input"
                  type="text"
                  value={fitnessTestPr}
                  onChange={(e) => setFitnessTestPr(e.target.value)}
                  placeholder="VD: Bật xa 245cm hoặc Pull-up 15 rep"
                  className="sys-input mt-2.5 min-h-12 w-full rounded-xl px-4 text-sm font-semibold"
                />
              </>
            )}
          </SystemPanel>
        </div>

        {/* Vitality Score Rubric Header */}
        <div className="flex items-center gap-2 px-1">
          <HeartPulse className="h-4 w-4 text-[var(--sys-green)]" aria-hidden="true" />
          <h2 className="font-hud text-base font-bold text-[var(--sys-text-strong)]">
            4 chỉ số Vitality Score tuần qua
          </h2>
          <HelpToggletip
            label={METRIC_TOOLTIPS.VITALITY.label}
            content={METRIC_TOOLTIPS.VITALITY.content}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {HEALTH_RUBRIC.map((metric) => {
            const val = scores[metric.key];
            const rangeValues = Array.from(
              { length: metric.maxScore - metric.minScore + 1 },
              (_, i) => metric.minScore + i
            );
            return (
              <SystemPanel key={metric.key}>
                <div className="flex items-center justify-between">
                  <h3 className="font-hud text-base font-bold text-[var(--sys-text-strong)]">
                    {metric.title}
                  </h3>
                  <span className="tabular-nums rounded-md bg-[var(--sys-accent-soft)] px-2.5 py-0.5 font-hud text-sm font-bold text-[var(--sys-accent)]">
                    {val} / 10
                  </span>
                </div>

                <div className="mt-2.5 grid grid-cols-1 gap-1.5">
                  {metric.tiers.map((tier) => {
                    const active = val >= tier.min && val <= tier.max;
                    return (
                      <button
                        key={tier.rangeText}
                        type="button"
                        onClick={() =>
                          setScores((prev) => ({
                            ...prev,
                            [metric.key]: tier.defaultValue,
                          }))
                        }
                        className={`flex min-h-11 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition ${
                          active
                            ? 'border-[var(--sys-accent)] bg-[var(--sys-accent-soft)] text-[var(--sys-text-strong)] font-medium'
                            : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)] text-[var(--sys-text-muted)] hover:border-[var(--sys-border-strong)]'
                        }`}
                      >
                        <span>{tier.label}</span>
                        <span className="tabular-nums shrink-0 font-hud font-bold text-[var(--sys-accent)]">
                          {tier.rangeText}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1">
                  {rangeValues.map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() =>
                        setScores((prev) => ({ ...prev, [metric.key]: num }))
                      }
                      className={`tabular-nums min-h-9 min-w-7 flex-1 rounded-md border font-hud text-xs font-bold ${
                        val === num
                          ? 'border-[var(--sys-accent)] bg-[var(--sys-accent)] text-white'
                          : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)] text-[var(--sys-text-muted)]'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </SystemPanel>
            );
          })}
        </div>

        {/* Readiness Score 1..10 & Free Note to Coach */}
        <SystemPanel>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="font-hud text-lg font-bold text-[var(--sys-text-strong)]">
                Mức độ sẵn sàng cho tuần tiếp theo
              </h2>
              <HelpToggletip
                label="Mức độ sẵn sàng (1–10)"
                content="Chấm mức tự tin về thể lực và lịch sinh hoạt tuần tới. Coach dựa vào điểm này để giữ nguyên, tăng nhẹ hay giảm tải giáo án cho phù hợp."
              />
            </div>
            <span className="tabular-nums rounded-md bg-[var(--sys-accent2-soft)] px-2.5 py-0.5 font-hud text-base font-extrabold text-[var(--sys-accent-2)]">
              {readinessScore} / 10
            </span>
          </div>

          <div className="mt-3 grid grid-cols-5 gap-1.5 sm:grid-cols-10">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setReadinessScore(num)}
                className={`tabular-nums min-h-11 rounded-lg border font-hud text-sm font-bold transition ${
                  readinessScore === num
                    ? 'border-[var(--sys-accent-2)] bg-[var(--sys-accent-2)] text-white'
                    : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)] text-[var(--sys-text-muted)] hover:border-[var(--sys-border-strong)]'
                }`}
              >
                {num}
              </button>
            ))}
          </div>
          <div className="mt-1.5 flex justify-between text-[11px] text-[var(--sys-text-muted)]">
            <span>1 — Cần giảm tải / Phục hồi</span>
            <span>10 — Sung sức, sẵn sàng bứt phá</span>
          </div>

          <div className="mt-4">
            <label htmlFor="checkin-notes" className="text-xs font-semibold text-[var(--sys-text)]">
              Ghi chú gửi Coach (ăn uống, khớp, lịch sinh hoạt tuần qua...)
            </label>
            <textarea
              id="checkin-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ví dụ: Tuần này ngủ đủ 7h, không đau khớp, sẵn sàng tăng tải cho Squat tuần sau..."
              className="sys-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="sys-glow-btn mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl font-hud text-base font-bold"
          >
            <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
            {submitting
              ? 'Đang gửi dữ liệu...'
              : currentCheckin
                ? `Cập nhật Check-in Tuần ${weekNumber}`
                : `Nộp Check-in Tuần ${weekNumber} (+150 EXP gốc)`}
          </button>
        </SystemPanel>
      </form>

      {/* Bi-weekly Progress Photos */}
      <SystemPanel id="photos">
        <SystemHeaderTag
          label="Ảnh tiến độ mỗi 2 tuần (Tuần chẵn)"
          rightText={`Tuần ${weekNumber}`}
          helpText="Mở vào các tuần chẵn (2, 4, ..., 16). Ảnh được lưu riêng tư để chỉ bạn và Coach theo dõi sự thay đổi hình thể."
        />

        {!isEvenWeek ? (
          <p className="mt-3 text-sm text-[var(--sys-text-muted)]">
            Tuần {weekNumber} là tuần lẻ — không bắt buộc chụp ảnh tiến độ. Hệ thống sẽ mở mục này ở tuần chẵn kế tiếp.
          </p>
        ) : (
          <div className="mt-3 space-y-3">
            <p className="text-xs text-[var(--sys-text)]">
              Tải tối đa 3 góc (Front / Side / Back) trong ánh sáng tự nhiên vào buổi sáng.
            </p>
            <div className="grid grid-cols-3 gap-3">
              {(['front', 'side', 'back'] as const).map((angle) => {
                const path = photoPaths[angle];
                const signed = path ? photoPreviews[path] : undefined;
                const uploading = uploadingAngle === angle;

                return (
                  <label
                    key={angle}
                    className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[var(--sys-border-strong)] bg-[var(--sys-surface-muted)] p-2.5 text-center hover:border-[var(--sys-accent)]"
                  >
                    {signed ? (
                      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg">
                        <Image
                          src={signed}
                          alt={`Ảnh góc ${angle}`}
                          fill
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <div className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-1.5 text-[var(--sys-text-muted)]">
                        <Camera className="h-6 w-6 text-[var(--sys-accent)]" aria-hidden="true" />
                        <span className="font-hud text-xs font-bold uppercase">{angle}</span>
                      </div>
                    )}
                    <span className="mt-2 inline-flex items-center gap-1 font-hud text-xs font-bold uppercase text-[var(--sys-accent)]">
                      {uploading ? (
                        'Đang tải...'
                      ) : path ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-[var(--sys-green)]" /> Đổi ảnh
                        </>
                      ) : (
                        <>
                          <Upload className="h-3.5 w-3.5" /> Tải lên
                        </>
                      )}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="visually-hidden"
                      disabled={uploading}
                      onChange={(e) => handlePhotoUpload(angle, e.target.files?.[0])}
                    />
                  </label>
                );
              })}
            </div>
          </div>
        )}
      </SystemPanel>
    </div>
  );
}
