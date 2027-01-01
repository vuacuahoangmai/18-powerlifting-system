'use client';

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/types/supabase';

const STORAGE_KEY = 'the18-offline-queue-v1';
const QUEUE_EVENT = 'the18:offline-queue-changed';

export type OfflineQueueItem =
  | {
      id: string;
      type: 'record_exercise_set';
      createdAt: number;
      payload: {
        workout_id: string;
        workout_exercise_id: string;
        exercise_name: string;
        set_number: number;
        weight: number;
        reps: number;
        rir_rpe: number | null;
      };
    }
  | {
      id: string;
      type: 'complete_workout_quest';
      createdAt: number;
      payload: {
        workout_id: string;
        workout_title: string;
      };
    };

function emitQueueChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(QUEUE_EVENT));
  }
}

export function subscribeOfflineQueue(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(QUEUE_EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(QUEUE_EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}

export function getOfflineQueue(): OfflineQueueItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OfflineQueueItem[]) : [];
  } catch {
    return [];
  }
}

function saveOfflineQueue(items: OfflineQueueItem[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    emitQueueChanged();
  } catch {
    // Ignore storage quota errors
  }
}

export function enqueueSetLog(
  payload: Extract<OfflineQueueItem, { type: 'record_exercise_set' }>['payload']
) {
  const dedupId = `set:${payload.workout_exercise_id}:${payload.set_number}`;
  const current = getOfflineQueue().filter((item) => item.id !== dedupId);
  current.push({
    id: dedupId,
    type: 'record_exercise_set',
    createdAt: Date.now(),
    payload,
  });
  saveOfflineQueue(current);
}

export function enqueueCompleteWorkout(
  payload: Extract<OfflineQueueItem, { type: 'complete_workout_quest' }>['payload']
) {
  const dedupId = `complete:${payload.workout_id}`;
  const current = getOfflineQueue().filter((item) => item.id !== dedupId);
  current.push({
    id: dedupId,
    type: 'complete_workout_quest',
    createdAt: Date.now(),
    payload,
  });
  saveOfflineQueue(current);
}

export function isLikelyNetworkError(err: unknown): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('load failed') ||
    msg.includes('offline')
  );
}

export async function flushOfflineQueue(
  supabase: SupabaseClient<Database>
): Promise<{ syncedCount: number; remainingCount: number }> {
  const items = getOfflineQueue().sort((a, b) => a.createdAt - b.createdAt);
  if (items.length === 0) {
    return { syncedCount: 0, remainingCount: 0 };
  }

  const remaining: OfflineQueueItem[] = [];
  let syncedCount = 0;

  for (const item of items) {
    try {
      if (item.type === 'record_exercise_set') {
        const { error } = await supabase.rpc('record_exercise_set', {
          p_workout_exercise_id: item.payload.workout_exercise_id,
          p_set_number: item.payload.set_number,
          p_weight: item.payload.weight,
          p_reps: item.payload.reps,
          p_rir_rpe: item.payload.rir_rpe ?? undefined,
        });
        if (error) throw error;
        syncedCount += 1;
      } else if (item.type === 'complete_workout_quest') {
        const { error } = await supabase.rpc('complete_workout_quest', {
          p_workout_id: item.payload.workout_id,
        });
        if (error) throw error;
        syncedCount += 1;
      }
    } catch (err) {
      remaining.push(item);
      if (isLikelyNetworkError(err)) {
        // Stop retrying further items while network is still down
        const idx = items.indexOf(item);
        for (let i = idx + 1; i < items.length; i += 1) {
          remaining.push(items[i]);
        }
        break;
      }
    }
  }

  saveOfflineQueue(remaining);
  return { syncedCount, remainingCount: remaining.length };
}
