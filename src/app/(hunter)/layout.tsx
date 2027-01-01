import React from 'react';
import { redirect } from 'next/navigation';
import { requireAuthProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import {
  HunterMobileTopBar,
  PendingAwakeningCard,
} from '@/components/hunter/HunterBottomNav';
import { HunterNavigationShell } from '@/components/hunter/HunterNavigationShell';
import { ThemeSyncMount } from '@/components/system-ui/ThemeProvider';
import type { ThemePreference } from '@/lib/types/domain';

export default async function HunterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireAuthProfile();

  if (profile.role === 'head_coach' || profile.role === 'assistant_coach') {
    redirect('/coach');
  }

  const displayName = profile.full_name || 'Thành viên';
  const serverTheme = (profile.theme_preference || 'miami_vice') as ThemePreference;
  const serverRpgMode = Boolean(profile.rpg_mode);
  const streakDays = Number(profile.streak_days ?? 0);

  if (profile.onboarding_status !== 'approved') {
    const supabase = await createClient();
    const { data: latestSub } = await supabase
      .from('onboarding_submissions')
      .select('coach_decision_note')
      .eq('hunter_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    return (
      <div className="min-h-dvh flex flex-col">
        <ThemeSyncMount serverTheme={serverTheme} serverRpgMode={serverRpgMode} />
        <HunterMobileTopBar
          fullName={displayName}
          rank={profile.current_rank}
          streakDays={streakDays}
        />
        <main className="flex-1">
          <PendingAwakeningCard
            fullName={displayName}
            classType={profile.class_type}
            status={profile.onboarding_status}
            note={latestSub?.coach_decision_note}
            rpgMode={serverRpgMode}
          />
        </main>
      </div>
    );
  }

  return (
    <>
      <ThemeSyncMount serverTheme={serverTheme} serverRpgMode={serverRpgMode} />
      <HunterNavigationShell
        fullName={displayName}
        rank={profile.current_rank}
        level={profile.current_level}
        streakDays={streakDays}
      >
        {children}
      </HunterNavigationShell>
    </>
  );
}
