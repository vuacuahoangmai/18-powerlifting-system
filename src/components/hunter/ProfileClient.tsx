'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeftRight,
  Check,
  Crown,
  Eye,
  EyeOff,
  Gamepad2,
  Moon,
  Palette,
  Save,
  ShieldCheck,
  Sun,
  Zap,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useSystemToast } from '@/components/system-ui/SystemToastProvider';
import { THEME_OPTIONS, useTheme } from '@/components/system-ui/ThemeProvider';
import { getSystemTerms } from '@/lib/copy/system-copy';
import { CLASS_METADATA } from '@/lib/engine/macro-skeleton';
import {
  HelpToggletip,
  SystemHeaderTag,
  SystemPanel,
} from '@/components/system-ui/SystemPrimitives';
import type { ClassType } from '@/lib/types/domain';
import type { Database } from '@/lib/types/supabase';

const PLAN_OPTIONS = [
  {
    id: 'system_monthly',
    name: 'The 18 System • Gói Tháng',
    price: '600.000đ / tháng',
    summary: 'Toàn quyền 3 nhánh Fitness / Hybrid / Strength, thuật toán tăng tiến & RPG HUD.',
  },
  {
    id: 'system_yearly',
    name: 'The 18 System • Gói Năm',
    price: '5.500.000đ / năm',
    summary: 'Tiết kiệm ~24%, khóa lộ trình 16 tuần liên tục & chuyển nhánh không giới hạn.',
  },
  {
    id: 'coaching_1on1',
    name: '1:1 Coaching (16 Tuần)',
    price: '6.500.000đ / 16 tuần',
    summary: 'Kèm 1:1 trực tiếp cùng Coach, chấm kỹ thuật video & tinh chỉnh giáo án hằng tuần.',
  },
] as const;

const TRACK_ORDER: ClassType[] = ['FITNESS', 'HYBRID', 'STRENGTH_POWER'];

type ProfileRow = Database['public']['Tables']['profiles']['Row'];
type XpRow = Database['public']['Tables']['xp_ledger']['Row'];

