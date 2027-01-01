'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dumbbell,
  Eye,
  EyeOff,
  Flame,
  Moon,
  Ruler,
  ShieldAlert,
  Sparkles,
  Sun,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { CLASS_METADATA } from '@/lib/engine/macro-skeleton';
import {
  BENCH_WEAKPOINTS,
  DEADLIFT_WEAKPOINTS,
  DURATION_LABELS,
  EQUIPMENT_LABELS,
  FITNESS_MUSCLE_OPTIONS,
  INJURY_QUICK_TAGS,
  RECOVERY_LABELS,
  SQUAT_WEAKPOINTS,
  STRENGTH_GEAR_OPTIONS,
  buildGoalsNoteWithIntake,
  type FitnessGoalType,
  type GymEquipmentProfile,
  type HybridSplitBias,
  type ProgrammingIntakeData,
  type RecoveryBaselineOption,
  type SessionDurationOption,
  type VolumeHistoryOption,
} from '@/lib/engine/onboarding-intake';
import { useTheme } from '@/components/system-ui/ThemeProvider';
import { BRAND_NAME, PLATFORM_NAME, PRICING_INFO } from '@/lib/copy/system-copy';
import type { ClassType, ThemePreference } from '@/lib/types/domain';
import { SystemPanel } from '@/components/system-ui/SystemPrimitives';

const STEPS = [
  { id: 1, title: 'Nhánh & Triết lý' },
  { id: 2, title: 'Lịch & Thiết bị' },
  { id: 3, title: 'Khung lập trình' },
  { id: 4, title: 'Chấn thương & TK' },
];

