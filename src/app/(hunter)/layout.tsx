import React from 'react';
import { redirect } from 'next/navigation';
import { requireAuthProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import {
  HunterMobileTopBar,
  HunterResponsiveNav,
  PendingAwakeningCard,
} from '@/components/hunter/HunterBottomNav';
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
  const serverTheme = (profile.theme_preference || 'system_light') as ThemePreference;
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
    <div className="min-h-dvh flex flex-col lg:flex-row">
      <ThemeSyncMount serverTheme={serverTheme} serverRpgMode={serverRpgMode} />
      <HunterMobileTopBar
        fullName={displayName}
        rank={profile.current_rank}
        streakDays={streakDays}
      />
      <HunterResponsiveNav
        fullName={displayName}
        rank={profile.current_rank}
        level={profile.current_level}
        streakDays={streakDays}
      />
      <div className="min-w-0 flex-1">
        <main className="mx-auto w-full max-w-7xl px-3.5 pt-4 pb-24 sm:px-6 lg:px-8 lg:py-6">
          {children}
        </main>
      </div>
    </div>
  );
}
