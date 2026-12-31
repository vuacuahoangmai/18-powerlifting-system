import React from 'react';
import { requireAuthProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { ProfileClient } from '@/components/hunter/ProfileClient';

export default async function HunterProfilePage() {
  const { profile } = await requireAuthProfile();
  const supabase = await createClient();

  const { data: recentXp } = await supabase
    .from('xp_ledger')
    .select('*')
    .eq('hunter_id', profile.id)
    .order('created_at', { ascending: false })
    .limit(30);

  return <ProfileClient profile={profile} recentXp={recentXp ?? []} />;
}
