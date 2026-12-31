import React from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowRight, Flame, ShieldAlert, Users, Zap } from 'lucide-react';
import { requireCoachProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { ClassBadge, SystemHeaderTag, SystemPanel } from '@/components/system-ui/SystemPrimitives';
import { PendingAwakeningQueue } from '@/components/coach/PendingAwakeningQueue';
import { TeamRolePanel } from '@/components/coach/TeamRolePanel';

export default async function CoachCommandCenterPage() {
  const { profile } = await requireCoachProfile();
  const isHeadCoach = profile.role === 'head_coach';
  const supabase = await createClient();

  const [pendingRes, huntersRes, allMembersRes, checkinsRes, cyclesRes, notesRes] =
    await Promise.all([
      supabase
        .from('onboarding_submissions')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: false }),
      supabase
        .from('profiles')
        .select('*')
        .eq('role', 'hunter')
        .eq('onboarding_status', 'approved')
        .order('updated_at', { ascending: false }),
      supabase
        .from('profiles')
        .select('id, full_name, role')
        .order('created_at', { ascending: false })
        .limit(30),
      supabase
        .from('weekly_checkins')
        .select(
          'hunter_id, week_number, overall_health_score, bodyweight_kg, readiness_score, submitted_at'
        )
        .order('week_number', { ascending: false }),
      supabase
        .from('program_cycles')
        .select('id, hunter_id, program_weeks(week_number, status)')
        .eq('status', 'active'),
      supabase
        .from('coach_internal_notes')
        .select('hunter_id, zalo_form_check_reminded, created_at')
        .order('created_at', { ascending: false }),
    ]);

  const pending = pendingRes.data ?? [];
  const hunters = huntersRes.data ?? [];
  const latestCheckinMap = new Map<
    string,
    {
      week_number: number;
      overall_health_score: number;
      bodyweight_kg: number;
      readiness_score: number | null;
    }
  >();
  for (const c of checkinsRes.data ?? []) {
    if (!latestCheckinMap.has(c.hunter_id)) {
      latestCheckinMap.set(c.hunter_id, c);
    }
  }

  const currentWeekMap = new Map<string, { week_number: number; status: string }>();
  for (const cy of cyclesRes.data ?? []) {
    const weeks = Array.isArray(cy.program_weeks)
      ? (cy.program_weeks as Array<{ week_number: number; status: string }>)
      : [];
    const sorted = weeks.slice().sort((a, b) => a.week_number - b.week_number);
    const active =
      sorted.find((w) => w.status === 'published') ??
      sorted.find((w) => w.status === 'draft') ??
      sorted.slice().reverse().find((w) => w.status === 'completed');
    if (active) currentWeekMap.set(cy.hunter_id, active);
  }

  const zaloStatusMap = new Map<string, boolean>();
  for (const n of notesRes.data ?? []) {
    if (!zaloStatusMap.has(n.hunter_id)) {
      zaloStatusMap.set(n.hunter_id, n.zalo_form_check_reminded);
    }
  }

  const fatigueAlerts = hunters.filter((h) => {
    const c = latestCheckinMap.get(h.id);
    return c && Number(c.overall_health_score) < 55;
  });
  const penaltyCount = hunters.filter((h) => h.is_in_penalty_zone).length;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-hud text-xs font-bold tracking-wider text-[var(--sys-accent)]">
            18 TRAINING SYSTEM • THE 18 SYSTEM ADMIN
          </p>
          <h1 className="mt-1 font-hud text-2xl font-extrabold text-[var(--sys-text-strong)] sm:text-3xl">
            Trung tâm điều hành Coach
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/coach/quests"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--sys-border-strong)] bg-[var(--sys-surface-muted)] px-3.5 font-hud text-xs font-bold text-[var(--sys-accent-2)] hover:border-[var(--sys-accent)]"
          >
            <Zap className="h-4 w-4" aria-hidden="true" />
            Nhiệm vụ Hệ thống
          </Link>
          <Link
            href="/coach/hunters"
            className="sys-glow-btn inline-flex min-h-10 items-center gap-2 rounded-lg px-4 font-hud text-xs font-bold"
          >
            Danh sách học viên <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </header>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SystemPanel className="p-4">
          <p className="font-hud text-xs font-bold text-[var(--sys-text-muted)]">CHỜ DUYỆT HỒ SƠ</p>
          <p className="tabular-nums mt-1 font-hud text-3xl font-extrabold text-[var(--sys-amber)]">
            {pending.length}
          </p>
        </SystemPanel>
        <SystemPanel className="p-4">
          <p className="flex items-center gap-1.5 font-hud text-xs font-bold text-[var(--sys-text-muted)]">
            <Users className="h-3.5 w-3.5 text-[var(--sys-accent)]" aria-hidden="true" />
            HỌC VIÊN HOẠT ĐỘNG
          </p>
          <p className="tabular-nums mt-1 font-hud text-3xl font-extrabold text-[var(--sys-accent)]">
            {hunters.length}
          </p>
        </SystemPanel>
        <SystemPanel className="p-4">
          <p className="flex items-center gap-1.5 font-hud text-xs font-bold text-[var(--sys-text-muted)]">
            <AlertTriangle className="h-3.5 w-3.5 text-[var(--sys-red)]" aria-hidden="true" />
            CẢNH BÁO QUÁ TẢI
          </p>
          <p className="tabular-nums mt-1 font-hud text-3xl font-extrabold text-[var(--sys-red)]">
            {fatigueAlerts.length}
          </p>
        </SystemPanel>
        <SystemPanel className="p-4">
          <p className="flex items-center gap-1.5 font-hud text-xs font-bold text-[var(--sys-text-muted)]">
            <ShieldAlert className="h-3.5 w-3.5 text-[var(--sys-accent-2)]" aria-hidden="true" />
            KHU VỰC PHẠT
          </p>
          <p className="tabular-nums mt-1 font-hud text-3xl font-extrabold text-[var(--sys-accent-2)]">
            {penaltyCount}
          </p>
        </SystemPanel>
      </div>

      {/* Pending Onboarding Queue */}
      <SystemPanel>
        <SystemHeaderTag
          label="Hồ sơ chờ duyệt lộ trình"
          rightText={`${pending.length} hồ sơ`}
        />
        <div className="mt-3">
          <PendingAwakeningQueue submissions={pending} isHeadCoach={isHeadCoach} />
        </div>
      </SystemPanel>

      {/* Active Roster Quick Table */}
      <SystemPanel>
        <SystemHeaderTag
          label="Trạng thái học viên & Mức độ sẵn sàng"
          rightText={`${hunters.length} học viên`}
        />
        {hunters.length === 0 ? (
          <p className="py-6 text-center text-sm text-[var(--sys-text-muted)]">
            Chưa có học viên nào được duyệt. Chia sẻ link <code>/awakening</code> hoặc duyệt hồ sơ bên trên.
          </p>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-label="Bảng trạng thái học viên"
            className="mt-3 overflow-x-auto"
          >
            <table className="w-full min-w-[740px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--sys-border)] font-hud text-xs font-bold text-[var(--sys-text-muted)]">
                  <th scope="col" className="py-2.5 pr-3">Học viên</th>
                  <th scope="col" className="py-2.5 px-3">Gói tập</th>
                  <th scope="col" className="py-2.5 px-3">Rank / Kỷ luật / Chuỗi</th>
                  <th scope="col" className="py-2.5 px-3">Tuần hiện tại</th>
                  <th scope="col" className="py-2.5 px-3">VIT &amp; Sẵn sàng</th>
                  <th scope="col" className="py-2.5 px-3">Zalo Check</th>
                  <th scope="col" className="py-2.5 pl-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sys-border)]">
                {hunters.map((h) => {
                  const ck = latestCheckinMap.get(h.id);
                  const wk = currentWeekMap.get(h.id);
                  const zaloDone = zaloStatusMap.get(h.id) ?? false;
                  const vit = ck ? Number(ck.overall_health_score) : null;
                  const readiness = ck?.readiness_score ?? null;
                  return (
                    <tr key={h.id} className="hover:bg-[var(--sys-surface-muted)]/60">
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-[var(--sys-text-strong)]">
                          {h.full_name}
                        </div>
                        {h.is_in_penalty_zone && (
                          <span className="mt-0.5 inline-block rounded bg-red-500/15 px-1.5 py-0.5 font-hud text-[10px] font-bold text-[var(--sys-red)]">
                            KHU VỰC PHẠT
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <ClassBadge classType={h.class_type} />
                      </td>
                      <td className="tabular-nums py-3 px-3 text-xs text-[var(--sys-text)]">
                        <div className="font-hud font-bold">
                          Rank {h.current_rank} • Lv.{h.current_level}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-[var(--sys-text-muted)]">
                          <span className="text-[var(--sys-green)] font-semibold">
                            Kỷ luật {Math.round(Number(h.discipline_rate ?? 100))}%
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[var(--sys-accent-2)]">
                            <Flame className="h-3 w-3" aria-hidden="true" />
                            {h.streak_days ?? 0} ngày
                          </span>
                        </div>
                      </td>
                      <td className="tabular-nums py-3 px-3 text-xs">
                        {wk ? (
                          <span className="rounded border border-[var(--sys-border)] bg-[var(--sys-surface-muted)] px-2 py-1 font-medium text-[var(--sys-text)]">
                            Tuần {wk.week_number}/16 ({wk.status.toUpperCase()})
                          </span>
                        ) : (
                          <span className="text-[var(--sys-text-muted)]">Chưa có</span>
                        )}
                      </td>
                      <td className="tabular-nums py-3 px-3 text-xs">
                        <div className="font-hud text-sm font-bold">
                          {vit !== null ? (
                            <span
                              className={
                                vit >= 75
                                  ? 'text-[var(--sys-green)]'
                                  : vit >= 55
                                    ? 'text-[var(--sys-amber)]'
                                    : 'text-[var(--sys-red)]'
                              }
                            >
                              VIT {vit}
                            </span>
                          ) : (
                            <span className="text-[var(--sys-text-muted)]">--</span>
                          )}
                        </div>
                        {readiness !== null && (
                          <div className="text-[11px] text-[var(--sys-accent)]">
                            Sẵn sàng: {readiness}/10
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-xs">
                        <span
                          className={`rounded px-2 py-0.5 font-hud text-[11px] font-bold ${
                            zaloDone
                              ? 'bg-emerald-500/15 text-[var(--sys-green)]'
                              : 'bg-[var(--sys-surface-muted)] text-[var(--sys-text-muted)]'
                          }`}
                        >
                          {zaloDone ? 'Đã nhắc' : 'Chưa nhắc'}
                        </span>
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <Link
                          href={`/coach/hunters/${h.id}`}
                          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[var(--sys-border-strong)] bg-[var(--sys-accent-soft)] px-3 py-1.5 font-hud text-xs font-bold text-[var(--sys-accent)]"
                        >
                          Mở Workspace
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SystemPanel>

      {isHeadCoach && (allMembersRes.data ?? []).length > 1 && (
        <TeamRolePanel members={allMembersRes.data ?? []} currentUserId={profile.id} />
      )}
    </div>
  );
}
