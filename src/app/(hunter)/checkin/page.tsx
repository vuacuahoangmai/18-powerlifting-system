import React from 'react';
import { requireAuthProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { CheckinClient } from '@/components/hunter/CheckinClient';
import { SystemPanel } from '@/components/system-ui/SystemPrimitives';
import type { ClassType } from '@/lib/types/domain';

export default async function HunterCheckinPage() {
  const { profile } = await requireAuthProfile();
  const supabase = await createClient();

  const { data: cycle } = await supabase
    .from('program_cycles')
    .select('id, class_type, start_date')
    .eq('hunter_id', profile.id)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!cycle) {
    return (
      <SystemPanel>
        <p className="py-8 text-center text-sm text-[var(--sys-text-muted)]">
          Chưa có chu kỳ 16 tuần đang hoạt động. Hãy đợi Coach duyệt hồ sơ của bạn.
        </p>
      </SystemPanel>
    );
  }

  const [weeksRes, checkinsRes, photosRes] = await Promise.all([
    supabase
      .from('program_weeks')
      .select('week_number, phase_name, status')
      .eq('cycle_id', cycle.id)
      .order('week_number', { ascending: true }),
    supabase
      .from('weekly_checkins')
      .select('*')
      .eq('cycle_id', cycle.id)
      .order('week_number', { ascending: false }),
    supabase
      .from('progress_photos')
      .select('*')
      .eq('cycle_id', cycle.id)
      .order('week_number', { ascending: false }),
  ]);

  const allWeeks = weeksRes.data ?? [];
  const activeWeekRow =
    allWeeks.find((w) => w.status === 'published') ??
    allWeeks.slice().reverse().find((w) => w.status === 'completed') ??
    allWeeks.find((w) => w.status === 'draft') ??
    allWeeks[0];

  const lockedWeekNumber = activeWeekRow?.week_number ?? 1;
  const phaseName = activeWeekRow?.phase_name ?? 'Phase 1';

  return (
    <CheckinClient
      hunterId={profile.id}
      cycleId={cycle.id}
      cycleStartDate={cycle.start_date}
      classType={(cycle.class_type || profile.class_type || 'HYBRID') as ClassType}
      lockedWeekNumber={lockedWeekNumber}
      phaseName={phaseName}
      defaultFocusLabel={profile.focus_measurement_label || 'Vòng eo'}
      defaultFocusCm={profile.focus_measurement_cm}
      defaultFitnessTestPr={profile.fitness_test_pr}
      startingBodyweightKg={profile.starting_bodyweight_kg}
      existingCheckins={checkinsRes.data ?? []}
      existingPhotos={photosRes.data ?? []}
    />
  );
}
