'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { HunterMobileTopBar, HunterResponsiveNav } from '@/components/hunter/HunterBottomNav';
import { HunterTabSkeleton } from '@/components/hunter/HunterTabSkeleton';

interface HunterNavigationContextValue {
  navigatingTo: string | null;
  startNavigation: (href: string) => void;
}

const HunterNavigationContext = createContext<HunterNavigationContextValue>({
  navigatingTo: null,
  startNavigation: () => {},
});

export function useHunterNavigation() {
  return useContext(HunterNavigationContext);
}

export function HunterNavigationShell({
  fullName,
  rank,
  level,
  streakDays,
  children,
}: {
  fullName: string;
  rank: string;
  level: number;
  streakDays: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [navigatingTo, setNavigatingTo] = useState<string | null>(null);

  const startNavigation = useCallback(
    (href: string) => {
      if (href === pathname) return;
      setNavigatingTo(href);
    },
    [pathname]
  );

  // Immediately hide skeleton the moment the destination route commits
  useEffect(() => {
    setNavigatingTo(null);
  }, [pathname]);

  // Safety fallback in case a route navigation is aborted
  useEffect(() => {
    if (!navigatingTo) return;
    const timer = setTimeout(() => setNavigatingTo(null), 8000);
    return () => clearTimeout(timer);
  }, [navigatingTo]);

  const showInstantSkeleton = Boolean(navigatingTo && navigatingTo !== pathname);

  return (
    <HunterNavigationContext.Provider value={{ navigatingTo, startNavigation }}>
      <div className="min-h-dvh flex flex-col lg:flex-row">
        <HunterMobileTopBar
          fullName={fullName}
          rank={rank}
          streakDays={streakDays}
        />
        <HunterResponsiveNav
          fullName={fullName}
          rank={rank}
          level={level}
          streakDays={streakDays}
        />
        <div className="min-w-0 flex-1">
          <main className="mx-auto w-full max-w-7xl px-3.5 pt-4 pb-24 sm:px-6 lg:px-8 lg:py-6">
            {showInstantSkeleton ? (
              <HunterTabSkeleton targetPath={navigatingTo ?? '/'} />
            ) : (
              children
            )}
          </main>
        </div>
      </div>
    </HunterNavigationContext.Provider>
  );
}
