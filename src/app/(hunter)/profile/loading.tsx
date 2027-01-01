import React from 'react';
import { HunterTabSkeleton } from '@/components/hunter/HunterTabSkeleton';

export default function ProfileLoading() {
  return <HunterTabSkeleton targetPath="/profile" />;
}
