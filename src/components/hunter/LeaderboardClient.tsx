'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Award, CalendarClock, CheckCircle2, Flame, Lock, Trophy } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useSystemToast } from '@/components/system-ui/SystemToastProvider';
import { useTheme } from '@/components/system-ui/ThemeProvider';
import { getSystemTerms } from '@/lib/copy/system-copy';
import {
  ClassBadge,
  SystemHeaderTag,
  SystemPanel,
} from '@/components/system-ui/SystemPrimitives';
import type { LeaderboardRow } from '@/lib/types/domain';
import type { Database } from '@/lib/types/supabase';

type TitleRow = Database['public']['Tables']['titles']['Row'];

export function LeaderboardClient({
  monthLabel,
  rows,
  allTitles,
  unlockedTitleIds,
  activeTitle,
  isPublic,
}: {
  monthLabel: string;
  rows: LeaderboardRow[];
  allTitles: TitleRow[];
  unlockedTitleIds: string[];
  activeTitle: string | null;
  isPublic: boolean;
}) {
  const router = useRouter();
  const { pushToast } = useSystemToast();
  const { rpgMode } = useTheme();
  const terms = getSystemTerms(rpgMode);
  const [equipping, setEquipping] = useState<string | null>(null);

  const unlockedSet = new Set(unlockedTitleIds);

  async function handleEquipTitle(titleName: string) {
    setEquipping(titleName);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('profiles')
        .update({ active_title: titleName })
        .eq('id', user.id);

      if (error) throw error;
      pushToast({
        title: '[ĐÃ CẬP NHẬT DANH HIỆU]',
        message: `Đang hiển thị "${titleName}" trên hồ sơ của bạn.`,
        tone: 'quest',
      });
      router.refresh();
    } catch (err: unknown) {
      pushToast({
        title: '[LƯU Ý]',
        message: err instanceof Error ? err.message : 'Không thể đổi danh hiệu',
        tone: 'warning',
      });
    } finally {
      setEquipping(null);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Ranking Column */}
      <div className="lg:col-span-7">
        <SystemPanel>
          <SystemHeaderTag
            label={`Bảng xếp hạng Tháng ${monthLabel}`}
            rightText={`${rows.length} ${terms.memberNoun.toLowerCase()}`}
            helpText="Xếp hạng theo tổng điểm EXP bạn tích lũy trong tháng này (Quỹ 1.000 EXP gốc/tuần × Hệ số Kỷ luật). Mùa giải tự động bắt đầu lại vào ngày 1 hàng tháng (GMT+7)."
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--sys-border)] bg-[var(--sys-surface-muted)] px-3 py-2 text-xs">
            <span className="text-[var(--sys-text-muted)]">
              Hiển thị của bạn:{' '}
              <strong className={isPublic ? 'text-[var(--sys-green)]' : 'text-[var(--sys-amber)]'}>
                {isPublic ? 'Công khai tên thật' : `Ẩn danh (${terms.memberAnonPrefix}XXXX)`}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--sys-accent)]">
              <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
              Reset ngày 1 hàng tháng
            </span>
          </div>

          {rows.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--sys-text-muted)]">
              Chưa có thành viên nào phát sinh EXP trong tháng {monthLabel}.
            </p>
          ) : (
            <ol className="mt-3 space-y-2">
              {rows.map((r) => {
                const rankPos = Number(r.rank_position);
                const isTop3 = rankPos <= 3;
                return (
                  <li
                    key={`${rankPos}-${r.display_name}`}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${
                      r.is_self
                        ? 'border-[var(--sys-accent)] bg-[var(--sys-accent-soft)]'
                        : isTop3
                          ? 'border-[var(--sys-amber)]/45 bg-[var(--sys-surface-muted)]'
                          : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)]/75'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`tabular-nums inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-hud text-sm font-extrabold ${
                          rankPos === 1
                            ? 'bg-amber-500/20 text-[var(--sys-amber)]'
                            : rankPos === 2
                              ? 'bg-[var(--sys-accent-soft)] text-[var(--sys-accent)]'
                              : rankPos === 3
                                ? 'bg-[var(--sys-accent2-soft)] text-[var(--sys-accent-2)]'
                                : 'bg-[var(--sys-surface)] text-[var(--sys-text-muted)]'
                        }`}
                      >
                        #{rankPos}
                      </span>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate font-hud text-base font-bold text-[var(--sys-text-strong)]">
                            {r.display_name}
                          </span>
                          {r.is_self && (
                            <span className="rounded bg-[var(--sys-accent)] px-1.5 py-0.5 font-hud text-[10px] font-extrabold text-white">
                              BẠN
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                          <ClassBadge classType={r.class_type} />
                          <span className="tabular-nums text-xs text-[var(--sys-text-muted)]">
                            {rpgMode
                              ? `Rank ${r.current_rank} • Lv.${r.current_level}`
                              : `Kỷ luật ${r.current_rank} • Cấp ${r.current_level}`}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-xs font-medium text-[var(--sys-accent-2)]">
                            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                            {r.streak_weeks} ngày
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="tabular-nums shrink-0 text-right">
                      <div className="font-hud text-lg font-extrabold text-[var(--sys-accent)]">
                        {r.month_xp.toLocaleString('vi-VN')} EXP
                      </div>
                      <div className="text-[11px] text-[var(--sys-text-muted)]">Tháng {monthLabel}</div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </SystemPanel>
      </div>

      {/* Achievements / Titles Column */}
      <div className="lg:col-span-5">
        <SystemPanel>
          <SystemHeaderTag
            label={rpgMode ? 'Danh hiệu Hệ Thống' : 'Cột mốc & Thành tựu'}
            rightText={`${unlockedTitleIds.length}/${allTitles.length} đã đạt`}
            helpText="Duy trì thói quen tập luyện và check-in đều đặn để mở khóa các cột mốc thành tích cá nhân."
          />
          <div className="mt-3 space-y-2.5">
            {allTitles.map((t) => {
              const unlocked = unlockedSet.has(t.id);
              const equipped = activeTitle === t.name;
              return (
                <div
                  key={t.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                    unlocked
                      ? 'border-[var(--sys-border-strong)] bg-[var(--sys-surface-muted)]'
                      : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)]/45 opacity-65'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {unlocked ? (
                        <Trophy
                          className="h-4 w-4 shrink-0"
                          style={{ color: t.badge_color }}
                          aria-hidden="true"
                        />
                      ) : (
                        <Lock className="h-4 w-4 shrink-0 text-[var(--sys-text-muted)]" aria-hidden="true" />
                      )}
                      <h2 className="font-hud text-base font-bold text-[var(--sys-text-strong)]">
                        {t.name}
                      </h2>
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--sys-text-muted)]">{t.description}</p>
                  </div>

                  {unlocked && (
                    <button
                      type="button"
                      disabled={equipped || equipping === t.name}
                      onClick={() => handleEquipTitle(t.name)}
                      className={`min-h-10 shrink-0 rounded-lg border px-3 font-hud text-xs font-bold ${
                        equipped
                          ? 'border-[var(--sys-green)] bg-emerald-500/15 text-[var(--sys-green)]'
                          : 'border-[var(--sys-border-strong)] bg-[var(--sys-accent-soft)] text-[var(--sys-accent)]'
                      }`}
                    >
                      {equipped ? (
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Đang chọn
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          <Award className="h-3.5 w-3.5" /> Hiển thị
                        </span>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </SystemPanel>
      </div>
    </div>
  );
}
