'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CloudOff, RefreshCw, WifiOff } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useSystemToast } from '@/components/system-ui/SystemToastProvider';
import {
  flushOfflineQueue,
  getOfflineQueue,
  subscribeOfflineQueue,
} from '@/lib/offline/offline-queue';

export function OfflineManager() {
  const router = useRouter();
  const { pushToast } = useSystemToast();
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);

  const syncPending = useCallback(
    async (silentIfEmpty = true) => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      const current = getOfflineQueue();
      if (current.length === 0) {
        setPendingCount(0);
        if (!silentIfEmpty) {
          pushToast({
            title: '[ĐÃ ĐỒNG BỘ]',
            message: 'Không có dữ liệu ngoại tuyến nào đang chờ.',
            tone: 'info',
          });
        }
        return;
      }

      setSyncing(true);
      try {
        const supabase = createClient();
        const { syncedCount, remainingCount } = await flushOfflineQueue(supabase);
        setPendingCount(remainingCount);
        if (syncedCount > 0) {
          pushToast({
            title: '[ĐÃ ĐỒNG BỘ NGOẠI TUYẾN]',
            message: `Đã tự động đồng bộ ${syncedCount} mục tập luyện lên hệ thống.`,
            tone: 'quest',
          });
          router.refresh();
        }
      } finally {
        setSyncing(false);
      }
    },
    [pushToast, router]
  );

  // Register Service Worker for offline PWA caching
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore SW registration failure in restricted environments
      });
    }
  }, []);

  // Track online/offline state & queue changes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    setIsOnline(navigator.onLine);
    setPendingCount(getOfflineQueue().length);

    const handleOnline = () => {
      setIsOnline(true);
      void syncPending(true);
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const unsubscribe = subscribeOfflineQueue(() => {
      setPendingCount(getOfflineQueue().length);
    });

    // Attempt initial flush if returning online with queued items
    if (navigator.onLine && getOfflineQueue().length > 0) {
      void syncPending(true);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      unsubscribe();
    };
  }, [syncPending]);

  if (isOnline && pendingCount === 0) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-1/2 z-50 flex w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 items-center justify-between gap-2.5 rounded-xl border border-[var(--sys-amber)]/50 bg-[var(--sys-surface)]/95 px-3.5 py-2.5 text-xs shadow-lg backdrop-blur-md lg:bottom-5 lg:left-auto lg:right-5 lg:translate-x-0"
    >
      <div className="flex min-w-0 items-center gap-2">
        {!isOnline ? (
          <WifiOff className="h-4 w-4 shrink-0 text-[var(--sys-amber)]" aria-hidden="true" />
        ) : (
          <CloudOff className="h-4 w-4 shrink-0 text-[var(--sys-accent)]" aria-hidden="true" />
        )}
        <p className="truncate font-medium text-[var(--sys-text-strong)]">
          {!isOnline
            ? pendingCount > 0
              ? `Ngoại tuyến • ${pendingCount} mục chờ đồng bộ`
              : 'Chế độ ngoại tuyến • Hiệp tập sẽ lưu tạm vào máy'
            : `${pendingCount} mục tập ngoại tuyến đang chờ đồng bộ`}
        </p>
      </div>

      {isOnline && pendingCount > 0 && (
        <button
          type="button"
          disabled={syncing}
          onClick={() => void syncPending(false)}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--sys-accent)] bg-[var(--sys-accent-soft)] px-2.5 py-1 font-hud text-[11px] font-bold text-[var(--sys-accent)]"
        >
          <RefreshCw className={`h-3 w-3 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
          {syncing ? 'Đang gửi...' : 'Đồng bộ'}
        </button>
      )}
    </div>
  );
}
