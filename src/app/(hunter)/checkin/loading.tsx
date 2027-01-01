import React from 'react';
import { HunterTabSkeleton } from '@/components/hunter/HunterTabSkeleton';

export default function CheckinLoading() {
  return <HunterTabSkeleton targetPath="/checkin" />;
}
