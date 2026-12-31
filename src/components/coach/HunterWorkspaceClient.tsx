'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  MessageSquare,
  Plus,
  Rocket,
  Save,
  ShieldAlert,
  Sliders,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useSystemToast } from '@/components/system-ui/SystemToastProvider';
import { StatusTrendChart } from '@/components/hunter/StatusCharts';
import {
  ClassBadge,
  RankBadge,
  SystemHeaderTag,
  SystemPanel,
} from '@/components/system-ui/SystemPrimitives';
import type {
  ClassType,
  MetricType,
  RankCode,
  TelemetryPoint,
  WeekSystemSuggestion,
} from '@/lib/types/domain';
import type { Database } from '@/lib/types/supabase';

export interface WorkspaceExercise {
  id?: string;
  order_index: number;
  exercise_name: string;
  is_main_quest: boolean;
  metric_type: MetricType;
  target_sets: number;
  target_reps: string;
  target_intensity: string | null;
  target_weight: number | null;
  coach_cue: string | null;
  logs_summary?: string | null;
}

export interface WorkspaceDay {
  id?: string;
  day_index: number;
  title: string;
  is_completed?: boolean;
  exercises: WorkspaceExercise[];
}

export interface WorkspaceWeek {
  id: string;
  week_number: number;
  phase_name: string;
  status: string;
  coach_note: string | null;
  system_suggestion_json: WeekSystemSuggestion | null;
  workouts: WorkspaceDay[];
}

