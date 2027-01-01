import React from 'react';
import { HunterTabSkeleton } from '@/components/hunter/HunterTabSkeleton';

export default function LeaderboardLoading() {
  return <HunterTabSkeleton targetPath="/leaderboard" />;
}