export default function OnboardingSetupPage() {
  const router = useRouter();
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const { theme, setTheme } = useTheme();

  const [step, setStep] = useState(1);
  const [desiredClass, setDesiredClass] = useState<ClassType>('FITNESS');
  const [themeChoice, setThemeChoice] = useState<ThemePreference>(theme);
  const [hasCustomThemePick, setHasCustomThemePick] = useState(false);

  const [fullName, setFullName] = useState('');
  const [phoneZalo, setPhoneZalo] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('male');
  const [trainingDays, setTrainingDays] = useState(4);
  const [sessionDuration, setSessionDuration] = useState<SessionDurationOption>('60m');
  const [gymEquipment, setGymEquipment] = useState<GymEquipmentProfile>('commercial_gym');
  const [recoveryBaseline, setRecoveryBaseline] = useState<RecoveryBaselineOption>('moderate');

  // Track-specific programming intake
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoalType>('recomp');
  const [priorityMuscles, setPriorityMuscles] = useState<string[]>(['Vai', 'Lưng xô']);
  const [currentVolumeTier, setCurrentVolumeTier] = useState<VolumeHistoryOption>('moderate');
  const [familiarWithRir, setFamiliarWithRir] = useState(false);

  const [squatWeakpoint, setSquatWeakpoint] = useState<string>(SQUAT_WEAKPOINTS[3]);
  const [benchWeakpoint, setBenchWeakpoint] = useState<string>(BENCH_WEAKPOINTS[3]);
  const [deadliftWeakpoint, setDeadliftWeakpoint] = useState<string>(DEADLIFT_WEAKPOINTS[3]);
  const [strengthGear, setStrengthGear] = useState<string[]>(['Đai lưng (Belt)']);
  const [targetMeetNote, setTargetMeetNote] = useState('');

  const [hybridBias, setHybridBias] = useState<HybridSplitBias>('balanced_50');
  const [hybridFocusLift, setHybridFocusLift] = useState('Cả 3 bài Big 3 (Squat/Bench/Deadlift)');

  const [injuryTags, setInjuryTags] = useState<string[]>(['Không có']);

  const [heightCm, setHeightCm] = useState('');
  const [bodyweightKg, setBodyweightKg] = useState('');
  const [focusLabel, setFocusLabel] = useState('Vòng eo');
  const [focusCm, setFocusCm] = useState('');
  const [fitnessTestPr, setFitnessTestPr] = useState('');
  const [experienceLevel, setExperienceLevel] = useState<'beginner' | 'intermediate' | 'advanced'>(
    'intermediate'
  );
  const [squat1rm, setSquat1rm] = useState('');
  const [bench1rm, setBench1rm] = useState('');
  const [deadlift1rm, setDeadlift1rm] = useState('');
  const [goalsNote, setGoalsNote] = useState('');

  const [injuryHistory, setInjuryHistory] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [emailPendingNotice, setEmailPendingNotice] = useState<string | null>(null);

  function handleSelectThemeQuick(next: ThemePreference) {
    setHasCustomThemePick(true);
    setThemeChoice(next);
    void setTheme(next);
  }

  function handleSelectClass(cid: ClassType) {
    setDesiredClass(cid);
    if (cid === 'FITNESS' && !hasCustomThemePick) {
      setThemeChoice('system_light');
      void setTheme('system_light');
    }
    if (cid === 'HYBRID' && priorityMuscles.length > 2) {
      setPriorityMuscles(priorityMuscles.slice(0, 2));
    }
  }

  function togglePriorityMuscle(muscle: string, maxCount: number) {
    setPriorityMuscles((prev) => {
      if (prev.includes(muscle)) return prev.filter((m) => m !== muscle);
      if (prev.length >= maxCount) return [...prev.slice(1), muscle];
      return [...prev, muscle];
    });
  }

  function toggleStrengthGear(item: string) {
    setStrengthGear((prev) =>
      prev.includes(item) ? prev.filter((g) => g !== item) : [...prev, item]
    );
  }

  function toggleInjuryTag(tag: string) {
    if (tag === 'Không có') {
      setInjuryTags(['Không có']);
      return;
    }
    setInjuryTags((prev) => {
      const cleaned = prev.filter((t) => t !== 'Không có');
      if (cleaned.includes(tag)) {
        const next = cleaned.filter((t) => t !== tag);
        return next.length === 0 ? ['Không có'] : next;
      }
      return [...cleaned, tag];
    });
  }

  function getCurrentIntake(): ProgrammingIntakeData {
    return {
      session_duration: sessionDuration,
      gym_equipment: gymEquipment,
      recovery_baseline: recoveryBaseline,
      fitness_goal: desiredClass === 'FITNESS' ? fitnessGoal : undefined,
      priority_muscles:
        desiredClass === 'FITNESS' || desiredClass === 'HYBRID' ? priorityMuscles : undefined,
      current_volume_tier: desiredClass === 'FITNESS' ? currentVolumeTier : undefined,
      familiar_with_rir: desiredClass === 'FITNESS' ? familiarWithRir : undefined,
      squat_weakpoint: desiredClass === 'STRENGTH_POWER' ? squatWeakpoint : undefined,
      bench_weakpoint: desiredClass === 'STRENGTH_POWER' ? benchWeakpoint : undefined,
      deadlift_weakpoint: desiredClass === 'STRENGTH_POWER' ? deadliftWeakpoint : undefined,
      strength_gear: desiredClass === 'STRENGTH_POWER' ? strengthGear : undefined,
      target_meet_or_pr_note: desiredClass === 'STRENGTH_POWER' ? targetMeetNote : undefined,
      hybrid_bias: desiredClass === 'HYBRID' ? hybridBias : undefined,
      hybrid_focus_lift: desiredClass === 'HYBRID' ? hybridFocusLift : undefined,
    };
  }

  function goToStep(nextStep: number) {
    setErrorMsg(null);
    if (nextStep === 3 && !fullName.trim()) {
      setErrorMsg('Vui lòng nhập Họ và Tên trước khi tiếp tục.');
      return;
    }
    if (nextStep === 4 && (!bodyweightKg || Number(bodyweightKg) < 25)) {
      setErrorMsg('Vui lòng nhập Cân nặng hiện tại hợp lệ (kg).');
      return;
    }
    setStep(nextStep);
    requestAnimationFrame(() => stepHeadingRef.current?.focus());
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || password.length < 8) {
      setErrorMsg('Vui lòng nhập Email hợp lệ và Mật khẩu tối thiểu 8 ký tự.');
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const origin = typeof window !== 'undefined' ? window.location.origin : '';

      const intake = getCurrentIntake();
      const combinedGoalsNote = buildGoalsNoteWithIntake(desiredClass, goalsNote, intake);
      const activeInjuryTags = injuryTags.filter((t) => t !== 'Không có');
      const combinedInjury = [
        activeInjuryTags.length > 0 ? `Vùng lưu ý: ${activeInjuryTags.join(', ')}` : '',
        injuryHistory.trim(),
      ]
        .filter(Boolean)
        .join(' — ');

      const awakeningPayload = {
        full_name: fullName.trim(),
        email: email.trim(),
        phone_zalo: phoneZalo.trim() || null,
        age: age ? Number(age) : null,
        gender,
        height_cm: heightCm ? Number(heightCm) : null,
        bodyweight_kg: Number(bodyweightKg),
        focus_measurement_label: focusLabel.trim() || 'Vòng eo',
        focus_measurement_cm: focusCm ? Number(focusCm) : null,
        fitness_test_pr: fitnessTestPr.trim() || null,
        desired_class: desiredClass,
        training_days_per_week: trainingDays,
        squat_1rm_kg: squat1rm ? Number(squat1rm) : null,
        bench_1rm_kg: bench1rm ? Number(bench1rm) : null,
        deadlift_1rm_kg: deadlift1rm ? Number(deadlift1rm) : null,
        experience_level: experienceLevel,
        goals_note: combinedGoalsNote || null,
        injury_history: combinedInjury || null,
        programming_intake: intake,
        theme_preference: themeChoice,
        rpg_mode: false,
      };

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${origin}/auth/callback`,
          data: {
            full_name: fullName.trim(),
            awakening: awakeningPayload,
          },
        },
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      if (data.session) {
        router.push('/');
        router.refresh();
      } else {
        setEmailPendingNotice(email.trim());
      }
    } catch {
      setErrorMsg('Không thể hoàn tất thiết lập lộ trình. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }

  if (emailPendingNotice) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-4 py-8">
        <SystemPanel>
          <div className="text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-[var(--sys-green)]" aria-hidden="true" />
            <p className="mt-3 font-hud text-sm font-bold text-[var(--sys-accent)]">
              {PLATFORM_NAME}
            </p>
            <h1 className="mt-1 font-hud text-3xl font-bold text-[var(--sys-text-strong)]">
              Xác nhận Email kích hoạt
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--sys-text)]">
              Hồ sơ của bạn đã được ghi nhận cho{' '}
              <strong className="text-[var(--sys-text-strong)]">{emailPendingNotice}</strong>.
              Vui lòng mở hộp thư xác nhận link kích hoạt, sau đó Coach sẽ duyệt và mở lộ trình 16 tuần trên {PLATFORM_NAME}.
            </p>
            <Link
              href="/login"
              className="sys-glow-btn mt-6 inline-flex min-h-11 items-center justify-center rounded-lg px-5 font-hud text-sm font-bold"
            >
              Về trang Đăng nhập
            </Link>
          </div>
        </SystemPanel>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6 pb-16">
      <div className="mb-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--sys-border-strong)] bg-[var(--sys-accent-soft)] px-3 py-1 font-hud text-xs font-bold text-[var(--sys-accent)]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {BRAND_NAME} • {PLATFORM_NAME}
          </div>
          <Link href="/login" className="text-xs font-semibold text-[var(--sys-text-muted)] hover:text-[var(--sys-accent)]">
            Đã có tài khoản? Đăng nhập
          </Link>
        </div>

        <h1 className="mt-3 font-hud text-3xl font-extrabold text-[var(--sys-text-strong)]">
          Thiết lập lộ trình tập luyện
        </h1>
        <p className="mt-1 text-sm text-[var(--sys-text-muted)]">
          Thông số nền bạn nhập ở đây sẽ hiển thị ngay trên Tổng quan từ ngày đầu và giúp Coach thiết kế giáo án 16 tuần phù hợp nhất.
        </p>

        {/* Quick Appearance Toggle right at Onboarding */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--sys-border)] bg-[var(--sys-surface)] px-3.5 py-2.5">
          <span className="text-xs font-semibold text-[var(--sys-text)]">
            Giao diện hiển thị:
          </span>
          <div className="flex gap-1.5" role="group" aria-label="Chọn giao diện sáng hoặc tối">
            <button
              type="button"
              onClick={() => handleSelectThemeQuick('system_light')}
              className={`sys-compact-btn inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-hud text-xs font-bold transition ${
                themeChoice === 'system_light'
                  ? 'border-[var(--sys-accent)] bg-[var(--sys-accent-soft)] text-[var(--sys-accent)]'
                  : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)] text-[var(--sys-text-muted)]'
              }`}
            >
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              Sáng gọn gàng
            </button>
            <button
              type="button"
              onClick={() => handleSelectThemeQuick('miami_vice')}
              className={`sys-compact-btn inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-hud text-xs font-bold transition ${
                themeChoice !== 'system_light'
                  ? 'border-[var(--sys-accent)] bg-[var(--sys-accent-soft)] text-[var(--sys-accent)]'
                  : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)] text-[var(--sys-text-muted)]'
              }`}
            >
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              Tối hiệu suất
            </button>
          </div>
        </div>

        {/* Progress indicator */}
        <ol className="mt-4 grid grid-cols-4 gap-2" aria-label="Tiến độ đăng ký">
          {STEPS.map((s) => (
            <li key={s.id} className="space-y-1">
              <div
                className={`h-1.5 rounded-full transition ${
                  step >= s.id ? 'bg-[var(--sys-accent)]' : 'bg-[var(--sys-surface-muted)]'
                }`}
              />
              <p
                className={`truncate font-hud text-xs font-semibold ${
                  step === s.id ? 'text-[var(--sys-accent)]' : 'text-[var(--sys-text-muted)]'
                }`}
              >
                {s.id}. {s.title}
              </p>
            </li>
          ))}
        </ol>
      </div>

      <SystemPanel>
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-[var(--sys-red)]/60 bg-[var(--sys-danger-bg)] px-3.5 py-2.5 text-sm text-[var(--sys-danger-text)]"
            >
              <strong className="font-hud text-[var(--sys-red)]">[LƯU Ý] </strong>
              {errorMsg}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-3">
              <h2 ref={stepHeadingRef} tabIndex={-1} className="font-hud text-xl font-bold text-[var(--sys-text-strong)] outline-none">
                Bước 1: Chọn nhánh tập luyện (Track)
              </h2>
              <fieldset className="space-y-3">
                <legend className="visually-hidden">Chọn nhánh tập luyện</legend>
                {(['FITNESS', 'STRENGTH_POWER', 'HYBRID'] as ClassType[]).map((cid) => {
                  const meta = CLASS_METADATA[cid];
                  const selected = desiredClass === cid;
                  return (
                    <label
                      key={cid}
                      className={`block cursor-pointer rounded-xl border p-4 transition ${
                        selected
                          ? 'border-[var(--sys-accent)] bg-[var(--sys-accent-soft)]'
                          : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)] hover:border-[var(--sys-border-strong)]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="desired_class"
                          value={cid}
                          checked={selected}
                          onChange={() => handleSelectClass(cid)}
                          className="mt-1 h-4 w-4 accent-[var(--sys-accent)]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-hud text-lg font-bold text-[var(--sys-text-strong)]">
                              {meta.name}
                            </span>
                            <span className="rounded border border-[var(--sys-border)] bg-[var(--sys-surface)] px-2 py-0.5 font-hud text-xs font-bold text-[var(--sys-accent)]">
                              {meta.metricLabel}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs font-semibold text-[var(--sys-accent-2)]">{meta.tagline}</p>
                          <p className="mt-0.5 text-[11px] font-semibold text-[var(--sys-accent)]">
                            Triết lý lập trình: {meta.philosophy}
                          </p>
                          <p className="mt-1 text-xs text-[var(--sys-text)]">{meta.description}</p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {meta.phasesSummary.map((p) => (
                              <span
                                key={p}
                                className="rounded bg-[var(--sys-surface)] px-2 py-0.5 text-[11px] text-[var(--sys-text-muted)]"
                              >
                                {p}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </fieldset>

              <div className="rounded-xl border border-[var(--sys-border)] bg-[var(--sys-surface-muted)] px-3.5 py-2.5 text-xs text-[var(--sys-text-muted)]">
                <strong className="text-[var(--sys-text-strong)]">Mức phí niêm yết {BRAND_NAME}:</strong>{' '}
                {PLATFORM_NAME} {PRICING_INFO.subscriptionMonthly} (hoặc {PRICING_INFO.subscriptionYearly}) • Coaching 1:1 (16 tuần): {PRICING_INFO.coaching16Weeks}.
              </div>

              <button
                type="button"
                onClick={() => goToStep(2)}
                className="sys-glow-btn flex min-h-12 w-full items-center justify-center gap-2 rounded-lg font-hud text-base font-bold"
              >
                Tiếp tục: Thông tin cá nhân <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 ref={stepHeadingRef} tabIndex={-1} className="font-hud text-xl font-bold text-[var(--sys-text-strong)] outline-none">
                Bước 2: Thông tin thành viên &amp; lịch tập
              </h2>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <label htmlFor="fullName" className="text-xs font-semibold text-[var(--sys-text)]">
                    Họ và Tên <span className="text-[var(--sys-red)]">*</span>
                  </label>
                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nguyễn Văn Minh"
                    className="sys-input rounded-lg px-3 py-2.5"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="phoneZalo" className="text-xs font-semibold text-[var(--sys-text)]">
                    Số điện thoại / Zalo check form
                  </label>
                  <input
                    id="phoneZalo"
                    name="phoneZalo"
                    type="tel"
                    autoComplete="tel"
                    value={phoneZalo}
                    onChange={(e) => setPhoneZalo(e.target.value)}
                    placeholder="090xxxxxxx"
                    className="sys-input rounded-lg px-3 py-2.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="age" className="text-xs font-semibold text-[var(--sys-text)]">
                    Tuổi
                  </label>
                  <input
                    id="age"
                    name="age"
                    type="text"
                    inputMode="numeric"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="24"
                    className="sys-input tabular-nums rounded-lg px-3 py-2.5"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="gender" className="text-xs font-semibold text-[var(--sys-text)]">
                    Giới tính
                  </label>
                  <select
                    id="gender"
                    name="gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value as 'male' | 'female' | 'other')}
                    className="sys-input rounded-lg px-3 py-2.5"
                  >
                    <option value="male">Nam</option>
                    <option value="female">Nữ</option>
                    <option value="other">Khác</option>
                  </select>
                </div>
              </div>

              <fieldset className="flex flex-col gap-1.5">
                <legend className="text-xs font-semibold text-[var(--sys-text)]">
                  Số buổi tập cam kết / tuần
                </legend>
                <div className="grid grid-cols-5 gap-2">
                  {[2, 3, 4, 5, 6].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setTrainingDays(d)}
                      className={`tabular-nums min-h-11 rounded-lg border font-hud text-sm font-bold ${
                        trainingDays === d
                          ? 'border-[var(--sys-accent)] bg-[var(--sys-accent-soft)] text-[var(--sys-accent)]'
                          : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)] text-[var(--sys-text-muted)]'
                      }`}
                    >
                      {d} buổi
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="flex flex-col gap-1.5">
                <legend className="text-xs font-semibold text-[var(--sys-text)]">
                  Thời lượng mỗi buổi tập (để chia số bài &amp; volume)
                </legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(Object.keys(DURATION_LABELS) as SessionDurationOption[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSessionDuration(key)}
                      className={`min-h-11 rounded-lg border px-2 font-hud text-xs font-bold ${
                        sessionDuration === key
                          ? 'border-[var(--sys-accent)] bg-[var(--sys-accent-soft)] text-[var(--sys-accent)]'
                          : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)] text-[var(--sys-text-muted)]'
                      }`}
                    >
                      {DURATION_LABELS[key]}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <label htmlFor="gymEquipment" className="text-xs font-semibold text-[var(--sys-text)]">
                    Thiết bị phòng gym hiện tại
                  </label>
                  <select
                    id="gymEquipment"
                    value={gymEquipment}
                    onChange={(e) => setGymEquipment(e.target.value as GymEquipmentProfile)}
                    className="sys-input rounded-lg px-3 py-2.5 text-sm"
                  >
                    {(Object.keys(EQUIPMENT_LABELS) as GymEquipmentProfile[]).map((k) => (
                      <option key={k} value={k}>
                        {EQUIPMENT_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="recoveryBaseline" className="text-xs font-semibold text-[var(--sys-text)]">
                    Nền tảng giấc ngủ &amp; stress (ước tính quỹ hồi phục)
                  </label>
                  <select
                    id="recoveryBaseline"
                    value={recoveryBaseline}
                    onChange={(e) => setRecoveryBaseline(e.target.value as RecoveryBaselineOption)}
                    className="sys-input rounded-lg px-3 py-2.5 text-sm"
                  >
                    {(Object.keys(RECOVERY_LABELS) as RecoveryBaselineOption[]).map((k) => (
                      <option key={k} value={k}>
                        {RECOVERY_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => goToStep(1)}
                  className="inline-flex min-h-12 items-center justify-center gap-1 rounded-lg border border-[var(--sys-border)] px-4 font-hud text-sm font-semibold text-[var(--sys-text)]"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Quay lại
                </button>
                <button
                  type="button"
                  onClick={() => goToStep(3)}
                  className="sys-glow-btn flex min-h-12 flex-1 items-center justify-center gap-2 rounded-lg font-hud text-base font-bold"
                >
                  Tiếp tục <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 ref={stepHeadingRef} tabIndex={-1} className="font-hud text-xl font-bold text-[var(--sys-text-strong)] outline-none">
                Bước 3: Thông số lập trình cho nhánh {CLASS_METADATA[desiredClass].name}
              </h2>
              <p className="text-xs text-[var(--sys-text-muted)]">
                Triết lý áp dụng: <strong className="text-[var(--sys-accent)]">{CLASS_METADATA[desiredClass].philosophy}</strong>
              </p>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="bodyweightKg" className="text-xs font-semibold text-[var(--sys-text)]">
                    Cân nặng hiện tại (kg) <span className="text-[var(--sys-red)]">*</span>
                  </label>
                  <input
                    id="bodyweightKg"
                    name="bodyweightKg"
                    type="text"
                    inputMode="decimal"
                    required
                    value={bodyweightKg}
                    onChange={(e) => setBodyweightKg(e.target.value)}
                    placeholder="72.5"
                    className="sys-input tabular-nums rounded-lg px-3 py-2.5"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="heightCm" className="text-xs font-semibold text-[var(--sys-text)]">
                    Chiều cao (cm)
                  </label>
                  <input
                    id="heightCm"
                    name="heightCm"
                    type="text"
                    inputMode="decimal"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    placeholder="173"
                    className="sys-input tabular-nums rounded-lg px-3 py-2.5"
                  />
                </div>
              </div>

              {(desiredClass === 'FITNESS' || desiredClass === 'HYBRID') && (
                <div className="rounded-xl border border-[var(--sys-border)] bg-[var(--sys-surface-muted)] p-3.5">
                  <p className="mb-2 flex items-center gap-1.5 font-hud text-sm font-bold text-[var(--sys-accent)]">
                    <Ruler className="h-4 w-4" aria-hidden="true" />
                    Số đo vòng trọng tâm ban đầu
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label htmlFor="focusLabel" className="text-xs text-[var(--sys-text-muted)]">
                        Vị trí đo ưu tiên
                      </label>
                      <input
                        id="focusLabel"
                        type="text"
                        value={focusLabel}
                        onChange={(e) => setFocusLabel(e.target.value)}
                        placeholder="Vòng eo / Vòng ngực"
                        className="sys-input rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label htmlFor="focusCm" className="text-xs text-[var(--sys-text-muted)]">
                        Số đo hiện tại (cm)
                      </label>
                      <input
                        id="focusCm"
                        type="text"
                        inputMode="decimal"
                        value={focusCm}
                        onChange={(e) => setFocusCm(e.target.value)}
                        placeholder="78.5"
                        className="sys-input tabular-nums rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              {desiredClass === 'FITNESS' && (
                <div className="space-y-3 rounded-xl border border-[var(--sys-accent)]/35 bg-[var(--sys-surface-muted)] p-3.5">
                  <p className="font-hud text-sm font-bold text-[var(--sys-accent)]">
                    Thiết lập RP Volume Landmarks (MEV → MAV → MRV)
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <label htmlFor="fitnessGoal" className="text-xs font-semibold text-[var(--sys-text)]">
                        Hướng hình thể 16 tuần
                      </label>
                      <select
                        id="fitnessGoal"
                        value={fitnessGoal}
                        onChange={(e) => setFitnessGoal(e.target.value as FitnessGoalType)}
                        className="sys-input rounded-lg px-3 py-2 text-sm"
                      >
                        <option value="cut">Giảm mỡ giữ cơ (Cut)</option>
                        <option value="recomp">Tăng cơ giảm mỡ (Recomp)</option>
                        <option value="bulk">Tăng cơ tối đa (Bulk)</option>
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label htmlFor="currentVolumeTier" className="text-xs font-semibold text-[var(--sys-text)]">
                        Volume đang tập hiện tại (set/nhóm cơ/tuần)
                      </label>
                      <select
                        id="currentVolumeTier"
                        value={currentVolumeTier}
                        onChange={(e) => setCurrentVolumeTier(e.target.value as VolumeHistoryOption)}
                        className="sys-input rounded-lg px-3 py-2 text-sm"
                      >
                        <option value="low">Thấp (&lt; 8 set — khởi điểm MEV thấp)</option>
                        <option value="moderate">Trung bình (8–14 set — MEV chuẩn)</option>
                        <option value="high">Cao (&gt; 14 set — tiệm cận MAV)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 text-xs font-semibold text-[var(--sys-text)]">
                      Chọn tối đa 3 nhóm cơ ưu tiên phát triển (đẩy lên MAV/MRV):
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {FITNESS_MUSCLE_OPTIONS.map((m) => {
                        const active = priorityMuscles.includes(m);
                        return (
                          <button
                            key={m}
                            type="button"
                            onClick={() => togglePriorityMuscle(m, 3)}
                            className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                              active
                                ? 'border-[var(--sys-accent)] bg-[var(--sys-accent-soft)] text-[var(--sys-accent)]'
                                : 'border-[var(--sys-border)] bg-[var(--sys-surface)] text-[var(--sys-text-muted)]'
                            }`}
                          >
                            {m}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--sys-text)]">
                    <input
                      type="checkbox"
                      checked={familiarWithRir}
                      onChange={(e) => setFamiliarWithRir(e.target.checked)}
                      className="h-4 w-4 accent-[var(--sys-accent)]"
                    />
                    Tôi đã quen ước lượng thang độ nặng RIR (Reps in Reserve)
                  </label>
                </div>
              )}

              {desiredClass === 'STRENGTH_POWER' && (
                <div className="space-y-3 rounded-xl border border-[var(--sys-accent)]/35 bg-[var(--sys-surface-muted)] p-3.5">
                  <p className="font-hud text-sm font-bold text-[var(--sys-accent)]">
                    Thiết lập Westside Barbell (Conjugate) × RTS (RPE)
                  </p>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <div className="flex flex-col gap-1">
                      <label htmlFor="squatWeak" className="text-xs font-semibold text-[var(--sys-text)]">
                        Điểm yếu Squat (chọn bài ME)
                      </label>
                      <select
                        id="squatWeak"
                        value={squatWeakpoint}
                        onChange={(e) => setSquatWeakpoint(e.target.value)}
                        className="sys-input rounded-lg px-2.5 py-2 text-xs"
                      >
                        {SQUAT_WEAKPOINTS.map((w) => (
                          <option key={w} value={w}>{w}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label htmlFor="benchWeak" className="text-xs font-semibold text-[var(--sys-text)]">
                        Điểm yếu Bench (chọn bài ME)
                      </label>
                      <select
                        id="benchWeak"
                        value={benchWeakpoint}
                        onChange={(e) => setBenchWeakpoint(e.target.value)}
                        className="sys-input rounded-lg px-2.5 py-2 text-xs"
                      >
                        {BENCH_WEAKPOINTS.map((w) => (
                          <option key={w} value={w}>{w}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label htmlFor="deadliftWeak" className="text-xs font-semibold text-[var(--sys-text)]">
                        Điểm yếu Deadlift (chọn bài ME)
                      </label>
                      <select
                        id="deadliftWeak"
                        value={deadliftWeakpoint}
                        onChange={(e) => setDeadliftWeakpoint(e.target.value)}
                        className="sys-input rounded-lg px-2.5 py-2 text-xs"
                      >
                        {DEADLIFT_WEAKPOINTS.map((w) => (
                          <option key={w} value={w}>{w}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 text-xs font-semibold text-[var(--sys-text)]">
                      Dụng cụ hỗ trợ / biến thể sẵn có:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {STRENGTH_GEAR_OPTIONS.map((g) => {
                        const active = strengthGear.includes(g);
                        return (
                          <button
                            key={g}
                            type="button"
                            onClick={() => toggleStrengthGear(g)}
                            className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                              active
                                ? 'border-[var(--sys-accent)] bg-[var(--sys-accent-soft)] text-[var(--sys-accent)]'
                                : 'border-[var(--sys-border)] bg-[var(--sys-surface)] text-[var(--sys-text-muted)]'
                            }`}
                          >
                            {g}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <label htmlFor="fitnessTestPr" className="text-xs font-semibold text-[var(--sys-text)]">
                        Bài test thể lực (Fitness Test — nếu đã test)
                      </label>
                      <input
                        id="fitnessTestPr"
                        type="text"
                        value={fitnessTestPr}
                        onChange={(e) => setFitnessTestPr(e.target.value)}
                        placeholder="VD: Bật xa 245cm / Pull-up 15 rep"
                        className="sys-input rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label htmlFor="targetMeetNote" className="text-xs font-semibold text-[var(--sys-text)]">
                        Lịch thi đấu / Ngày test PR dự kiến
                      </label>
                      <input
                        id="targetMeetNote"
                        type="text"
                        value={targetMeetNote}
                        onChange={(e) => setTargetMeetNote(e.target.value)}
                        placeholder="VD: Giải Powerlifting tháng 4 hoặc cuối tuần 16"
                        className="sys-input rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              {desiredClass === 'HYBRID' && (
                <div className="space-y-3 rounded-xl border border-[var(--sys-accent)]/35 bg-[var(--sys-surface-muted)] p-3.5">
                  <p className="font-hud text-sm font-bold text-[var(--sys-accent)]">
                    Thiết lập Concurrent Powerbuilding (RTS Big 3 × RP Hạ trần MRV)
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <label htmlFor="hybridBias" className="text-xs font-semibold text-[var(--sys-text)]">
                        Tỷ lệ ưu tiên Sức mạnh / Hình thể
                      </label>
                      <select
                        id="hybridBias"
                        value={hybridBias}
                        onChange={(e) => setHybridBias(e.target.value as HybridSplitBias)}
                        className="sys-input rounded-lg px-3 py-2 text-sm"
                      >
                        <option value="strength_60">Nghiêng Sức mạnh (60% Big 3 / 40% Hình thể)</option>
                        <option value="balanced_50">Cân bằng (50% Big 3 / 50% Hình thể)</option>
                        <option value="physique_60">Nghiêng Hình thể (40% Big 3 / 60% Hình thể)</option>
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label htmlFor="hybridFocusLift" className="text-xs font-semibold text-[var(--sys-text)]">
                        Bài chính Big 3 muốn ưu tiên cải thiện
                      </label>
                      <select
                        id="hybridFocusLift"
                        value={hybridFocusLift}
                        onChange={(e) => setHybridFocusLift(e.target.value)}
                        className="sys-input rounded-lg px-3 py-2 text-sm"
                      >
                        <option value="Cả 3 bài Big 3 (Squat/Bench/Deadlift)">Cả 3 bài Big 3 đồng đều</option>
                        <option value="Squat">Ưu tiên Squat</option>
                        <option value="Bench Press">Ưu tiên Bench Press</option>
                        <option value="Deadlift">Ưu tiên Deadlift</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <p className="mb-1.5 text-xs font-semibold text-[var(--sys-text)]">
                      Chọn tối đa 2 nhóm cơ thẩm mỹ muốn nhấn mạnh (giữ quỹ hồi phục cho Big 3):
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {FITNESS_MUSCLE_OPTIONS.map((m) => {
                        const active = priorityMuscles.includes(m);
                        return (
                          <button
                            key={m}
                            type="button"
                            onClick={() => togglePriorityMuscle(m, 2)}
                            className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                              active
                                ? 'border-[var(--sys-accent)] bg-[var(--sys-accent-soft)] text-[var(--sys-accent)]'
                                : 'border-[var(--sys-border)] bg-[var(--sys-surface)] text-[var(--sys-text-muted)]'
                            }`}
                          >
                            {m}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-1">
                <label htmlFor="experienceLevel" className="text-xs font-semibold text-[var(--sys-text)]">
                  Kinh nghiệm tập luyện
                </label>
                <select
                  id="experienceLevel"
                  name="experienceLevel"
                  value={experienceLevel}
                  onChange={(e) =>
                    setExperienceLevel(e.target.value as 'beginner' | 'intermediate' | 'advanced')
                  }
                  className="sys-input rounded-lg px-3 py-2.5"
                >
                  <option value="beginner">Mới tập (&lt; 6 tháng)</option>
                  <option value="intermediate">Trung bình (6 tháng – 2 năm)</option>
                  <option value="advanced">Nâng cao (&gt; 2 năm / Có thi đấu)</option>
                </select>
              </div>

              <div className="rounded-xl border border-[var(--sys-border)] bg-[var(--sys-surface-muted)] p-3.5">
                <p className="mb-2 flex items-center gap-1.5 font-hud text-sm font-bold text-[var(--sys-accent-2)]">
                  <Dumbbell className="h-4 w-4" aria-hidden="true" />
                  1RM ước tính hoặc mức tạ đang tập (kg)
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label htmlFor="squat1rm" className="text-xs text-[var(--sys-text-muted)]">
                      Squat
                    </label>
                    <input
                      id="squat1rm"
                      type="text"
                      inputMode="decimal"
                      value={squat1rm}
                      onChange={(e) => setSquat1rm(e.target.value)}
                      placeholder="140"
                      className="sys-input tabular-nums mt-0.5 w-full rounded-lg px-2.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="bench1rm" className="text-xs text-[var(--sys-text-muted)]">
                      Bench
                    </label>
                    <input
                      id="bench1rm"
                      type="text"
                      inputMode="decimal"
                      value={bench1rm}
                      onChange={(e) => setBench1rm(e.target.value)}
                      placeholder="95"
                      className="sys-input tabular-nums mt-0.5 w-full rounded-lg px-2.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="deadlift1rm" className="text-xs text-[var(--sys-text-muted)]">
                      Deadlift
                    </label>
                    <input
                      id="deadlift1rm"
                      type="text"
                      inputMode="decimal"
                      value={deadlift1rm}
                      onChange={(e) => setDeadlift1rm(e.target.value)}
                      placeholder="170"
                      className="sys-input tabular-nums mt-0.5 w-full rounded-lg px-2.5 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="goalsNote" className="text-xs font-semibold text-[var(--sys-text)]">
                  Mục tiêu trong 16 tuần tới
                </label>
                <textarea
                  id="goalsNote"
                  rows={2}
                  value={goalsNote}
                  onChange={(e) => setGoalsNote(e.target.value)}
                  placeholder="Ví dụ: Giảm mỡ giữ cơ xuống 68kg hoặc tăng tổng SBD lên 450kg..."
                  className="sys-input rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => goToStep(2)}
                  className="inline-flex min-h-12 items-center justify-center gap-1 rounded-lg border border-[var(--sys-border)] px-4 font-hud text-sm font-semibold text-[var(--sys-text)]"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Quay lại
                </button>
                <button
                  type="button"
                  onClick={() => goToStep(4)}
                  className="sys-glow-btn flex min-h-12 flex-1 items-center justify-center gap-2 rounded-lg font-hud text-base font-bold"
                >
                  Tiếp tục <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <h2 ref={stepHeadingRef} tabIndex={-1} className="font-hud text-xl font-bold text-[var(--sys-text-strong)] outline-none">
                Bước 4: Tiền sử chấn thương &amp; tạo tài khoản
              </h2>

              <div className="flex flex-col gap-2">
                <label htmlFor="injuryHistory" className="flex items-center gap-1.5 text-xs font-semibold text-[var(--sys-text)]">
                  <ShieldAlert className="h-3.5 w-3.5 text-[var(--sys-amber)]" aria-hidden="true" />
                  Vùng khớp cần lưu ý / Tiền sử chấn thương (để chọn bài thay thế an toàn)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {INJURY_QUICK_TAGS.map((tag) => {
                    const active = injuryTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleInjuryTag(tag)}
                        className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                          active
                            ? tag === 'Không có'
                              ? 'border-[var(--sys-green)] bg-emerald-500/15 text-[var(--sys-green)]'
                              : 'border-[var(--sys-amber)] bg-amber-500/15 text-[var(--sys-amber)]'
                            : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)] text-[var(--sys-text-muted)]'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
                <textarea
                  id="injuryHistory"
                  rows={2}
                  value={injuryHistory}
                  onChange={(e) => setInjuryHistory(e.target.value)}
                  placeholder="Ghi chú thêm nếu có: VD đau nhẹ lưng dưới L4-L5, hạn chế biên độ vai trái..."
                  className="sys-input rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div className="rounded-xl border border-[var(--sys-border-strong)] bg-[var(--sys-surface-muted)] p-3 text-xs text-[var(--sys-text)]">
                <p className="font-hud font-bold text-[var(--sys-accent)]">
                  Tóm tắt thông số lập trình gửi Coach
                </p>
                <p className="mt-1">
                  <strong>{CLASS_METADATA[desiredClass].name}</strong> • {CLASS_METADATA[desiredClass].philosophy}
                </p>
                <p className="mt-0.5 text-[var(--sys-text-muted)]">
                  {trainingDays} buổi/tuần ({DURATION_LABELS[sessionDuration]}) • {EQUIPMENT_LABELS[gymEquipment]} • Hồi phục nền: {RECOVERY_LABELS[recoveryBaseline]}
                </p>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="awakeningEmail" className="text-xs font-semibold text-[var(--sys-text)]">
                  Email đăng nhập <span className="text-[var(--sys-red)]">*</span>
                </label>
                <input
                  id="awakeningEmail"
                  name="email"
                  type="email"
                  autoComplete="username"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@cuaban.com"
                  className="sys-input rounded-lg px-3 py-2.5"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="awakeningPassword" className="text-xs font-semibold text-[var(--sys-text)]">
                  Mật khẩu (tối thiểu 8 ký tự) <span className="text-[var(--sys-red)]">*</span>
                </label>
                <div className="relative">
                  <input
                    id="awakeningPassword"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={8}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="sys-input w-full rounded-lg py-2.5 pr-12 pl-3.5"
                  />
                  <button
                    type="button"
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="sys-compact-btn absolute inset-y-0 right-1 my-auto inline-flex h-10 w-10 items-center justify-center rounded-md text-[var(--sys-text-muted)] hover:text-[var(--sys-accent)]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => goToStep(3)}
                  className="inline-flex min-h-12 items-center justify-center gap-1 rounded-lg border border-[var(--sys-border)] px-4 font-hud text-sm font-semibold text-[var(--sys-text)]"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Quay lại
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="sys-glow-btn flex min-h-12 flex-1 items-center justify-center gap-2 rounded-lg font-hud text-base font-bold disabled:opacity-60"
                >
                  <Flame className="h-4 w-4" aria-hidden="true" />
                  {loading ? 'Đang khởi tạo...' : 'Hoàn tất thiết lập & Gửi Coach'}
                </button>
              </div>
            </div>
          )}
        </form>
      </SystemPanel>
    </main>
  );
}
