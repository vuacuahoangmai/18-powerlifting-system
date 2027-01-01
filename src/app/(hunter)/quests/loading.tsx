import React from 'react';
import { HunterTabSkeleton } from '@/components/hunter/HunterTabSkeleton';

export default function QuestsLoading() {
  return <HunterTabSkeleton targetPath="/quests" />;
}
