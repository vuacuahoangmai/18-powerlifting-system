'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Save, Trash2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useSystemToast } from '@/components/system-ui/SystemToastProvider';
import { getPhasesForClass } from '@/lib/engine/macro-skeleton';
import { findExerciseByName, getExercisesForClass } from '@/lib/engine/exercise-catalog';
import type { ClassType, MetricType, TemplateDayItem } from '@/lib/types/domain';
import type { Database } from '@/lib/types/supabase';
import { ClassBadge, SystemPanel } from '@/components/system-ui/SystemPrimitives';

type TemplateRow = Database['public']['Tables']['program_templates']['Row'];

export function TemplateLibraryClient({
  templates,
  coachId,
}: {
  templates: TemplateRow[];
  coachId: string;
}) {
  const router = useRouter();
  const { pushToast } = useSystemToast();
  const [filterClass, setFilterClass] = useState<ClassType | 'ALL'>('ALL');
  const [editing, setEditing] = useState<TemplateRow | null>(null);
  const [creating, setCreating] = useState(false);

  // Form state for create/edit
  const [classType, setClassType] = useState<ClassType>('STRENGTH_POWER');
  const [phaseName, setPhaseName] = useState('Hypertrophy');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [daysJson, setDaysJson] = useState<TemplateDayItem[]>([]);
  const [saving, setSaving] = useState(false);

  const visibleTemplates =
    filterClass === 'ALL'
      ? templates
      : templates.filter((t) => t.class_type === filterClass);

  function openEdit(tpl: TemplateRow) {
    setCreating(false);
    setEditing(tpl);
    setClassType(tpl.class_type as ClassType);
    setPhaseName(tpl.phase_name);
    setTitle(tpl.title);
    setDescription(tpl.description ?? '');
    setDaysJson(
      Array.isArray(tpl.template_days_json)
        ? (tpl.template_days_json as unknown as TemplateDayItem[])
        : []
    );
  }

  function openCreate() {
    setEditing(null);
    setCreating(true);
    setClassType('STRENGTH_POWER');
    setPhaseName('Hypertrophy');
    setTitle('');
    setDescription('');
    setDaysJson([
      {
        day_index: 1,
        title: 'Day 1: Main Session',
        exercises: [
          {
            order_index: 1,
            exercise_name: 'Competition Squat',
            is_main_quest: true,
            metric_type: 'RPE_PCT',
            target_sets: 4,
            target_reps: '5',
            target_intensity: '75% 1RM / RPE 7.5',
            coach_cue: '',
          },
        ],
      },
    ]);
  }

  function addDay() {
    setDaysJson((prev) => [
      ...prev,
      {
        day_index: prev.length + 1,
        title: `Day ${prev.length + 1}: Training Day`,
        exercises: [],
      },
    ]);
  }

  function addExercise(dayIdx: number) {
    setDaysJson((prev) =>
      prev.map((d, i) =>
        i === dayIdx
          ? {
              ...d,
              exercises: [
                ...d.exercises,
                {
                  order_index: d.exercises.length + 1,
                  exercise_name: 'New Exercise',
                  is_main_quest: false,
                  metric_type: classType === 'STRENGTH_POWER' ? 'RPE_PCT' : 'RIR',
                  target_sets: 3,
                  target_reps: '10',
                  target_intensity: classType === 'STRENGTH_POWER' ? 'RPE 7.5' : 'RIR 2',
                  coach_cue: '',
                },
              ],
            }
          : d
      )
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const payload = {
        class_type: classType,
        phase_name: phaseName,
        title: title.trim(),
        description: description.trim() || null,
        days_per_week: Math.min(6, Math.max(2, daysJson.length || 4)),
        template_days_json: daysJson as unknown as Database['public']['Tables']['program_templates']['Insert']['template_days_json'],
        created_by: coachId,
      };

      if (editing) {
        const { error } = await supabase
          .from('program_templates')
          .update(payload)
          .eq('id', editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('program_templates').insert(payload);
        if (error) throw error;
      }

      pushToast({
        title: '[THÔNG BÁO HỆ THỐNG]',
        message: 'Đã lưu Template giáo án vào thư viện.',
        tone: 'quest',
      });
      setEditing(null);
      setCreating(false);
      router.refresh();
    } catch (err: unknown) {
      pushToast({
        title: '[CẢNH BÁO]',
        message: err instanceof Error ? err.message : 'Lỗi khi lưu template',
        tone: 'warning',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(['ALL', 'FITNESS', 'STRENGTH_POWER', 'HYBRID'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setFilterClass(c)}
              className={`rounded-lg border px-3 py-1.5 font-hud text-xs font-semibold uppercase ${
                filterClass === c
                  ? 'border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]'
                  : 'border-slate-700 bg-[#091122] text-slate-300'
              }`}
            >
              {c === 'ALL' ? 'Tất cả Class' : c}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="sys-glow-btn inline-flex min-h-10 items-center gap-1.5 rounded-lg px-4 font-hud text-xs font-bold uppercase text-[#00E5FF]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tạo Template Mới
        </button>
      </div>

      {(editing || creating) && (
        <SystemPanel>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h2 className="font-hud text-base font-bold text-[#00E5FF]">
                {editing ? `CHỈNH SỬA: ${editing.title}` : 'TẠO TEMPLATE MỚI'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setCreating(false);
                }}
                className="text-xs text-slate-400 hover:text-white"
              >
                Đóng
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div>
                <label className="text-xs text-slate-300">Class</label>
                <select
                  value={classType}
                  onChange={(e) => {
                    const nextClass = e.target.value as ClassType;
                    setClassType(nextClass);
                    setPhaseName(getPhasesForClass(nextClass)[0]);
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-[#04070F] px-3 py-2 text-sm text-white"
                >
                  <option value="FITNESS">FITNESS</option>
                  <option value="STRENGTH_POWER">STRENGTH_POWER</option>
                  <option value="HYBRID">HYBRID</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-300">Phase</label>
                <select
                  value={phaseName}
                  onChange={(e) => setPhaseName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-[#04070F] px-3 py-2 text-sm text-white"
                >
                  {getPhasesForClass(classType).map((ph) => (
                    <option key={ph} value={ph}>
                      {ph}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-300">Tên Template</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: SBD Strength 4-Day"
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-[#04070F] px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-300">Mô tả ngắn</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#04070F] px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="space-y-3">
              <datalist id="the18-exercise-catalog">
                {getExercisesForClass(classType).map((entry) => (
                  <option
                    key={entry.name}
                    value={entry.name}
                    label={`${entry.effort_tier} · ${entry.muscle_group} · RP ${entry.rp_mev_sets}–${entry.rp_mrv_sets} sets`}
                  />
                ))}
              </datalist>
              <div className="flex items-center justify-between">
                <span className="font-hud text-xs font-bold uppercase text-slate-300">
                  Cấu trúc buổi tập ({daysJson.length} ngày)
                </span>
                <button
                  type="button"
                  onClick={addDay}
                  className="rounded border border-slate-700 px-2.5 py-1 text-xs text-[#00E5FF] hover:border-[#00E5FF]"
                >
                  + Thêm Ngày
                </button>
              </div>

              {daysJson.map((day, dIdx) => (
                <div
                  key={dIdx}
                  className="rounded-lg border border-slate-800 bg-[#04070F]/80 p-3 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      value={day.title}
                      onChange={(e) =>
                        setDaysJson((prev) =>
                          prev.map((d, i) => (i === dIdx ? { ...d, title: e.target.value } : d))
                        )
                      }
                      className="flex-1 rounded border border-slate-700 bg-[#091122] px-2.5 py-1.5 text-sm font-semibold text-white"
                    />
                    <button
                      type="button"
                      onClick={() => addExercise(dIdx)}
                      className="rounded border border-[#00E5FF]/50 px-2.5 py-1.5 text-xs text-[#00E5FF]"
                    >
                      + Bài tập
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDaysJson((prev) => prev.filter((_, i) => i !== dIdx))
                      }
                      aria-label="Xóa ngày"
                      className="rounded p-1.5 text-red-400 hover:bg-red-500/10"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  {day.exercises.map((ex, eIdx) => (
                    <div
                      key={eIdx}
                      className="grid grid-cols-1 gap-2 rounded border border-slate-800/80 bg-[#091122]/60 p-2 md:grid-cols-12"
                    >
                      <input
                        list="the18-exercise-catalog"
                        value={ex.exercise_name}
                        onChange={(e) => {
                          const nextName = e.target.value;
                          const matched = findExerciseByName(nextName);
                          setDaysJson((prev) =>
                            prev.map((d, i) =>
                              i === dIdx
                                ? {
                                    ...d,
                                    exercises: d.exercises.map((item, j) =>
                                      j === eIdx
                                        ? {
                                            ...item,
                                            exercise_name: nextName,
                                            ...(matched
                                              ? {
                                                  metric_type: matched.default_metric,
                                                  is_main_quest:
                                                    matched.is_big3 || matched.effort_tier === 'ME',
                                                  coach_cue: item.coach_cue || matched.coach_cue,
                                                }
                                              : {}),
                                          }
                                        : item
                                    ),
                                  }
                                : d
                            )
                          );
                        }}
                        placeholder="Chọn từ thư viện 32 bài hoặc nhập tên"
                        className="rounded border border-slate-700 bg-[#04070F] px-2 py-1 text-xs text-white md:col-span-3"
                      />
                      <select
                        value={ex.is_main_quest ? 'main' : 'side'}
                        onChange={(e) =>
                          setDaysJson((prev) =>
                            prev.map((d, i) =>
                              i === dIdx
                                ? {
                                    ...d,
                                    exercises: d.exercises.map((item, j) =>
                                      j === eIdx
                                        ? { ...item, is_main_quest: e.target.value === 'main' }
                                        : item
                                    ),
                                  }
                                : d
                            )
                          )
                        }
                        className="sys-input rounded px-2 py-1 text-xs md:col-span-2"
                      >
                        <option value="main">Bài chính</option>
                        <option value="side">Bài bổ trợ</option>
                      </select>
                      <select
                        value={ex.metric_type}
                        onChange={(e) =>
                          setDaysJson((prev) =>
                            prev.map((d, i) =>
                              i === dIdx
                                ? {
                                    ...d,
                                    exercises: d.exercises.map((item, j) =>
                                      j === eIdx
                                        ? { ...item, metric_type: e.target.value as MetricType }
                                        : item
                                    ),
                                  }
                                : d
                            )
                          )
                        }
                        className="rounded border border-slate-700 bg-[#04070F] px-2 py-1 text-xs text-white md:col-span-2"
                      >
                        <option value="RIR">RIR</option>
                        <option value="RPE_PCT">RPE / %1RM</option>
                      </select>
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={ex.target_sets}
                        onChange={(e) =>
                          setDaysJson((prev) =>
                            prev.map((d, i) =>
                              i === dIdx
                                ? {
                                    ...d,
                                    exercises: d.exercises.map((item, j) =>
                                      j === eIdx
                                        ? { ...item, target_sets: Number(e.target.value) || 3 }
                                        : item
                                    ),
                                  }
                                : d
                            )
                          )
                        }
                        className="tabular-nums rounded border border-slate-700 bg-[#04070F] px-2 py-1 text-xs text-white md:col-span-1"
                      />
                      <input
                        value={ex.target_reps}
                        onChange={(e) =>
                          setDaysJson((prev) =>
                            prev.map((d, i) =>
                              i === dIdx
                                ? {
                                    ...d,
                                    exercises: d.exercises.map((item, j) =>
                                      j === eIdx ? { ...item, target_reps: e.target.value } : item
                                    ),
                                  }
                                : d
                            )
                          )
                        }
                        placeholder="Reps"
                        className="rounded border border-slate-700 bg-[#04070F] px-2 py-1 text-xs text-white md:col-span-1"
                      />
                      <input
                        value={ex.target_intensity ?? ''}
                        onChange={(e) =>
                          setDaysJson((prev) =>
                            prev.map((d, i) =>
                              i === dIdx
                                ? {
                                    ...d,
                                    exercises: d.exercises.map((item, j) =>
                                      j === eIdx
                                        ? { ...item, target_intensity: e.target.value }
                                        : item
                                    ),
                                  }
                                : d
                            )
                          )
                        }
                        placeholder="RIR 2 / RPE 8"
                        className="rounded border border-slate-700 bg-[#04070F] px-2 py-1 text-xs text-white md:col-span-2"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDaysJson((prev) =>
                            prev.map((d, i) =>
                              i === dIdx
                                ? { ...d, exercises: d.exercises.filter((_, j) => j !== eIdx) }
                                : d
                            )
                          )
                        }
                        aria-label="Xóa bài tập"
                        className="inline-flex items-center justify-center rounded text-red-400 hover:bg-red-500/10 md:col-span-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="sys-glow-btn inline-flex min-h-11 items-center gap-2 rounded-lg px-5 font-hud text-xs font-bold uppercase text-[#00E5FF]"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {saving ? 'Đang lưu...' : 'Lưu Template'}
            </button>
          </form>
        </SystemPanel>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visibleTemplates.map((tpl) => {
          const days = Array.isArray(tpl.template_days_json)
            ? (tpl.template_days_json as unknown as TemplateDayItem[])
            : [];
          return (
            <SystemPanel key={tpl.id} className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <ClassBadge classType={tpl.class_type} />
                  <span className="rounded bg-slate-800 px-2 py-0.5 font-hud text-[11px] font-semibold text-blue-300">
                    {tpl.phase_name}
                  </span>
                </div>
                <h2 className="mt-2 font-hud text-base font-bold text-white">{tpl.title}</h2>
                {tpl.description && (
                  <p className="mt-1 text-xs text-slate-400">{tpl.description}</p>
                )}
                <ul className="mt-3 space-y-1 border-t border-slate-800/80 pt-2 text-xs text-slate-300">
                  {days.map((d) => (
                    <li key={d.day_index} className="flex justify-between">
                      <span className="truncate">{d.title}</span>
                      <span className="tabular-nums text-slate-500">
                        {d.exercises.length} bài
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => openEdit(tpl)}
                className="mt-4 min-h-10 w-full rounded-lg border border-slate-700 bg-[#04070F]/80 font-hud text-xs font-bold uppercase text-[#00E5FF] hover:border-[#00E5FF]"
              >
                Chỉnh sửa Template
              </button>
            </SystemPanel>
          );
        })}
      </div>
    </div>
  );
}
