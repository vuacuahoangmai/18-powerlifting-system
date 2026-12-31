import React from 'react';
import { requireCoachProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { CoachSidebar } from '@/components/coach/CoachSidebar';
import { ThemeSyncMount } from '@/components/system-ui/ThemeProvider';
import type { ThemePreference } from '@/lib/types/domain';

export default async function CoachLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireCoachProfile();
  const supabase = await createClient();

  const { count } = await supabase
    .from('onboarding_submissions')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'pending');

  const role = profile.role as 'head_coach' | 'assistant_coach';
  const serverTheme = (profile.theme_preference || 'system_light') as ThemePreference;
  const serverRpgMode = Boolean(profile.rpg_mode);

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row">
      <ThemeSyncMount serverTheme={serverTheme} serverRpgMode={serverRpgMode} />
      <CoachSidebar
        coachName={profile.full_name || 'Coach'}
        role={role}
        pendingCount={count ?? 0}
      />
      <main className="min-w-0 flex-1 p-4 lg:p-6">{children}</main>
    </div>
  );
}