export function HunterWorkspaceClient({
  hunter,
  cycle,
  weeks,
  checkins,
  photos,
  internalNotes,
  coachId,
  isHeadCoach,
}: {
  hunter: Database['public']['Tables']['profiles']['Row'];
  cycle: Database['public']['Tables']['program_cycles']['Row'] | null;
  weeks: WorkspaceWeek[];
  checkins: Database['public']['Tables']['weekly_checkins']['Row'][];
  photos: Database['public']['Tables']['progress_photos']['Row'][];
  internalNotes: Array<
    Database['public']['Tables']['coach_internal_notes']['Row'] & { author_name?: string }
  >;
  coachId: string;
  isHeadCoach: boolean;
}) {
  const router = useRouter();
  const { pushToast } = useSystemToast();

  const defaultWeek = useMemo(() => {
    return (
      weeks.find((w) => w.status === 'draft') ??
      weeks.find((w) => w.status === 'published') ??
      weeks[0] ??
      null
    );
  }, [weeks]);

  const [selectedWeekNum, setSelectedWeekNum] = useState<number>(
    defaultWeek?.week_number ?? 1
  );

  const selectedWeek = useMemo(
    () => weeks.find((w) => w.week_number === selectedWeekNum) ?? null,
    [weeks, selectedWeekNum]
  );

  const [days, setDays] = useState<WorkspaceDay[]>(selectedWeek?.workouts ?? []);
  const [coachNote, setCoachNote] = useState<string>(selectedWeek?.coach_note ?? '');
  const [busyAction, setBusyAction] = useState<string | null>(null);

  // Zalo & internal notes state
  const [noteText, setNoteText] = useState('');
  const [zaloReminded, setZaloReminded] = useState(true);
  const [signedPhotoUrls, setSignedPhotoUrls] = useState<Record<string, string>>({});

  // V1.1 Coach-editable hunter metrics
  const [discRateInput, setDiscRateInput] = useState(
    String(Math.round(Number(hunter.discipline_rate ?? 100)))
  );
  const [focusLabelInput, setFocusLabelInput] = useState(
    hunter.focus_measurement_label || 'Vòng eo'
  );
  const [focusCmInput, setFocusCmInput] = useState(
    hunter.focus_measurement_cm !== null ? String(hunter.focus_measurement_cm) : ''
  );
  const [fitTestPrInput, setFitTestPrInput] = useState(hunter.fitness_test_pr ?? '');

  function selectWeek(wk: WorkspaceWeek) {
    setSelectedWeekNum(wk.week_number);
    setDays(wk.workouts ?? []);
    setCoachNote(wk.coach_note ?? '');
  }

  // Load private signed URLs for progress photos
  useEffect(() => {
    const paths = photos
      .flatMap((p) => [p.front_path, p.side_path, p.back_path])
      .filter((x): x is string => Boolean(x));

    if (paths.length === 0) return;

    fetch('/api/storage/signed-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paths }),
    })
      .then((r) => r.json())
      .then((res) => {
        if (res.urls) setSignedPhotoUrls(res.urls);
      })
      .catch(() => {});
  }, [photos]);

  const trendData: TelemetryPoint[] = useMemo(() => {
    const checkinByWeek = new Map(checkins.map((c) => [c.week_number, c]));
    return weeks
      .filter(
        (w) =>
          w.status === 'published' ||
          w.status === 'completed' ||
          checkinByWeek.has(w.week_number)
      )
      .map((w) => {
        const ck = checkinByWeek.get(w.week_number);
        const totalW = w.workouts.length;
        const doneW = w.workouts.filter((d) => d.is_completed).length;
        return {
          week: `T${w.week_number}`,
          weekNumber: w.week_number,
          progression: totalW > 0 ? Math.round((doneW / totalW) * 100) : null,
          discipline: ck
            ? ck.is_late
              ? 85
              : 100
            : w.week_number === selectedWeekNum
              ? Math.round(Number(hunter.discipline_rate ?? 100))
              : null,
          bodyweight: ck ? Number(ck.bodyweight_kg) : null,
          vit: ck ? Number(ck.overall_health_score) : null,
        };
      });
  }, [checkins, weeks, selectedWeekNum, hunter.discipline_rate]);

  async function handleGenerateWeek() {
    if (!cycle || !selectedWeek) return;
    setBusyAction('generate');
    try {
      const res = await fetch('/api/coach/generate-week', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cycleId: cycle.id,
          targetWeekNumber: selectedWeek.week_number,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Không thể tạo tuần');
      if (Array.isArray(json.days)) {
        setDays(json.days as WorkspaceDay[]);
      }

      pushToast({
        title: '[THÔNG BÁO HỆ THỐNG]',
        message: `Đã khởi tạo Tuần ${selectedWeek.week_number} kèm gợi ý từ Rule Engine.`,
        tone: json.suggestion?.fatigue_alert ? 'warning' : 'quest',
      });
      router.refresh();
    } catch (err: unknown) {
      pushToast({
        title: '[CẢNH BÁO]',
        message: err instanceof Error ? err.message : 'Lỗi khi tạo tuần',
        tone: 'warning',
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSaveWeek(publish: boolean) {
    if (!selectedWeek) return;
    setBusyAction(publish ? 'publish' : 'save');
    try {
      const res = await fetch('/api/coach/save-week', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weekId: selectedWeek.id,
          coachNote,
          publish,
          days: days.map((d, idx) => ({
            ...d,
            day_index: d.day_index || idx + 1,
            exercises: d.exercises.map((ex, j) => ({
              ...ex,
              order_index: j + 1,
            })),
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Không thể lưu tuần');

      pushToast({
        title: publish ? '[NHIỆM VỤ ĐÃ XUẤT BẢN]' : '[THÔNG BÁO HỆ THỐNG]',
        message: publish
          ? `Tuần ${selectedWeek.week_number} đã Publish tới học viên!`
          : `Đã lưu bản nháp Tuần ${selectedWeek.week_number}.`,
        tone: 'quest',
      });
      router.refresh();
    } catch (err: unknown) {
      pushToast({
        title: '[CẢNH BÁO]',
        message: err instanceof Error ? err.message : 'Lỗi lưu giáo án',
        tone: 'warning',
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleTogglePenalty() {
    setBusyAction('penalty');
    try {
      const supabase = createClient();
      const enable = !hunter.is_in_penalty_zone;
      const { error } = await supabase.rpc('coach_set_penalty_zone', {
        p_hunter_id: hunter.id,
        p_enable: enable,
        p_reason: enable
          ? 'Coach kích hoạt Khu Vực Phạt do bỏ buổi tập / trễ check-in.'
          : undefined,
      });
      if (error) throw error;
      pushToast({
        title: '[THÔNG BÁO HỆ THỐNG]',
        message: enable ? 'Đã kích hoạt Khu Vực Phạt.' : 'Đã gỡ Khu Vực Phạt cho học viên.',
        tone: enable ? 'warning' : 'quest',
      });
      router.refresh();
    } catch (err: unknown) {
      pushToast({
        title: '[CẢNH BÁO]',
        message: err instanceof Error ? err.message : 'Không thể đổi trạng thái phạt',
        tone: 'warning',
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleUpdateMetrics(e: React.FormEvent) {
    e.preventDefault();
    if (!isHeadCoach) return;
    setBusyAction('metrics');
    try {
      const supabase = createClient();
      const parsedDisc = Math.max(0, Math.min(100, Number(discRateInput)));
      const parsedFocus = focusCmInput.trim() ? Number(focusCmInput) : null;
      const { error } = await supabase.rpc('coach_update_hunter_metrics', {
        p_hunter_id: hunter.id,
        p_discipline_rate: Number.isNaN(parsedDisc) ? undefined : parsedDisc,
        p_focus_measurement_cm:
          parsedFocus !== null && !Number.isNaN(parsedFocus) ? parsedFocus : undefined,
        p_focus_measurement_label: focusLabelInput.trim() || undefined,
        p_fitness_test_pr: fitTestPrInput.trim() || undefined,
      });
      if (error) throw error;
      pushToast({
        title: '[ĐÃ CẬP NHẬT CHỈ SỐ]',
        message: `Đã lưu hệ số kỷ luật & chỉ số chuyên biệt cho ${hunter.full_name}.`,
        tone: 'quest',
      });
      router.refresh();
    } catch (err: unknown) {
      pushToast({
        title: '[CẢNH BÁO]',
        message: err instanceof Error ? err.message : 'Không thể cập nhật chỉ số',
        tone: 'warning',
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSaveInternalNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteText.trim() && !zaloReminded) return;
    setBusyAction('note');
    try {
      const supabase = createClient();
      const { error } = await supabase.from('coach_internal_notes').insert({
        hunter_id: hunter.id,
        program_week_id: selectedWeek?.id ?? null,
        author_id: coachId,
        zalo_form_check_reminded: zaloReminded,
        zalo_reminded_at: zaloReminded ? new Date().toISOString() : null,
        note: noteText.trim() || (zaloReminded ? 'Đã nhắc check form qua Zalo.' : ''),
      });
      if (error) throw error;
      setNoteText('');
      pushToast({
        title: '[THÔNG BÁO HỆ THỐNG]',
        message: 'Đã lưu ghi chú nội bộ & trạng thái Zalo.',
        tone: 'quest',
      });
      router.refresh();
    } catch (err: unknown) {
      pushToast({
        title: '[CẢNH BÁO]',
        message: err instanceof Error ? err.message : 'Lỗi lưu ghi chú',
        tone: 'warning',
      });
    } finally {
      setBusyAction(null);
    }
  }

  const suggestion = selectedWeek?.system_suggestion_json;
  const classType = (cycle?.class_type ?? hunter.class_type ?? 'FITNESS') as ClassType;

  function addDay() {
    setDays((prev) => [
      ...prev,
      {
        day_index: prev.length + 1,
        title: `Day ${prev.length + 1}: New Session`,
        exercises: [],
      },
    ]);
  }

  function addExercise(dayIdx: number) {
    setDays((prev) =>
      prev.map((d, i) =>
        i === dayIdx
          ? {
              ...d,
              exercises: [
                ...d.exercises,
                {
                  order_index: d.exercises.length + 1,
                  exercise_name: '',
                  is_main_quest: false,
                  metric_type: classType === 'STRENGTH_POWER' ? 'RPE_PCT' : 'RIR',
                  target_sets: 3,
                  target_reps: '8-10',
                  target_intensity: classType === 'STRENGTH_POWER' ? 'RPE 7.5' : 'RIR 2',
                  target_weight: null,
                  coach_cue: '',
                },
              ],
            }
          : d
      )
    );
  }

  return (
    <div className="space-y-5">
      {/* Hunter Identity Bar */}
      <SystemPanel danger={hunter.is_in_penalty_zone}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <RankBadge rank={(hunter.current_rank as RankCode) || 'E'} />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-hud text-2xl font-extrabold text-[var(--sys-text-strong)]">
                  {hunter.full_name}
                </h1>
                <ClassBadge classType={classType} />
                {hunter.is_in_penalty_zone && (
                  <span className="rounded bg-red-500/20 px-2 py-0.5 font-hud text-xs font-bold text-[var(--sys-red)]">
                    KHU VỰC PHẠT
                  </span>
                )}
              </div>
              <p className="tabular-nums mt-1 text-xs text-[var(--sys-text)]">
                Lv.{hunter.current_level} • {hunter.current_xp.toLocaleString('vi-VN')} EXP • Kỷ luật{' '}
                {Math.round(Number(hunter.discipline_rate ?? 100))}% • Chuỗi {hunter.streak_days ?? 0} ngày
                {checkins[0]
                  ? ` • VIT: ${checkins[0].overall_health_score}/100 • Sẵn sàng: ${
                      checkins[0].readiness_score ?? '--'
                    }/10 • BW: ${checkins[0].bodyweight_kg}kg`
                  : ''}
              </p>
            </div>
          </div>

          {isHeadCoach && (
            <button
              type="button"
              disabled={busyAction === 'penalty'}
              onClick={handleTogglePenalty}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-3 py-1.5 font-hud text-xs font-bold uppercase ${
                hunter.is_in_penalty_zone
                  ? 'border-[#22C55E]/60 bg-[#22C55E]/15 text-[#22C55E]'
                  : 'border-[#EF4444]/50 bg-[#EF4444]/10 text-[#EF4444]'
              }`}
            >
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              {hunter.is_in_penalty_zone ? 'Gỡ Khu Vực Phạt' : 'Kích hoạt Khu Vực Phạt'}
            </button>
          )}
        </div>
      </SystemPanel>

      {/* 16-Week Macro Timeline Strip */}
      <SystemPanel>
        <SystemHeaderTag
          label="KHUNG 16 TUẦN (MACRO SKELETON)"
          rightText={cycle ? `Bắt đầu: ${cycle.start_date}` : 'Chưa có cycle'}
        />
        <div className="mt-3 grid grid-cols-4 gap-1.5 sm:grid-cols-8 xl:grid-cols-16">
          {weeks.map((wk) => {
            const active = wk.week_number === selectedWeekNum;
            const statusColor =
              wk.status === 'completed'
                ? 'border-[#22C55E]/60 bg-[#22C55E]/15 text-[#22C55E]'
                : wk.status === 'published'
                  ? 'border-[#00E5FF]/60 bg-[#00E5FF]/15 text-[#00E5FF]'
                  : wk.status === 'draft'
                    ? 'border-[#F59E0B]/60 bg-[#F59E0B]/15 text-[#F59E0B]'
                    : 'border-slate-800 bg-slate-900/70 text-slate-500';

            return (
              <button
                key={wk.id}
                type="button"
                onClick={() => selectWeek(wk)}
                className={`rounded-lg border p-2 text-left transition ${statusColor} ${
                  active ? 'ring-2 ring-white/80' : ''
                }`}
              >
                <div className="tabular-nums font-hud text-xs font-bold">W{wk.week_number}</div>
                <div className="truncate text-[10px] opacity-90">{wk.phase_name}</div>
                <div className="mt-0.5 font-hud text-[9px] uppercase opacity-75">
                  {wk.status}
                </div>
              </button>
            );
          })}
        </div>
      </SystemPanel>

      {/* Main Split: Weekly Editor (Left) + Telemetry & Zalo Panel (Right) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left 8 cols: Weekly Planner */}
        <div className="space-y-4 xl:col-span-8">
          {selectedWeek && (
            <SystemPanel>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <p className="font-hud text-xs font-bold uppercase text-[#00E5FF]">
                    TUẦN {selectedWeek.week_number} • PHASE: {selectedWeek.phase_name}
                  </p>
                  <p className="text-xs text-slate-400">
                    Trạng thái:{' '}
                    <strong className="uppercase text-white">{selectedWeek.status}</strong>
                  </p>
                </div>

                {isHeadCoach && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={handleGenerateWeek}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#3B82F6]/60 bg-[#3B82F6]/15 px-3 py-1.5 font-hud text-xs font-bold uppercase text-blue-200 hover:border-[#00E5FF]"
                    >
                      <Wand2 className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
                      {busyAction === 'generate'
                        ? 'Đang tạo...'
                        : selectedWeek.week_number === 1
                          ? 'Nạp Template Tuần 1'
                          : `Tạo Tuần ${selectedWeek.week_number} từ Tuần ${selectedWeek.week_number - 1}`}
                    </button>

                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => handleSaveWeek(false)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-hud text-xs font-bold uppercase text-slate-200 hover:border-slate-500"
                    >
                      <Save className="h-4 w-4" aria-hidden="true" />
                      Lưu Draft
                    </button>

                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => handleSaveWeek(true)}
                      className="sys-glow-btn inline-flex min-h-10 items-center gap-1.5 rounded-lg px-4 py-1.5 font-hud text-xs font-bold uppercase text-[#00E5FF]"
                    >
                      <Rocket className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
                      Publish Week {selectedWeek.week_number}
                    </button>
                  </div>
                )}
              </div>

              {/* Rule Engine Suggestion Banner */}
              {suggestion && (
                <div
                  className={`mt-3 rounded-lg border p-3 ${
                    suggestion.fatigue_alert
                      ? 'border-[#EF4444]/60 bg-[#EF4444]/10 text-red-100'
                      : suggestion.status === 'PROGRESSIVE_OVERLOAD'
                        ? 'border-[#22C55E]/60 bg-[#22C55E]/10 text-emerald-100'
                        : 'border-[#F59E0B]/50 bg-[#F59E0B]/10 text-amber-100'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {suggestion.fatigue_alert ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" />
                    ) : (
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#00E5FF]" />
                    )}
                    <div className="text-xs">
                      <p className="font-hud font-bold uppercase">{suggestion.headline}</p>
                      <p className="mt-0.5 opacity-90">{suggestion.summary}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Coach Note for Week */}
              <div className="mt-3">
                <label className="text-xs font-medium text-[var(--sys-text-muted)]">
                  Ghi chú Coach cho tuần {selectedWeek.week_number} (hiển thị cho học viên)
                </label>
                <input
                  disabled={!isHeadCoach}
                  value={coachNote}
                  onChange={(e) => setCoachNote(e.target.value)}
                  placeholder="Ví dụ: Tuần này ưu tiên kiểm soát nhịp hạ tạ rõ ràng..."
                  className="sys-input mt-1 w-full rounded-lg px-3 py-2 text-sm disabled:opacity-70"
                />
              </div>

              {/* Inline Day & Exercise Editor */}
              <div className="mt-4 space-y-4">
                {days.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-700 p-6 text-center text-sm text-slate-400">
                    Tuần {selectedWeek.week_number} chưa có buổi tập nào. Bấm{' '}
                    <strong className="text-[#00E5FF]">
                      {selectedWeek.week_number === 1
                        ? 'Nạp Template Tuần 1'
                        : `Tạo Tuần ${selectedWeek.week_number} từ Tuần ${selectedWeek.week_number - 1}`}
                    </strong>{' '}
                    hoặc thêm buổi thủ công.
                  </div>
                ) : (
                  days.map((day, dIdx) => (
                    <div
                      key={dIdx}
                      className="rounded-xl border border-slate-800 bg-[#04070F]/75 p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                        <div className="flex items-center gap-2">
                          <input
                            disabled={!isHeadCoach}
                            value={day.title}
                            onChange={(e) =>
                              setDays((prev) =>
                                prev.map((d, i) =>
                                  i === dIdx ? { ...d, title: e.target.value } : d
                                )
                              )
                            }
                            className="rounded border border-slate-700 bg-[#091122] px-2.5 py-1 font-hud text-sm font-bold text-white disabled:border-transparent disabled:bg-transparent"
                          />
                          {day.is_completed && (
                            <span className="inline-flex items-center gap-1 rounded bg-[#22C55E]/15 px-2 py-0.5 font-hud text-[10px] font-bold text-[#22C55E]">
                              <CheckCircle2 className="h-3 w-3" /> COMPLETED
                            </span>
                          )}
                        </div>
                        {isHeadCoach && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => addExercise(dIdx)}
                              className="rounded border border-[#00E5FF]/50 px-2.5 py-1 font-hud text-[11px] font-semibold text-[#00E5FF]"
                            >
                              + Thêm bài
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDays((prev) => prev.filter((_, i) => i !== dIdx))
                              }
                              aria-label="Xóa buổi tập"
                              className="rounded p-1 text-red-400 hover:bg-red-500/10"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="mt-2 overflow-x-auto">
                        <table className="w-full min-w-[720px] border-collapse text-xs">
                          <thead>
                            <tr className="text-left font-hud text-[10px] uppercase text-slate-400">
                              <th className="py-1.5 pr-2">Quest</th>
                              <th className="py-1.5 px-2">Bài tập</th>
                              <th className="py-1.5 px-2">Metric</th>
                              <th className="py-1.5 px-2">Sets</th>
                              <th className="py-1.5 px-2">Reps</th>
                              <th className="py-1.5 px-2">RIR / RPE / %</th>
                              <th className="py-1.5 px-2">Tạ (kg)</th>
                              <th className="py-1.5 px-2">Cue / Log thực tế</th>
                              {isHeadCoach && <th className="py-1.5 pl-2">Xóa</th>}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/60">
                            {day.exercises.map((ex, eIdx) => (
                              <tr key={eIdx}>
                                <td className="py-1.5 pr-2">
                                  <select
                                    disabled={!isHeadCoach}
                                    value={ex.is_main_quest ? 'main' : 'side'}
                                    onChange={(e) =>
                                      setDays((prev) =>
                                        prev.map((d, i) =>
                                          i === dIdx
                                            ? {
                                                ...d,
                                                exercises: d.exercises.map((it, j) =>
                                                  j === eIdx
                                                    ? {
                                                        ...it,
                                                        is_main_quest: e.target.value === 'main',
                                                      }
                                                    : it
                                                ),
                                              }
                                            : d
                                        )
                                      )
                                    }
                                    className={`rounded border border-[var(--sys-border)] bg-[var(--sys-surface)] px-1.5 py-1 font-hud text-xs font-bold ${
                                      ex.is_main_quest
                                        ? 'text-[var(--sys-accent)]'
                                        : 'text-[var(--sys-text-muted)]'
                                    }`}
                                  >
                                    <option value="main">Chính</option>
                                    <option value="side">Bổ trợ</option>
                                  </select>
                                </td>
                                <td className="py-1.5 px-2">
                                  <input
                                    disabled={!isHeadCoach}
                                    value={ex.exercise_name}
                                    onChange={(e) =>
                                      setDays((prev) =>
                                        prev.map((d, i) =>
                                          i === dIdx
                                            ? {
                                                ...d,
                                                exercises: d.exercises.map((it, j) =>
                                                  j === eIdx
                                                    ? { ...it, exercise_name: e.target.value }
                                                    : it
                                                ),
                                              }
                                            : d
                                        )
                                      )
                                    }
                                    className="w-40 rounded border border-slate-700 bg-[#091122] px-2 py-1 text-white"
                                  />
                                </td>
                                <td className="py-1.5 px-2">
                                  <select
                                    disabled={!isHeadCoach}
                                    value={ex.metric_type}
                                    onChange={(e) =>
                                      setDays((prev) =>
                                        prev.map((d, i) =>
                                          i === dIdx
                                            ? {
                                                ...d,
                                                exercises: d.exercises.map((it, j) =>
                                                  j === eIdx
                                                    ? {
                                                        ...it,
                                                        metric_type: e.target.value as MetricType,
                                                      }
                                                    : it
                                                ),
                                              }
                                            : d
                                        )
                                      )
                                    }
                                    className="rounded border border-slate-700 bg-[#091122] px-1.5 py-1 text-slate-200"
                                  >
                                    <option value="RIR">RIR</option>
                                    <option value="RPE_PCT">RPE/%</option>
                                  </select>
                                </td>
                                <td className="py-1.5 px-2">
                                  <input
                                    disabled={!isHeadCoach}
                                    type="number"
                                    min={1}
                                    max={15}
                                    value={ex.target_sets}
                                    onChange={(e) =>
                                      setDays((prev) =>
                                        prev.map((d, i) =>
                                          i === dIdx
                                            ? {
                                                ...d,
                                                exercises: d.exercises.map((it, j) =>
                                                  j === eIdx
                                                    ? {
                                                        ...it,
                                                        target_sets: Number(e.target.value) || 1,
                                                      }
                                                    : it
                                                ),
                                              }
                                            : d
                                        )
                                      )
                                    }
                                    className="tabular-nums w-14 rounded border border-slate-700 bg-[#091122] px-1.5 py-1 text-white"
                                  />
                                </td>
                                <td className="py-1.5 px-2">
                                  <input
                                    disabled={!isHeadCoach}
                                    value={ex.target_reps}
                                    onChange={(e) =>
                                      setDays((prev) =>
                                        prev.map((d, i) =>
                                          i === dIdx
                                            ? {
                                                ...d,
                                                exercises: d.exercises.map((it, j) =>
                                                  j === eIdx
                                                    ? { ...it, target_reps: e.target.value }
                                                    : it
                                                ),
                                              }
                                            : d
                                        )
                                      )
                                    }
                                    className="w-16 rounded border border-slate-700 bg-[#091122] px-1.5 py-1 text-white"
                                  />
                                </td>
                                <td className="py-1.5 px-2">
                                  <input
                                    disabled={!isHeadCoach}
                                    value={ex.target_intensity ?? ''}
                                    onChange={(e) =>
                                      setDays((prev) =>
                                        prev.map((d, i) =>
                                          i === dIdx
                                            ? {
                                                ...d,
                                                exercises: d.exercises.map((it, j) =>
                                                  j === eIdx
                                                    ? { ...it, target_intensity: e.target.value }
                                                    : it
                                                ),
                                              }
                                            : d
                                        )
                                      )
                                    }
                                    className="w-28 rounded border border-slate-700 bg-[#091122] px-1.5 py-1 text-white"
                                  />
                                </td>
                                <td className="py-1.5 px-2">
                                  <input
                                    disabled={!isHeadCoach}
                                    type="number"
                                    step="0.5"
                                    value={ex.target_weight ?? ''}
                                    onChange={(e) =>
                                      setDays((prev) =>
                                        prev.map((d, i) =>
                                          i === dIdx
                                            ? {
                                                ...d,
                                                exercises: d.exercises.map((it, j) =>
                                                  j === eIdx
                                                    ? {
                                                        ...it,
                                                        target_weight: e.target.value
                                                          ? Number(e.target.value)
                                                          : null,
                                                      }
                                                    : it
                                                ),
                                              }
                                            : d
                                        )
                                      )
                                    }
                                    placeholder="--"
                                    className="tabular-nums w-20 rounded border border-slate-700 bg-[#091122] px-1.5 py-1 text-[#00E5FF]"
                                  />
                                </td>
                                <td className="py-1.5 px-2">
                                  <input
                                    disabled={!isHeadCoach}
                                    value={ex.coach_cue ?? ''}
                                    onChange={(e) =>
                                      setDays((prev) =>
                                        prev.map((d, i) =>
                                          i === dIdx
                                            ? {
                                                ...d,
                                                exercises: d.exercises.map((it, j) =>
                                                  j === eIdx
                                                    ? { ...it, coach_cue: e.target.value }
                                                    : it
                                                ),
                                              }
                                            : d
                                        )
                                      )
                                    }
                                    placeholder="Cue kỹ thuật..."
                                    className="w-36 rounded border border-slate-700 bg-[#091122] px-1.5 py-1 text-slate-200"
                                  />
                                  {ex.logs_summary && (
                                    <p className="tabular-nums mt-0.5 text-[10px] text-[#22C55E]">
                                      Log: {ex.logs_summary}
                                    </p>
                                  )}
                                </td>
                                {isHeadCoach && (
                                  <td className="py-1.5 pl-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setDays((prev) =>
                                          prev.map((d, i) =>
                                            i === dIdx
                                              ? {
                                                  ...d,
                                                  exercises: d.exercises.filter(
                                                    (_, j) => j !== eIdx
                                                  ),
                                                }
                                              : d
                                          )
                                        )
                                      }
                                      aria-label="Xóa bài"
                                      className="text-red-400 hover:text-red-300"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))
                )}

                {isHeadCoach && (
                  <button
                    type="button"
                    onClick={addDay}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-dashed border-slate-700 px-4 text-xs font-semibold text-slate-300 hover:border-[#00E5FF] hover:text-[#00E5FF]"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Thêm ngày tập vào Tuần {selectedWeek.week_number}
                  </button>
                )}
              </div>
            </SystemPanel>
          )}
        </div>

        {/* Right 4 cols: Telemetry, Metrics Control, Photos & Zalo Follow-up */}
        <div className="space-y-4 xl:col-span-4">
          <SystemPanel>
            <SystemHeaderTag label="Biểu đồ Check-in & Độ sẵn sàng" />
            <div className="mt-2">
              <StatusTrendChart data={trendData} />
            </div>
            {checkins.length > 0 && (
              <div className="mt-2 max-h-56 space-y-2 overflow-y-auto border-t border-[var(--sys-border)] pt-2.5 text-xs">
                {checkins.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-lg border border-[var(--sys-border)] bg-[var(--sys-surface-muted)] px-3 py-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1 font-semibold">
                      <span className="font-hud text-sm text-[var(--sys-text-strong)]">
                        Tuần {c.week_number}
                        {c.is_late && (
                          <span className="ml-1.5 rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] font-bold text-[var(--sys-red)]">
                            TRỄ HẠN
                          </span>
                        )}
                      </span>
                      <span className="tabular-nums text-[var(--sys-accent)]">
                        VIT {c.overall_health_score} • {c.bodyweight_kg}kg
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-1">
                      <p className="tabular-nums text-[11px] text-[var(--sys-text-muted)]">
                        Ngủ {c.sleep_score} • Stress {c.stress_score} • Mệt {c.fatigue_score} • Đau{' '}
                        {c.soreness_score}
                      </p>
                      <span className="tabular-nums rounded bg-[var(--sys-accent2-soft)] px-1.5 py-0.5 font-hud text-[11px] font-bold text-[var(--sys-accent-2)]">
                        Sẵn sàng: {c.readiness_score ?? '--'}/10
                      </span>
                    </div>
                    {(c.focus_measurement_cm !== null || c.fitness_test_pr) && (
                      <p className="tabular-nums mt-1 text-[11px] text-[var(--sys-green)]">
                        {c.focus_measurement_cm !== null &&
                          `${hunter.focus_measurement_label || 'Vòng đo'}: ${c.focus_measurement_cm}cm`}
                        {c.focus_measurement_cm !== null && c.fitness_test_pr && ' • '}
                        {c.fitness_test_pr && `Test: ${c.fitness_test_pr}`}
                      </p>
                    )}
                    {c.notes && <p className="mt-1 text-xs text-[var(--sys-text)]">{c.notes}</p>}
                  </div>
                ))}
              </div>
            )}
          </SystemPanel>

          {/* V1.1 Specialized Metrics & Discipline Rate */}
          <SystemPanel>
            <SystemHeaderTag
              label="Chỉ số chuyên biệt & Kỷ luật"
              rightText={isHeadCoach ? 'Head Coach' : 'Chỉ xem'}
            />
            <form onSubmit={handleUpdateMetrics} className="mt-3 space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="coach-disc" className="font-semibold text-[var(--sys-text)]">
                    Hệ số Kỷ luật (%)
                  </label>
                  <input
                    id="coach-disc"
                    type="number"
                    min={0}
                    max={100}
                    disabled={!isHeadCoach}
                    value={discRateInput}
                    onChange={(e) => setDiscRateInput(e.target.value)}
                    className="sys-input tabular-nums mt-1 w-full rounded-lg px-2.5 py-2"
                  />
                </div>
                <div>
                  <label htmlFor="coach-focus-cm" className="font-semibold text-[var(--sys-text)]">
                    Số đo trọng tâm (cm)
                  </label>
                  <input
                    id="coach-focus-cm"
                    type="number"
                    step="0.1"
                    disabled={!isHeadCoach}
                    value={focusCmInput}
                    onChange={(e) => setFocusCmInput(e.target.value)}
                    placeholder="78.5"
                    className="sys-input tabular-nums mt-1 w-full rounded-lg px-2.5 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="coach-focus-lbl" className="font-semibold text-[var(--sys-text)]">
                    Nhãn vòng trọng tâm
                  </label>
                  <input
                    id="coach-focus-lbl"
                    type="text"
                    disabled={!isHeadCoach}
                    value={focusLabelInput}
                    onChange={(e) => setFocusLabelInput(e.target.value)}
                    placeholder="Vòng eo"
                    className="sys-input mt-1 w-full rounded-lg px-2.5 py-2"
                  />
                </div>
                <div>
                  <label htmlFor="coach-fit-pr" className="font-semibold text-[var(--sys-text)]">
                    Kỷ lục test thể lực
                  </label>
                  <input
                    id="coach-fit-pr"
                    type="text"
                    disabled={!isHeadCoach}
                    value={fitTestPrInput}
                    onChange={(e) => setFitTestPrInput(e.target.value)}
                    placeholder="VD: 15 rep / 245cm"
                    className="sys-input mt-1 w-full rounded-lg px-2.5 py-2"
                  />
                </div>
              </div>

              {isHeadCoach && (
                <button
                  type="submit"
                  disabled={busyAction === 'metrics'}
                  className="sys-glow-btn flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg font-hud text-xs font-bold disabled:opacity-50"
                >
                  <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
                  Lưu chỉ số &amp; Hệ số EXP
                </button>
              )}
            </form>
          </SystemPanel>

          {/* Bi-weekly Private Photos */}
          <SystemPanel>
            <SystemHeaderTag
              label="ẢNH TIẾN ĐỘ (MỖI 2 TUẦN)"
              rightText={`${photos.length} đợt`}
            />
            {photos.length === 0 ? (
              <p className="py-4 text-center text-xs text-[var(--sys-text-muted)]">
                Thành viên chưa upload ảnh tiến độ (tuần chẵn).
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                {photos.map((ph) => (
                  <div key={ph.id} className="space-y-1.5">
                    <p className="flex items-center gap-1.5 font-hud text-xs font-bold text-slate-200">
                      <Camera className="h-3.5 w-3.5 text-[#00E5FF]" /> Tuần {ph.week_number}
                    </p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { label: 'Front', path: ph.front_path },
                        { label: 'Side', path: ph.side_path },
                        { label: 'Back', path: ph.back_path },
                      ].map((slot) => (
                        <div
                          key={slot.label}
                          className="overflow-hidden rounded border border-slate-800 bg-[#04070F] text-center"
                        >
                          {slot.path && signedPhotoUrls[slot.path] ? (
                            <Image
                              src={signedPhotoUrls[slot.path]}
                              alt={`${slot.label} tuần ${ph.week_number}`}
                              width={240}
                              height={192}
                              unoptimized
                              className="h-24 w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-24 items-center justify-center text-[10px] text-slate-500">
                              {slot.label}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SystemPanel>

          {/* Assistant & Head Coach Zalo Checklist + Internal Notes */}
          <SystemPanel>
            <SystemHeaderTag label="ZALO CHECK FORM & GHI CHÚ NỘI BỘ" />
            <form onSubmit={handleSaveInternalNote} className="mt-3 space-y-2.5">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-800 bg-[#04070F]/70 p-2.5 text-xs text-slate-200">
                <input
                  type="checkbox"
                  checked={zaloReminded}
                  onChange={(e) => setZaloReminded(e.target.checked)}
                  className="h-4 w-4 accent-[#22C55E]"
                />
                <span>Đã nhắc check form Zalo (W{selectedWeekNum})</span>
              </label>

              <textarea
                rows={2}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Ghi chú nội bộ (chỉ Coach & Assistant Coach thấy)..."
                className="w-full rounded-lg border border-slate-700 bg-[#04070F]/80 px-3 py-2 text-xs text-white"
              />

              <button
                type="submit"
                disabled={busyAction === 'note'}
                className="sys-glow-btn flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg font-hud text-xs font-bold uppercase text-[#00E5FF]"
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                Lưu Ghi Chú &amp; Trạng Thái Zalo
              </button>
            </form>

            <div className="mt-3 max-h-48 space-y-2 overflow-y-auto border-t border-slate-800 pt-2">
              {internalNotes.map((n) => (
                <div
                  key={n.id}
                  className="rounded border border-slate-800/80 bg-[#04070F]/60 p-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-blue-300">
                      {n.author_name || 'Coach'}
                    </span>
                    {n.zalo_form_check_reminded && (
                      <span className="rounded bg-[#22C55E]/15 px-1.5 py-0.5 text-[10px] text-[#22C55E]">
                        Đã nhắc Zalo
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-slate-300">{n.note}</p>
                </div>
              ))}
            </div>
          </SystemPanel>
        </div>
      </div>
    </div>
  );
}
