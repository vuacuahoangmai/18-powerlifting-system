import React from 'react';
import { HunterTabSkeleton } from '@/components/hunter/HunterTabSkeleton';

export default function CardLoading() {
  return <HunterTabSkeleton targetPath="/card" />;
}
