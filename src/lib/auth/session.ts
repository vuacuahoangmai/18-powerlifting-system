import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Database } from '@/lib/types/supabase';

export type ProfileRow = Database['public']['Tables']['profiles']['Row'];

export const getOptionalAuthProfile = cache(async (): Promise<{
  userId: string;
  email: string | null;
  profile: ProfileRow | null;
} | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims?.sub) {
    return null;
  }

  const userId = data.claims.sub;
  const email = typeof data.claims.email === 'string' ? data.claims.email : null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  return {
    userId,
    email,
    profile: profile ?? null,
  };
});

export async function requireAuthProfile(): Promise<{
  userId: string;
  email: string | null;
  profile: ProfileRow;
}> {
  const auth = await getOptionalAuthProfile();
  if (!auth || !auth.profile) {
    redirect('/login');
  }
  return {
    userId: auth.userId,
    email: auth.email,
    profile: auth.profile,
  };
}

export async function requireCoachProfile() {
  const auth = await requireAuthProfile();
  if (auth.profile.role !== 'head_coach' && auth.profile.role !== 'assistant_coach') {
    redirect('/');
  }
  return auth;
}
