'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, XCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useSystemToast } from '@/components/system-ui/SystemToastProvider';
import { parseGoalsNoteAndIntake } from '@/lib/engine/onboarding-intake';
import type { ClassType } from '@/lib/types/domain';
import type { Database } from '@/lib/types/supabase';

type SubmissionRow = Database['public']['Tables']['onboarding_submissions']['Row'];

export function PendingAwakeningQueue({
  submissions,
  isHeadCoach,
}: {
  submissions: SubmissionRow[];
  isHeadCoach: boolean;
}) {
  const router = useRouter();
  const { pushToast } = useSystemToast();
  const [selectedClasses, setSelectedClasses] = useState<Record<string, ClassType>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  if (submissions.length === 0) {
    return (
      <p className="py-4 text-sm text-[var(--sys-text-muted)]">
        Không có hồ sơ thiết lập lộ trình nào đang chờ duyệt.
      </p>
    );
  }

  async function handleApprove(sub: SubmissionRow) {
    setBusyId(sub.id);
    try {
      const supabase = createClient();
      const chosenClass = selectedClasses[sub.id] ?? (sub.desired_class as ClassType);
      const { error } = await supabase.rpc('coach_approve_awakening', {
        p_submission_id: sub.id,
        p_class_type: chosenClass,
      });
      if (error) throw error;

      pushToast({
        title: '[THÔNG BÁO HỆ THỐNG]',
        message: `Đã duyệt ${sub.full_name} (${chosenClass}) & khởi tạo lộ trình 16 tuần.`,
        tone: 'quest',
      });
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi khi duyệt hồ sơ';
      pushToast({
        title: '[CẢNH BÁO]',
        message: msg,
        tone: 'warning',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleReject(sub: SubmissionRow) {
    setBusyId(sub.id);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc('coach_reject_awakening', {
        p_submission_id: sub.id,
        p_note: 'Vui lòng liên hệ Coach trên Zalo để bổ sung thông tin ban đầu.',
      });
      if (error) throw error;

      pushToast({
        title: '[THÔNG BÁO HỆ THỐNG]',
        message: `Đã từ chối hồ sơ ${sub.full_name}.`,
        tone: 'info',
      });
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể từ chối hồ sơ';
      pushToast({ title: '[CẢNH BÁO]', message: msg, tone: 'warning' });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-3">
      {submissions.map((sub) => {
        const chosenClass = selectedClasses[sub.id] ?? (sub.desired_class as ClassType);
        const busy = busyId === sub.id;
        const { goalText, intakeLines } = parseGoalsNoteAndIntake(sub.goals_note);
        return (
          <div
            key={sub.id}
            className="rounded-xl border border-[var(--sys-amber)]/45 bg-[var(--sys-surface-muted)] p-4"
          >
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-hud text-lg font-bold text-[var(--sys-text-strong)]">
                    {sub.full_name}
                  </h3>
                  <span className="rounded bg-amber-500/20 px-2 py-0.5 font-hud text-xs font-bold text-[var(--sys-amber)]">
                    Chờ duyệt
                  </span>
                </div>
                <p className="text-xs text-[var(--sys-text)]">
                  Email: {sub.email} • Zalo: {sub.phone_zalo || 'Chưa nhập'} •{' '}
                  <span className="tabular-nums font-medium">
                    BW {sub.bodyweight_kg}kg • {sub.training_days_per_week} buổi/tuần
                  </span>
                </p>
                <p className="tabular-nums text-xs text-[var(--sys-text-muted)]">
                  1RM ước tính: Squat {sub.squat_1rm_kg ?? '--'}kg / Bench{' '}
                  {sub.bench_1rm_kg ?? '--'}kg / Deadlift {sub.deadlift_1rm_kg ?? '--'}kg • Trình độ:{' '}
                  {sub.experience_level}
                  {sub.focus_measurement_cm !== null &&
                    ` • ${sub.focus_measurement_label ?? 'Vòng trọng tâm'}: ${sub.focus_measurement_cm}cm`}
                  {sub.fitness_test_pr && ` • Test thể lực: ${sub.fitness_test_pr}`}
                </p>
                {goalText && (
                  <p className="text-xs text-[var(--sys-accent)]">Mục tiêu: {goalText}</p>
                )}
                {intakeLines.length > 0 && (
                  <div className="mt-1.5 rounded-lg border border-[var(--sys-border)] bg-[var(--sys-surface)] p-2.5 text-[11px] text-[var(--sys-text)]">
                    <p className="mb-1 font-hud text-[11px] font-bold uppercase tracking-wide text-[var(--sys-accent)]">
                      Thông số lập trình đầu vào ({sub.desired_class})
                    </p>
                    <ul className="grid grid-cols-1 gap-0.5 sm:grid-cols-2">
                      {intakeLines.map((line) => (
                        <li key={line} className="truncate" title={line}>
                          • {line}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {sub.injury_history && (
                  <p className="text-xs text-[var(--sys-red)]">Chấn thương: {sub.injury_history}</p>
                )}
              </div>

              {isHeadCoach ? (
                <div className="flex flex-wrap items-center gap-2">
                  <label className="sr-only" htmlFor={`class-${sub.id}`}>
                    Chọn gói tập cho {sub.full_name}
                  </label>
                  <select
                    id={`class-${sub.id}`}
                    value={chosenClass}
                    onChange={(e) =>
                      setSelectedClasses((prev) => ({
                        ...prev,
                        [sub.id]: e.target.value as ClassType,
                      }))
                    }
                    className="sys-input rounded-lg px-3 py-2 font-hud text-xs font-bold"
                  >
                    <option value="FITNESS">FITNESS</option>
                    <option value="STRENGTH_POWER">STRENGTH_POWER</option>
                    <option value="HYBRID">HYBRID</option>
                  </select>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleApprove(sub)}
                    className="sys-glow-btn inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3.5 py-2 font-hud text-xs font-bold disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4 text-[var(--sys-green)]" aria-hidden="true" />
                    {busy ? 'Đang tạo...' : 'Duyệt & Sinh 16W'}
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleReject(sub)}
                    className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-[var(--sys-red)]/45 px-3 py-2 font-hud text-xs font-semibold text-[var(--sys-red)] hover:bg-red-500/15 disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                    Từ chối
                  </button>
                </div>
              ) : (
                <span className="text-xs italic text-[var(--sys-text-muted)]">
                  Chỉ Head Coach có quyền duyệt
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
