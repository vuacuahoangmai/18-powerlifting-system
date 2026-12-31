import React from 'react';
import { requireAuthProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { getVnMonthKey } from '@/lib/engine/gamification-engine';
import { LeaderboardClient } from '@/components/hunter/LeaderboardClient';
import type { LeaderboardRow } from '@/lib/types/domain';

export default async function HunterLeaderboardPage() {
  const { profile } = await requireAuthProfile();
  const supabase = await createClient();

  const monthStr = getVnMonthKey();

  const [lbRes, titlesRes, unlockedRes] = await Promise.all([
    supabase.rpc('get_leaderboard', { p_month: monthStr }),
    supabase.from('titles').select('*').order('sort_order', { ascending: true }),
    supabase.from('hunter_titles').select('title_id').eq('hunter_id', profile.id),
  ]);

  const rows = (lbRes.data ?? []) as unknown as LeaderboardRow[];
  const unlockedIds = (unlockedRes.data ?? []).map((x) => x.title_id);

  return (
    <LeaderboardClient
      monthLabel={monthStr}
      rows={rows}
      allTitles={titlesRes.data ?? []}
      unlockedTitleIds={unlockedIds}
      activeTitle={profile.active_title}
      isPublic={profile.is_leaderboard_public}
    />
  );
}
