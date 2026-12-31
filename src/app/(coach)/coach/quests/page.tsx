import React from 'react';
import { requireCoachProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { SystemQuestsAdminClient } from '@/components/coach/SystemQuestsAdminClient';

export default async function CoachSystemQuestsPage() {
  const { profile } = await requireCoachProfile();
  const supabase = await createClient();

  const [questsRes, completionsRes] = await Promise.all([
    supabase
      .from('system_quests')
      .select('*')
      .order('created_at', { ascending: false }),
    supabase
      .from('system_quest_completions')
      .select('system_quest_id, hunter_id, completed_at, note'),
  ]);

  const countMap: Record<string, number> = {};
  for (const row of completionsRes.data ?? []) {
    countMap[row.system_quest_id] = (countMap[row.system_quest_id] ?? 0) + 1;
  }

  return (
    <SystemQuestsAdminClient
      quests={questsRes.data ?? []}
      completionCounts={countMap}
      isHeadCoach={profile.role === 'head_coach'}
      coachId={profile.id}
    />
  );
}
