'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Plus, Power, Trash2, Zap } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useSystemToast } from '@/components/system-ui/SystemToastProvider';
import {
  ClassBadge,
  HelpToggletip,
  SystemHeaderTag,
  SystemPanel,
} from '@/components/system-ui/SystemPrimitives';
import type { ClassType } from '@/lib/types/domain';
import type { Database } from '@/lib/types/supabase';

type SystemQuestRow = Database['public']['Tables']['system_quests']['Row'];

export function SystemQuestsAdminClient({
  quests,
  completionCounts,
  isHeadCoach,
  coachId,
}: {
  quests: SystemQuestRow[];
  completionCounts: Record<string, number>;
  isHeadCoach: boolean;
  coachId: string;
}) {
  const router = useRouter();
  const { pushToast } = useSystemToast();

  const [filterClass, setFilterClass] = useState<ClassType | 'ALL'>('ALL');
  const [classType, setClassType] = useState<ClassType>('FITNESS');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [xpBase, setXpBase] = useState('75');
  const [weekNum, setWeekNum] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const visibleQuests =
    filterClass === 'ALL'
      ? quests
      : quests.filter((q) => q.class_type === filterClass);

  async function handleCreateQuest(e: React.FormEvent) {
    e.preventDefault();
    if (!isHeadCoach || !title.trim() || !description.trim()) return;
    setCreating(true);
    try {
      const supabase = createClient();
      const parsedXp = Math.max(10, Math.min(300, parseInt(xpBase, 10) || 75));
      const parsedWeek = weekNum.trim() ? parseInt(weekNum, 10) : null;

      const { error } = await supabase.from('system_quests').insert({
        class_type: classType,
        title: title.trim(),
        description: description.trim(),
        xp_base: parsedXp,
        week_number: parsedWeek,
        is_active: true,
        created_by: coachId,
      });

      if (error) throw error;
      setTitle('');
      setDescription('');
      setWeekNum('');
      pushToast({
        title: '[PHÁT HÀNH NHIỆM VỤ HỆ THỐNG]',
        message: `Đã gửi nhiệm vụ mới cho gói ${classType}.`,
        tone: 'quest',
      });
      router.refresh();
    } catch (err: unknown) {
      pushToast({
        title: '[CẢNH BÁO]',
        message: err instanceof Error ? err.message : 'Không thể tạo nhiệm vụ',
        tone: 'warning',
      });
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleActive(q: SystemQuestRow) {
    if (!isHeadCoach) return;
    setBusyId(q.id);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('system_quests')
        .update({ is_active: !q.is_active })
        .eq('id', q.id);
      if (error) throw error;
      router.refresh();
    } catch (err: unknown) {
      pushToast({
        title: '[CẢNH BÁO]',
        message: err instanceof Error ? err.message : 'Lỗi cập nhật trạng thái',
        tone: 'warning',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteQuest(q: SystemQuestRow) {
    if (!isHeadCoach) return;
    setBusyId(q.id);
    try {
      const supabase = createClient();
      const { error } = await supabase.from('system_quests').delete().eq('id', q.id);
      if (error) throw error;
      pushToast({
        title: '[ĐÃ XÓA NHIỆM VỤ]',
        message: q.title,
        tone: 'info',
      });
      router.refresh();
    } catch (err: unknown) {
      pushToast({
        title: '[CẢNH BÁO]',
        message: err instanceof Error ? err.message : 'Không thể xóa nhiệm vụ',
        tone: 'warning',
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="font-hud text-xs font-bold tracking-wider text-[var(--sys-accent)]">
          NHIỆM VỤ HỆ THỐNG (2 LẦN / TUẦN)
        </p>
        <div className="mt-1 flex items-center gap-2">
          <h1 className="font-hud text-2xl font-extrabold text-[var(--sys-text-strong)] sm:text-3xl">
            Quản lý Nhiệm vụ Hệ thống theo Gói tập
          </h1>
          <HelpToggletip
            label="Nhiệm vụ Hệ thống"
            content="Coach phát hành nhiệm vụ bất chợt (2 lần/tuần) riêng cho từng gói tập FITNESS, STRENGTH_POWER, HYBRID. Mặc định 75 EXP gốc/nhiệm vụ (tổng 150 EXP gốc/tuần trong Quỹ 1.000 EXP)."
          />
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Create Form (Head Coach Only) */}
        <div className="lg:col-span-5">
          <SystemPanel>
            <SystemHeaderTag
              label="Tạo Nhiệm vụ Hệ thống mới"
              rightText={isHeadCoach ? 'Head Coach' : 'Chỉ xem'}
            />

            {!isHeadCoach ? (
              <p className="mt-3 text-sm text-[var(--sys-text-muted)]">
                Chỉ Head Coach mới có quyền tạo hoặc chỉnh sửa Nhiệm vụ Hệ thống gửi xuống học viên.
              </p>
            ) : (
              <form onSubmit={handleCreateQuest} className="mt-3 space-y-3.5">
                <div>
                  <label htmlFor="sq-class" className="text-xs font-semibold text-[var(--sys-text)]">
                    Gói tập nhận nhiệm vụ
                  </label>
                  <select
                    id="sq-class"
                    value={classType}
                    onChange={(e) => setClassType(e.target.value as ClassType)}
                    className="sys-input mt-1 w-full rounded-lg px-3 py-2.5 font-hud text-sm font-bold"
                  >
                    <option value="FITNESS">FITNESS (Thuần ngoại hình)</option>
                    <option value="STRENGTH_POWER">STRENGTH_POWER (Sức mạnh &amp; Bùng nổ)</option>
                    <option value="HYBRID">HYBRID (Sức mạnh + Ngoại hình)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="sq-title" className="text-xs font-semibold text-[var(--sys-text)]">
                    Tiêu đề nhiệm vụ <span className="text-[var(--sys-red)]">*</span>
                  </label>
                  <input
                    id="sq-title"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="VD: Nhiệm vụ Hệ thống #3: Quay video Bench Press góc ngang"
                    className="sys-input mt-1 w-full rounded-lg px-3 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="sq-desc" className="text-xs font-semibold text-[var(--sys-text)]">
                    Mô tả chi tiết <span className="text-[var(--sys-red)]">*</span>
                  </label>
                  <textarea
                    id="sq-desc"
                    required
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Yêu cầu cụ thể học viên cần thực hiện và xác nhận..."
                    className="sys-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="sq-xp" className="text-xs font-semibold text-[var(--sys-text)]">
                      Điểm EXP gốc (mặc định 75)
                    </label>
                    <input
                      id="sq-xp"
                      type="number"
                      min={10}
                      max={300}
                      value={xpBase}
                      onChange={(e) => setXpBase(e.target.value)}
                      className="sys-input tabular-nums mt-1 w-full rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="sq-week" className="text-xs font-semibold text-[var(--sys-text)]">
                      Tuần áp dụng (tuỳ chọn)
                    </label>
                    <input
                      id="sq-week"
                      type="number"
                      min={1}
                      max={16}
                      value={weekNum}
                      onChange={(e) => setWeekNum(e.target.value)}
                      placeholder="Mọi tuần"
                      className="sys-input tabular-nums mt-1 w-full rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={creating}
                  className="sys-glow-btn flex min-h-11 w-full items-center justify-center gap-2 rounded-xl font-hud text-sm font-bold disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  {creating ? 'Đang phát hành...' : 'Phát hành Nhiệm vụ Hệ thống'}
                </button>
              </form>
            )}
          </SystemPanel>
        </div>

        {/* Active List */}
        <div className="lg:col-span-7">
          <SystemPanel>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sys-border)] pb-2.5">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-[var(--sys-accent)]" aria-hidden="true" />
                <span className="font-hud text-base font-bold text-[var(--sys-text-strong)]">
                  Danh sách Nhiệm vụ ({visibleQuests.length})
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['ALL', 'FITNESS', 'STRENGTH_POWER', 'HYBRID'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setFilterClass(c)}
                    className={`sys-compact-btn rounded-lg border px-2.5 py-1 font-hud text-xs font-bold ${
                      filterClass === c
                        ? 'border-[var(--sys-accent)] bg-[var(--sys-accent-soft)] text-[var(--sys-accent)]'
                        : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)] text-[var(--sys-text-muted)]'
                    }`}
                  >
                    {c === 'ALL' ? 'Tất cả' : c}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 space-y-3">
              {visibleQuests.length === 0 ? (
                <p className="py-6 text-center text-sm text-[var(--sys-text-muted)]">
                  Chưa có nhiệm vụ nào cho bộ lọc này.
                </p>
              ) : (
                visibleQuests.map((q) => {
                  const doneCount = completionCounts[q.id] ?? 0;
                  return (
                    <div
                      key={q.id}
                      className={`rounded-xl border p-3.5 ${
                        q.is_active
                          ? 'border-[var(--sys-border-strong)] bg-[var(--sys-surface-muted)]'
                          : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)]/45 opacity-60'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <ClassBadge classType={q.class_type} />
                            <span className="tabular-nums rounded bg-[var(--sys-accent-soft)] px-2 py-0.5 font-hud text-xs font-bold text-[var(--sys-accent)]">
                              +{q.xp_base} EXP gốc
                            </span>
                            {q.week_number && (
                              <span className="tabular-nums rounded border border-[var(--sys-border)] px-2 py-0.5 text-xs text-[var(--sys-text-muted)]">
                                Tuần {q.week_number}
                              </span>
                            )}
                            <span className="tabular-nums inline-flex items-center gap-1 text-xs font-semibold text-[var(--sys-green)]">
                              <CheckCircle2 className="h-3.5 w-3.5" /> {doneCount} lượt xong
                            </span>
                          </div>
                          <h2 className="font-hud text-base font-bold text-[var(--sys-text-strong)]">
                            {q.title}
                          </h2>
                          <p className="text-xs leading-relaxed text-[var(--sys-text)]">
                            {q.description}
                          </p>
                        </div>

                        {isHeadCoach && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busyId === q.id}
                              onClick={() => handleToggleActive(q)}
                              className="sys-compact-btn inline-flex items-center gap-1 rounded-lg border border-[var(--sys-border)] bg-[var(--sys-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--sys-text)] hover:border-[var(--sys-accent)]"
                            >
                              <Power className="h-3.5 w-3.5" />
                              {q.is_active ? 'Tạm ẩn' : 'Mở lại'}
                            </button>
                            <button
                              type="button"
                              disabled={busyId === q.id}
                              onClick={() => handleDeleteQuest(q)}
                              aria-label="Xóa nhiệm vụ"
                              className="sys-compact-btn inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--sys-red)]/40 text-[var(--sys-red)] hover:bg-red-500/15"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </SystemPanel>
        </div>
      </div>
    </div>
  );
}
