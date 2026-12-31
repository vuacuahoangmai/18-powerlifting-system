'use client';

import React, { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { Check, Copy, Download, Flame, Shield, Trophy } from 'lucide-react';
import { useSystemToast } from '@/components/system-ui/SystemToastProvider';
import { useTheme } from '@/components/system-ui/ThemeProvider';
import { BRAND_NAME, PLATFORM_NAME, getSystemTerms } from '@/lib/copy/system-copy';
import { RANK_META } from '@/lib/engine/gamification-engine';
import type { RankCode } from '@/lib/types/domain';

export interface AchievementCardData {
  monthLabel: string;
  fullName: string;
  classLabel: string;
  level: number;
  rank: RankCode;
  activeTitle: string | null;
  rankPosition: number;
  totalHunters: number;
  workoutsDone: number;
  workoutsTotal: number;
  disciplineRate: number;
  startBw: number | null;
  currentBw: number | null;
  avgVit: number | null;
  prCount: number;
  streakDays: number;
  highlightText: string;
}

export function AchievementCardClient({ data }: { data: AchievementCardData }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const { pushToast } = useSystemToast();
  const { rpgMode } = useTheme();
  const terms = getSystemTerms(rpgMode);

  const [ratio, setRatio] = useState<'9:16' | '4:5'>('9:16');
  const [exporting, setExporting] = useState(false);
  const [copied, setCopied] = useState(false);

  const bwDelta =
    data.startBw !== null && data.currentBw !== null
      ? Math.round((data.currentBw - data.startBw) * 10) / 10
      : null;

  const rankMeta = RANK_META[data.rank] ?? RANK_META.E;

  function buildPlainZaloText(): string {
    const bwLine =
      data.currentBw !== null
        ? `${data.currentBw}kg (${bwDelta !== null ? `${bwDelta > 0 ? '+' : ''}${bwDelta}kg` : 'ổn định'})`
        : 'Chưa cập nhật';

    return [
      `[${BRAND_NAME.toUpperCase()} — BÁO CÁO THÀNH TÍCH THÁNG ${data.monthLabel}]`,
      `Nền tảng: ${PLATFORM_NAME}`,
      `${terms.memberNoun}: ${data.fullName} | Nhánh: ${data.classLabel}`,
      `${rpgMode ? `Lv.${data.level} | Rank ${data.rank}` : `Cấp ${data.level} | Cấp độ Kỷ luật ${data.rank}`}${data.activeTitle ? ` (${data.activeTitle})` : ''}`,
      `Xếp hạng tháng: #${data.rankPosition} / ${data.totalHunters}`,
      `--- CHỈ SỐ THÁNG ---`,
      `- Hệ số Kỷ luật: ${data.disciplineRate}% (${data.workoutsDone}/${data.workoutsTotal} buổi tập)`,
      `- Chuỗi ngày liên tiếp: ${data.streakDays} ngày`,
      `- Cân nặng: ${bwLine}`,
      `- Vitality Score TB: ${data.avgVit !== null ? `${data.avgVit}/100` : '--'}`,
      `- Kỷ lục PR đạt được: ${data.prCount}`,
      `- Điểm nhấn: ${data.highlightText}`,
    ].join('\n');
  }

  async function handleDownloadPng() {
    if (!cardRef.current) return;
    setExporting(true);
    try {
      const targetWidth = 1080;
      const renderedWidth = cardRef.current.offsetWidth || 360;
      const pixelRatio = targetWidth / renderedWidth;

      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio,
        backgroundColor: '#070612',
      });

      const link = document.createElement('a');
      link.download = `the18system-card-${data.monthLabel}-${ratio.replace(':', 'x')}.png`;
      link.href = dataUrl;
      link.click();

      pushToast({
        title: '[XUẤT ẢNH THÀNH CÔNG]',
        message: `Đã lưu ảnh ${PLATFORM_NAME} (${ratio === '9:16' ? '1080×1920' : '1080×1350'}).`,
        tone: 'quest',
      });
    } catch {
      pushToast({
        title: '[LƯU Ý]',
        message: 'Không thể xuất ảnh PNG. Vui lòng thử lại.',
        tone: 'warning',
      });
    } finally {
      setExporting(false);
    }
  }

  async function handleCopyZalo() {
    await navigator.clipboard.writeText(buildPlainZaloText());
    setCopied(true);
    pushToast({
      title: '[ĐÃ SAO CHÉP]',
      message: 'Đã copy báo cáo plain-text để dán gửi Coach trên Zalo.',
      tone: 'quest',
    });
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Controls Column */}
      <div className="space-y-4 lg:col-span-5">
        <div className="sys-panel rounded-xl p-4 sm:p-5 space-y-4">
          <h2 className="font-hud text-lg font-bold text-[var(--sys-text-strong)]">
            Tùy chọn xuất bản
          </h2>

          <div>
            <p className="text-xs font-semibold text-[var(--sys-text-muted)]">Tỉ lệ khung hình</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRatio('9:16')}
                className={`min-h-11 rounded-lg border px-3 font-hud text-sm font-bold ${
                  ratio === '9:16'
                    ? 'border-[var(--sys-accent)] bg-[var(--sys-accent-soft)] text-[var(--sys-accent)]'
                    : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)] text-[var(--sys-text-muted)]'
                }`}
              >
                Story 9:16 (1080×1920)
              </button>
              <button
                type="button"
                onClick={() => setRatio('4:5')}
                className={`min-h-11 rounded-lg border px-3 font-hud text-sm font-bold ${
                  ratio === '4:5'
                    ? 'border-[var(--sys-accent)] bg-[var(--sys-accent-soft)] text-[var(--sys-accent)]'
                    : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)] text-[var(--sys-text-muted)]'
                }`}
              >
                Feed 4:5 (1080×1350)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
            <button
              type="button"
              disabled={exporting}
              onClick={handleDownloadPng}
              className="sys-glow-btn inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 font-hud text-base font-bold"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              {exporting ? 'Đang tạo ảnh PNG...' : 'Tải ảnh PNG'}
            </button>

            <button
              type="button"
              onClick={handleCopyZalo}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[var(--sys-border-strong)] bg-[var(--sys-surface-muted)] px-4 font-hud text-base font-bold text-[var(--sys-text-strong)] hover:border-[var(--sys-accent)]"
            >
              {copied ? (
                <Check className="h-4 w-4 text-[var(--sys-green)]" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4 text-[var(--sys-accent)]" aria-hidden="true" />
              )}
              Copy báo cáo Zalo
            </button>
          </div>
        </div>
      </div>

      {/* Preview Card Column (High-impact dark social showcase export) */}
      <div className="flex justify-center lg:col-span-7">
        <div
          ref={cardRef}
          className={`relative flex w-full max-w-[380px] flex-col justify-between overflow-hidden rounded-2xl border border-[#00F0FF]/55 bg-[#070612] p-6 text-white shadow-2xl ${
            ratio === '9:16' ? 'aspect-[9/16]' : 'aspect-[4/5]'
          }`}
          style={{
            backgroundImage:
              'radial-gradient(circle at 15% 0%, rgba(0,240,255,0.22), transparent 52%), radial-gradient(circle at 95% 100%, rgba(255,42,133,0.22), transparent 50%), linear-gradient(rgba(0,240,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.035) 1px, transparent 1px)',
            backgroundSize: '100% 100%, 100% 100%, 30px 30px, 30px 30px',
          }}
        >
          {/* Top HUD */}
          <div>
            <div className="flex items-center justify-between border-b border-[#00F0FF]/30 pb-3">
              <span className="font-hud text-xs font-bold tracking-wider text-[#00F0FF]">
                BÁO CÁO THÁNG {data.monthLabel}
              </span>
              <span className="tabular-nums rounded-md border border-[#FF2A85]/50 bg-[#FF2A85]/15 px-2.5 py-0.5 font-hud text-xs font-extrabold text-[#FF2A85]">
                Hạng #{data.rankPosition}/{data.totalHunters}
              </span>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-400">
                  {terms.memberNoun.toUpperCase()}
                </p>
                <h2 className="truncate font-hud text-2xl font-extrabold text-white">
                  {data.fullName}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className="rounded border border-[#00F0FF]/45 bg-[#0F0D22] px-2 py-0.5 font-hud text-xs font-bold text-[#00F0FF]">
                    {data.classLabel}
                  </span>
                  <span className="tabular-nums font-hud text-xs font-bold text-slate-200">
                    {rpgMode ? `Lv.${data.level}` : `Cấp ${data.level}`}
                  </span>
                </div>
                {data.activeTitle && (
                  <p className="mt-1 font-hud text-xs font-semibold text-[#F59E0B]">
                    {data.activeTitle}
                  </p>
                )}
              </div>

              <div
                className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl border-2 bg-[#0F0D22]/90 font-hud"
                style={{
                  borderColor: rankMeta.color,
                  boxShadow: `0 0 22px ${rankMeta.glow}`,
                }}
              >
                <span className="text-[9px] text-slate-400">
                  {rpgMode ? 'RANK' : 'KỶ LUẬT'}
                </span>
                <span className="text-3xl leading-none font-extrabold" style={{ color: rankMeta.color }}>
                  {data.rank}
                </span>
              </div>
            </div>
          </div>

          {/* Middle Stats Grid */}
          <div className="my-auto space-y-2.5 py-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-[#00F0FF]/25 bg-[#0F0D22]/90 p-3">
                <p className="font-hud text-[11px] font-bold text-slate-400">KỶ LUẬT &amp; CHUỖI</p>
                <p className="tabular-nums mt-0.5 font-hud text-2xl font-extrabold text-[#22C55E]">
                  {data.disciplineRate}%
                </p>
                <p className="tabular-nums flex items-center gap-1 text-[11px] text-[#FF2A85] font-semibold">
                  <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                  {data.streakDays} ngày liên tiếp
                </p>
              </div>

              <div className="rounded-xl border border-[#00F0FF]/25 bg-[#0F0D22]/90 p-3">
                <p className="font-hud text-[11px] font-bold text-slate-400">VITALITY SCORE TB</p>
                <p className="tabular-nums mt-0.5 font-hud text-2xl font-extrabold text-[#00F0FF]">
                  {data.avgVit !== null ? data.avgVit : '--'}
                  <span className="text-xs font-normal text-slate-400">/100</span>
                </p>
                <p className="tabular-nums text-[11px] text-slate-400">
                  {data.workoutsDone}/{data.workoutsTotal} buổi tập
                </p>
              </div>

              <div className="rounded-xl border border-[#00F0FF]/25 bg-[#0F0D22]/90 p-3">
                <p className="font-hud text-[11px] font-bold text-slate-400">CÂN NẶNG (BW)</p>
                <p className="tabular-nums mt-0.5 font-hud text-2xl font-extrabold text-white">
                  {data.currentBw !== null ? `${data.currentBw}kg` : '--'}
                </p>
                <p className="tabular-nums text-[11px] text-slate-400">
                  {bwDelta !== null
                    ? `${bwDelta > 0 ? `+${bwDelta}` : bwDelta}kg chu kỳ`
                    : 'Theo dõi tuần'}
                </p>
              </div>

              <div className="rounded-xl border border-[#00F0FF]/25 bg-[#0F0D22]/90 p-3">
                <p className="font-hud text-[11px] font-bold text-slate-400">KỶ LỤC PR</p>
                <p className="tabular-nums mt-0.5 flex items-center gap-1.5 font-hud text-2xl font-extrabold text-[#F59E0B]">
                  <Trophy className="h-4 w-4" aria-hidden="true" />
                  {data.prCount} PRs
                </p>
                <p className="text-[11px] text-slate-400">Cột mốc chu kỳ</p>
              </div>
            </div>

            <div className="rounded-xl border border-[#FF2A85]/35 bg-[#0F0D22]/90 p-3">
              <p className="font-hud text-[11px] font-bold text-[#00F0FF]">
                ĐIỂM NHẤN CHUYÊN MÔN
              </p>
              <p className="mt-1 text-xs leading-relaxed font-medium text-white">
                {data.highlightText}
              </p>
            </div>
          </div>

          {/* Footer Branding & Watermark */}
          <div className="flex items-center justify-between border-t border-[#00F0FF]/25 pt-3">
            <div className="flex items-center gap-1.5">
              <Shield className="h-4 w-4 text-[#00F0FF]" aria-hidden="true" />
              <span className="font-hud text-sm font-extrabold tracking-wide text-white">
                {BRAND_NAME.toUpperCase()}
              </span>
            </div>
            <span className="font-hud text-[11px] font-semibold text-slate-400">
              {PLATFORM_NAME}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
