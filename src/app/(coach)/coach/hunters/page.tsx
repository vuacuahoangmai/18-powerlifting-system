import React from 'react';
import Link from 'next/link';
import { Flame } from 'lucide-react';
import { requireCoachProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { ClassBadge, SystemHeaderTag, SystemPanel } from '@/components/system-ui/SystemPrimitives';

export default async function CoachHuntersPage({
  searchParams,
}: {
  searchParams: Promise<{ class?: string; alert?: string }>;
}) {
  await requireCoachProfile();
  const params = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from('profiles')
    .select('*')
    .eq('role', 'hunter')
    .eq('onboarding_status', 'approved')
    .order('created_at', { ascending: false });

  if (params.class && ['FITNESS', 'STRENGTH_POWER', 'HYBRID'].includes(params.class)) {
    query = query.eq('class_type', params.class);
  }
  if (params.alert === 'penalty') {
    query = query.eq('is_in_penalty_zone', true);
  }

  const { data: hunters } = await query;
  const list = hunters ?? [];

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-hud text-xs font-bold tracking-wider text-[var(--sys-accent)]">
            DANH SÁCH HỌC VIÊN
          </p>
          <h1 className="mt-1 font-hud text-2xl font-extrabold text-[var(--sys-text-strong)] sm:text-3xl">
            Quản lý toàn bộ học viên
          </h1>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { label: 'Tất cả', href: '/coach/hunters', active: !params.class && !params.alert },
            { label: 'FITNESS', href: '/coach/hunters?class=FITNESS', active: params.class === 'FITNESS' },
            {
              label: 'STRENGTH_POWER',
              href: '/coach/hunters?class=STRENGTH_POWER',
              active: params.class === 'STRENGTH_POWER',
            },
            { label: 'HYBRID', href: '/coach/hunters?class=HYBRID', active: params.class === 'HYBRID' },
            { label: 'Khu Vực Phạt', href: '/coach/hunters?alert=penalty', active: params.alert === 'penalty' },
          ].map((f) => (
            <Link
              key={f.label}
              href={f.href}
              className={`rounded-lg border px-3 py-1.5 font-hud text-xs font-bold ${
                f.active
                  ? 'border-[var(--sys-accent)] bg-[var(--sys-accent-soft)] text-[var(--sys-accent)]'
                  : 'border-[var(--sys-border)] bg-[var(--sys-surface-muted)] text-[var(--sys-text-muted)] hover:border-[var(--sys-border-strong)]'
              }`}
            >
              {f.label}
            </Link>
          ))}
        </div>
      </header>

      <SystemPanel>
        <SystemHeaderTag label="Học viên đang hoạt động" rightText={`${list.length} người`} />
        {list.length === 0 ? (
          <p className="py-8 text-center text-sm text-[var(--sys-text-muted)]">
            Không tìm thấy học viên phù hợp bộ lọc.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {list.map((h) => (
              <Link
                key={h.id}
                href={`/coach/hunters/${h.id}`}
                className="group rounded-xl border border-[var(--sys-border)] bg-[var(--sys-surface-muted)] p-4 transition hover:border-[var(--sys-accent)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-hud text-lg font-bold text-[var(--sys-text-strong)] group-hover:text-[var(--sys-accent)]">
                      {h.full_name}
                    </h2>
                    <p className="tabular-nums text-xs text-[var(--sys-text-muted)]">
                      Hệ số Kỷ luật: {Math.round(Number(h.discipline_rate ?? 100))}%
                    </p>
                  </div>
                  <span className="tabular-nums rounded border border-[var(--sys-border)] bg-[var(--sys-surface)] px-2 py-0.5 font-hud text-xs font-bold text-[var(--sys-accent)]">
                    Rank {h.current_rank} • Lv.{h.current_level}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <ClassBadge classType={h.class_type} />
                  {h.is_in_penalty_zone && (
                    <span className="rounded bg-red-500/15 px-2 py-0.5 font-hud text-[10px] font-bold text-[var(--sys-red)]">
                      KHU VỰC PHẠT
                    </span>
                  )}
                </div>

                <div className="tabular-nums mt-3 flex items-center justify-between border-t border-[var(--sys-border)] pt-2.5 text-xs text-[var(--sys-text-muted)]">
                  <span>{h.current_xp.toLocaleString('vi-VN')} EXP</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--sys-accent-2)]">
                    <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                    {h.streak_days ?? 0} ngày
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </SystemPanel>
    </div>
  );
}
