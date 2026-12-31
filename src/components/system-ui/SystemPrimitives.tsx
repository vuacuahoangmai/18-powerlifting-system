import React from 'react';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { RANK_META } from '@/lib/engine/gamification-engine';
import type { ClassType, RankCode } from '@/lib/types/domain';
import { HelpToggletip } from './HelpToggletip';

export { HelpToggletip };

export function SystemPanel({
  children,
  className = '',
  danger = false,
  id,
}: {
  children: React.ReactNode;
  className?: string;
  danger?: boolean;
  id?: string;
}) {
  return (
    <section
      id={id}
      className={`${danger ? 'sys-panel-danger' : 'sys-panel'} relative rounded-xl p-4 sm:p-5 ${className}`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-0 left-0 h-2.5 w-2.5 rounded-tl-xl border-t-2 border-l-2 ${
          danger ? 'border-[var(--sys-red)]' : 'border-[var(--sys-accent)]'
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute right-0 bottom-0 h-2.5 w-2.5 rounded-br-xl border-r-2 border-b-2 ${
          danger ? 'border-[var(--sys-red)]' : 'border-[var(--sys-accent-2)]'
        }`}
      />
      {children}
    </section>
  );
}

export function RankBadge({
  rank,
  rpgMode = false,
}: {
  rank: RankCode;
  rpgMode?: boolean;
}) {
  const meta = RANK_META[rank] ?? RANK_META.E;
  return (
    <div
      className="inline-flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg border bg-[var(--sys-surface-muted)] font-hud"
      style={{
        borderColor: meta.color,
        boxShadow: `0 0 16px ${meta.glow}`,
      }}
    >
      <span className="text-[10px] leading-none font-semibold text-[var(--sys-text-muted)]">
        {rpgMode ? 'RANK' : 'KỶ LUẬT'}
      </span>
      <span className="text-2xl leading-none font-extrabold" style={{ color: meta.color }}>
        {rank}
      </span>
    </div>
  );
}

export function ClassBadge({ classType }: { classType: ClassType | string | null }) {
  if (!classType) return null;
  const labels: Record<string, string> = {
    FITNESS: 'Fitness',
    STRENGTH_POWER: 'Strength & Power',
    HYBRID: 'Hybrid',
  };
  const styles: Record<string, string> = {
    FITNESS: 'border-[var(--sys-accent)]/45 bg-[var(--sys-accent-soft)] text-[var(--sys-accent)]',
    STRENGTH_POWER:
      'border-[var(--sys-accent-2)]/45 bg-[var(--sys-accent2-soft)] text-[var(--sys-accent-2)]',
    HYBRID: 'border-[var(--sys-green)]/45 bg-emerald-500/10 text-[var(--sys-green)]',
  };
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 font-hud text-xs font-bold tracking-wide ${
        styles[classType] ?? 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)] text-[var(--sys-text-muted)]'
      }`}
    >
      {labels[classType] ?? classType}
    </span>
  );
}

export function PenaltyZoneBanner({ reason }: { reason: string | null }) {
  return (
    <div role="alert" className="sys-panel-danger rounded-xl p-4 text-[var(--sys-danger-text)]">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--sys-red)]" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-hud text-sm font-bold text-[var(--sys-red)]">
            [CẢNH BÁO: KHU VỰC PHẠT]
          </p>
          <p className="mt-1 text-sm leading-relaxed">
            {reason || 'Bạn đã vi phạm kỷ luật tuần. Hệ số EXP bị giảm và chuỗi ngày tạm khóa.'}
          </p>
          <p className="mt-1.5 text-xs opacity-85">
            Khôi phục: Hoàn thành Check-in tuần hiện tại hoặc xác nhận lại với Coach trên Zalo.
          </p>
        </div>
      </div>
    </div>
  );
}

export function SystemHeaderTag({
  label,
  rightText,
  helpText,
}: {
  label: string;
  rightText?: string;
  helpText?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-[var(--sys-border)] pb-2.5">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--sys-accent)]" aria-hidden="true" />
        <span className="font-hud text-base font-bold text-[var(--sys-text-strong)]">
          {label}
        </span>
        {helpText && <HelpToggletip label={label} content={helpText} />}
      </div>
      {rightText && (
        <span className="tabular-nums font-hud text-sm font-semibold text-[var(--sys-text-muted)]">
          {rightText}
        </span>
      )}
    </div>
  );
}