export function ProfileClient({
  profile,
  recentXp,
}: {
  profile: ProfileRow;
  recentXp: XpRow[];
}) {
  const router = useRouter();
  const { pushToast } = useSystemToast();
  const { theme, setTheme, rpgMode, setRpgMode } = useTheme();
  const terms = getSystemTerms(rpgMode);

  const [fullName, setFullName] = useState(profile.full_name);
  const [focusLabel, setFocusLabel] = useState(profile.focus_measurement_label || 'Vòng eo');
  const [isPublic, setIsPublic] = useState(profile.is_leaderboard_public);
  const [activeTrack, setActiveTrack] = useState<ClassType>(
    (profile.class_type as ClassType) || 'FITNESS'
  );
  const [switchingTrack, setSwitchingTrack] = useState<ClassType | null>(null);
  const [saving, setSaving] = useState(false);

  const rawProfile = profile as unknown as Record<string, unknown>;
  const currentPlanId =
    typeof rawProfile.plan_tier === 'string' ? rawProfile.plan_tier : 'system_monthly';
  const currentPlan =
    PLAN_OPTIONS.find((p) => p.id === currentPlanId) ?? PLAN_OPTIONS[0];
  const planExpiresAt =
    typeof rawProfile.plan_expires_at === 'string' ? rawProfile.plan_expires_at : null;

  const anonCode = `${terms.memberAnonPrefix}${profile.id.replace(/-/g, '').slice(0, 4).toUpperCase()}`;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: fullName.trim() || profile.full_name,
          focus_measurement_label: focusLabel.trim() || 'Vòng eo',
          is_leaderboard_public: isPublic,
        })
        .eq('id', profile.id);

      if (error) throw error;
      pushToast({
        title: '[CẬP NHẬT THÀNH CÔNG]',
        message: 'Đã lưu thông tin hồ sơ & quyền riêng tư.',
        tone: 'quest',
      });
      router.refresh();
    } catch (err: unknown) {
      pushToast({
        title: '[LƯU Ý]',
        message: err instanceof Error ? err.message : 'Lỗi cập nhật hồ sơ',
        tone: 'warning',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleRpg(next: boolean) {
    await setRpgMode(next, { syncProfile: true });
    pushToast({
      title: next ? '[ĐÃ BẬT CHẾ ĐỘ RPG]' : '[ĐÃ TẮT CHẾ ĐỘ RPG]',
      message: next
        ? 'Giao diện sử dụng thuật ngữ RPG (Hunter, Thức Tỉnh, Quest, Monarch).'
        : 'Giao diện sử dụng ngôn ngữ trực quan, chuyên nghiệp cho đại chúng.',
      tone: 'info',
    });
    router.refresh();
  }

  async function handleSwitchTrack(nextTrack: ClassType) {
    if (nextTrack === activeTrack || switchingTrack) return;
    setSwitchingTrack(nextTrack);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('profiles')
        .update({ class_type: nextTrack })
        .eq('id', profile.id);

      if (error) throw error;
      setActiveTrack(nextTrack);
      const meta = CLASS_METADATA[nextTrack];
      pushToast({
        title: '[ĐÃ CHUYỂN NHÁNH THÀNH CÔNG]',
        message: `Đang áp dụng ${meta.codename} (${meta.philosophy}). Toàn bộ lịch sử PRs, EXP, Chuỗi ngày & Vàng được giữ nguyên 100%.`,
        tone: 'quest',
      });
      router.refresh();
    } catch (err: unknown) {
      pushToast({
        title: '[KHÔNG THỂ CHUYỂN NHÁNH]',
        message: err instanceof Error ? err.message : 'Lỗi cập nhật nhánh tập luyện',
        tone: 'warning',
      });
    } finally {
      setSwitchingTrack(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Theme, RPG Mode, & Identity Settings */}
        <div className="space-y-5 lg:col-span-6">
          {/* Quick Theme Switcher */}
          <SystemPanel>
            <div className="flex items-center justify-between gap-2 border-b border-[var(--sys-border)] pb-2.5">
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-[var(--sys-accent)]" aria-hidden="true" />
                <h2 className="font-hud text-base font-bold text-[var(--sys-text-strong)]">
                  Giao diện hiển thị (Theme)
                </h2>
                <HelpToggletip
                  label="Tùy chỉnh giao diện"
                  content="Mặc định là Tối hiệu suất (Miami Vice / Dark HUD) tối ưu ánh sáng phòng gym. Bạn có thể chuyển sang Sáng gọn gàng bất cứ lúc nào."
                />
              </div>
            </div>

            {/* Quick 2-pill toggle */}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={async () => {
                  await setTheme('system_light', { syncProfile: true });
                  pushToast({
                    title: '[GIAO DIỆN ĐÃ ĐỔI]',
                    message: 'Đang dùng Sáng gọn gàng.',
                    tone: 'info',
                  });
                }}
                className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 font-hud text-sm font-bold transition ${
                  theme === 'system_light'
                    ? 'border-[var(--sys-accent)] bg-[var(--sys-accent-soft)] text-[var(--sys-accent)]'
                    : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)] text-[var(--sys-text)]'
                }`}
              >
                <Sun className="h-4 w-4" aria-hidden="true" />
                Sáng gọn gàng
              </button>
              <button
                type="button"
                onClick={async () => {
                  await setTheme('miami_vice', { syncProfile: true });
                  pushToast({
                    title: '[GIAO DIỆN ĐÃ ĐỔI]',
                    message: 'Đang dùng Tối hiệu suất.',
                    tone: 'info',
                  });
                }}
                className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 font-hud text-sm font-bold transition ${
                  theme !== 'system_light'
                    ? 'border-[var(--sys-accent)] bg-[var(--sys-accent-soft)] text-[var(--sys-accent)]'
                    : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)] text-[var(--sys-text)]'
                }`}
              >
                <Moon className="h-4 w-4" aria-hidden="true" />
                Tối hiệu suất
              </button>
            </div>

            {/* Full 3 presets */}
            <div className="mt-3 space-y-2" role="radiogroup" aria-label="Bảng màu chi tiết">
              {THEME_OPTIONS.map((opt) => {
                const selected = theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={async () => {
                      await setTheme(opt.id, { syncProfile: true });
                      pushToast({
                        title: '[GIAO DIỆN ĐÃ ĐỔI]',
                        message: `Đang sử dụng ${opt.label}.`,
                        tone: 'info',
                      });
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                      selected
                        ? 'border-[var(--sys-accent)] bg-[var(--sys-accent-soft)]'
                        : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)] hover:border-[var(--sys-border-strong)]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-hud text-sm font-bold text-[var(--sys-text-strong)]">
                          {opt.label}
                        </span>
                        {selected && (
                          <Check className="h-4 w-4 text-[var(--sys-accent)]" aria-hidden="true" />
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--sys-text-muted)]">{opt.subtitle}</p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1" aria-hidden="true">
                      {opt.swatches.map((hex) => (
                        <span
                          key={hex}
                          className="h-4 w-4 rounded-full border border-slate-400/40"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </SystemPanel>

          {/* Optional RPG Mode Toggle (Default OFF for mass-market) */}
          <SystemPanel>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Gamepad2 className="h-4 w-4 text-[var(--sys-accent-2)]" aria-hidden="true" />
                  <h2 className="font-hud text-base font-bold text-[var(--sys-text-strong)]">
                    Chế độ RPG (Game hóa)
                  </h2>
                  <HelpToggletip
                    label="Chế độ RPG"
                    content="Mặc định TẮT để hiển thị ngôn ngữ phổ thông, dễ tiếp cận (Thành viên, Bài tập chính, Cấp độ Kỷ luật). Bật lên nếu bạn yêu thích phong cách RPG game."
                  />
                </div>
                <p className="mt-1 text-xs text-[var(--sys-text-muted)]">
                  Đổi thuật ngữ hiển thị sang vibe Solo Leveling (Hunter, Thức Tỉnh, Quest, Monarch).
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={rpgMode}
                aria-label="Bật hoặc tắt Chế độ RPG"
                onClick={() => handleToggleRpg(!rpgMode)}
                className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition ${
                  rpgMode
                    ? 'border-[var(--sys-accent)] bg-[var(--sys-accent)]'
                    : 'border-[var(--sys-border-strong)] bg-[var(--sys-surface-muted)]'
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 rounded-full bg-white shadow transition-transform ${
                    rpgMode ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </SystemPanel>

          {/* Identity & Privacy */}
          <SystemPanel>
            <SystemHeaderTag
              label={`Hồ sơ ${terms.memberNoun} & Quyền riêng tư`}
              helpText={`Tên thật hiển thị trong hệ thống cá nhân và gửi Coach. Khi tắt hiển thị công khai, bảng xếp hạng sẽ ẩn tên bạn dưới dạng mã ${anonCode}.`}
            />
            <form onSubmit={handleSave} className="mt-3.5 space-y-3.5">
              <div>
                <label htmlFor="prof-name" className="text-xs font-semibold text-[var(--sys-text)]">
                  Họ và Tên
                </label>
                <input
                  id="prof-name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="sys-input mt-1 w-full rounded-lg px-3 py-2.5"
                />
              </div>

              {(activeTrack === 'FITNESS' || activeTrack === 'HYBRID') && (
                <div>
                  <label htmlFor="prof-focus-label" className="text-xs font-semibold text-[var(--sys-text)]">
                    Tên vòng đo trọng tâm
                  </label>
                  <input
                    id="prof-focus-label"
                    value={focusLabel}
                    onChange={(e) => setFocusLabel(e.target.value)}
                    placeholder="Ví dụ: Vòng eo / Vòng đùi / Vai"
                    className="sys-input mt-1 w-full rounded-lg px-3 py-2.5"
                  />
                </div>
              )}

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--sys-border)] bg-[var(--sys-surface-muted)] p-3.5">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[var(--sys-accent)]"
                />
                <div className="text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-[var(--sys-text-strong)]">
                    {isPublic ? (
                      <Eye className="h-3.5 w-3.5 text-[var(--sys-green)]" aria-hidden="true" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5 text-[var(--sys-amber)]" aria-hidden="true" />
                    )}
                    Hiển thị tên thật trên Bảng Xếp Hạng
                  </div>
                  <p className="mt-0.5 text-[var(--sys-text-muted)]">
                    Nếu tắt, thành viên khác sẽ chỉ thấy mã ẩn danh <strong>{anonCode}</strong>.
                  </p>
                </div>
              </label>

              <button
                type="submit"
                disabled={saving}
                className="sys-glow-btn flex min-h-11 w-full items-center justify-center gap-2 rounded-lg font-hud text-sm font-bold"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                {saving ? 'Đang lưu...' : 'Lưu thông tin'}
              </button>
            </form>
          </SystemPanel>
        </div>

        {/* Right: Subscription, Seamless Track Switching & EXP Ledger */}
        <div className="space-y-5 lg:col-span-6">
          {/* Subscription & Seamless Track Switching */}
          <SystemPanel>
            <div className="flex items-center justify-between gap-2 border-b border-[var(--sys-border)] pb-2.5">
              <div className="flex items-center gap-2">
                <Crown className="h-4 w-4 text-[var(--sys-amber)]" aria-hidden="true" />
                <h2 className="font-hud text-base font-bold text-[var(--sys-text-strong)]">
                  Gói thành viên &amp; Chuyển nhánh
                </h2>
                <HelpToggletip
                  label="Chuyển nhánh giữ nguyên lịch sử"
                  content="Bạn có thể đổi giữa 3 nhánh Fitness (RP), Hybrid (Powerbuilding) và Strength & Power (Westside × RTS) bất cứ lúc nào. Toàn bộ PRs, cân nặng, EXP, Chuỗi ngày và Vàng đều được bảo toàn 100%."
                />
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sys-green)]/40 bg-[var(--sys-green)]/10 px-2.5 py-0.5 font-hud text-[11px] font-bold text-[var(--sys-green)]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Đang hoạt động
              </span>
            </div>

            {/* Active Plan Summary */}
            <div className="mt-3 rounded-xl border border-[var(--sys-border-strong)] bg-[var(--sys-accent-soft)] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-hud text-sm font-bold text-[var(--sys-text-strong)]">
                    {currentPlan.name}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--sys-text-muted)]">
                    {currentPlan.summary}
                  </p>
                </div>
                <span className="font-hud text-xs font-extrabold text-[var(--sys-accent)]">
                  {currentPlan.price}
                </span>
              </div>
              <p className="mt-2 border-t border-[var(--sys-border)]/60 pt-2 text-[11px] text-[var(--sys-text-muted)]">
                {planExpiresAt
                  ? `Hạn gói: ${new Date(planExpiresAt).toLocaleDateString('vi-VN')}`
                  : 'Trạng thái: Tài khoản kích hoạt chính thức • Liên hệ Coach để gia hạn hoặc nâng cấp 1:1 Coaching (6.500.000đ / 16 tuần).'}
              </p>
            </div>

            {/* Seamless Track Switcher */}
            <div className="mt-4">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-hud text-xs font-bold uppercase tracking-wider text-[var(--sys-text)]">
                  <ArrowLeftRight className="h-3.5 w-3.5 text-[var(--sys-accent)]" aria-hidden="true" />
                  Chuyển nhánh tập luyện (Giữ 100% lịch sử)
                </span>
                <span className="text-[11px] text-[var(--sys-text-muted)]">
                  Đang chọn: <strong className="text-[var(--sys-text-strong)]">{CLASS_METADATA[activeTrack].codename}</strong>
                </span>
              </div>

              <div className="mt-2.5 space-y-2" role="radiogroup" aria-label="Chọn nhánh tập luyện">
                {TRACK_ORDER.map((trackId) => {
                  const meta = CLASS_METADATA[trackId];
                  const isSelected = activeTrack === trackId;
                  const isBusy = switchingTrack === trackId;

                  return (
                    <button
                      key={trackId}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={Boolean(switchingTrack)}
                      onClick={() => handleSwitchTrack(trackId)}
                      className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3 text-left transition ${
                        isSelected
                          ? 'border-[var(--sys-accent)] bg-[var(--sys-accent-soft)]'
                          : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)] hover:border-[var(--sys-border-strong)]'
                      } ${switchingTrack && !isBusy ? 'opacity-60' : ''}`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: meta.accentHex }}
                            aria-hidden="true"
                          />
                          <span className="font-hud text-sm font-bold text-[var(--sys-text-strong)]">
                            {meta.codename}
                          </span>
                          <span className="rounded bg-[var(--sys-surface)] px-1.5 py-0.5 font-hud text-[10px] font-bold text-[var(--sys-text-muted)]">
                            {meta.name}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-medium text-[var(--sys-accent)]">
                          {meta.philosophy}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--sys-text-muted)]">
                          {meta.tagline}
                        </p>
                      </div>

                      <div className="shrink-0 pt-0.5">
                        {isSelected ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--sys-accent)] px-2 py-0.5 font-hud text-[11px] font-bold text-slate-950">
                            <Check className="h-3 w-3" aria-hidden="true" />
                            Đang tập
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-lg border border-[var(--sys-border-strong)] px-2.5 py-1 font-hud text-[11px] font-bold text-[var(--sys-text)]">
                            {isBusy ? 'Đang đổi...' : 'Chuyển sang'}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </SystemPanel>

          <SystemPanel>
            <SystemHeaderTag
              label="Nhật ký EXP & Hệ số Kỷ luật"
              rightText={`Kỷ luật: ${Math.round(Number(profile.discipline_rate))}%`}
              helpText="Mọi EXP kiếm được từ Quỹ 1.000 EXP/tuần đều hiển thị rõ: EXP gốc × Hệ số Kỷ luật (%) = EXP thực nhận."
            />
            {recentXp.length === 0 ? (
              <p className="py-6 text-center text-sm text-[var(--sys-text-muted)]">
                Chưa có biến động EXP.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {recentXp.map((x) => {
                  const base = x.base_xp || x.xp_delta;
                  const mult = Math.round(Number(x.discipline_multiplier ?? 100));
                  const finalXp = x.final_xp ?? x.xp_delta;

                  return (
                    <li
                      key={x.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[var(--sys-border)] bg-[var(--sys-surface-muted)] px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[var(--sys-text-strong)]">
                          {x.description}
                        </p>
                        <p className="tabular-nums mt-0.5 text-[11px] text-[var(--sys-text-muted)]">
                          {base} gốc × {mult}% Kỷ luật •{' '}
                          {new Date(x.created_at).toLocaleString('vi-VN')}
                        </p>
                      </div>
                      <span className="tabular-nums inline-flex shrink-0 items-center gap-0.5 font-hud text-sm font-bold text-[var(--sys-green)]">
                        <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                        {finalXp > 0 ? `+${finalXp}` : finalXp} EXP
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </SystemPanel>
        </div>
      </div>
    </div>
  );
}
