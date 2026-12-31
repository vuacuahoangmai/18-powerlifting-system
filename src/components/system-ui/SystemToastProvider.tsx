'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

export type ToastTone = 'quest' | 'warning' | 'info';

export interface SystemToastItem {
  id: string;
  title: string;
  message: string;
  xpDelta?: number;
  tone: ToastTone;
}

interface ToastContextValue {
  pushToast: (toast: Omit<SystemToastItem, 'id'>) => void;
}

const ToastContext = createContext<ToastContextValue>({
  pushToast: () => {},
});

export function useSystemToast() {
  return useContext(ToastContext);
}

export function SystemToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<SystemToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<SystemToastItem, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      setTimeout(() => {
        dismiss(id);
      }, 4200);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ pushToast }}>
      {children}
      <div
        role="region"
        aria-label="Thông báo Hệ Thống"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-3 z-50 mx-auto flex max-w-md flex-col gap-2 px-3"
      >
        {toasts.map((t) => {
          const borderClass =
            t.tone === 'warning'
              ? 'border-[var(--sys-red)] bg-[var(--sys-danger-bg)] text-[var(--sys-danger-text)] shadow-lg'
              : t.tone === 'quest'
                ? 'border-[var(--sys-accent)] bg-[var(--sys-panel-solid)] text-[var(--sys-text)] shadow-lg'
                : 'border-[var(--sys-border-strong)] bg-[var(--sys-panel-solid)] text-[var(--sys-text)] shadow-lg';

          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-3.5 py-2.5 backdrop-blur-md ${borderClass}`}
            >
              <div className="mt-0.5 shrink-0">
                {t.tone === 'warning' ? (
                  <AlertTriangle className="h-5 w-5 text-[var(--sys-red)]" aria-hidden="true" />
                ) : t.tone === 'quest' ? (
                  <CheckCircle2 className="h-5 w-5 text-[var(--sys-green)]" aria-hidden="true" />
                ) : (
                  <Info className="h-5 w-5 text-[var(--sys-accent)]" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-hud text-sm font-bold text-[var(--sys-accent)]">
                    {t.title}
                  </p>
                  {typeof t.xpDelta === 'number' && t.xpDelta !== 0 && (
                    <span className="tabular-nums rounded bg-[var(--sys-accent-soft)] px-1.5 py-0.5 font-hud text-xs font-bold text-[var(--sys-green)]">
                      {t.xpDelta > 0 ? `+${t.xpDelta}` : t.xpDelta} EXP
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-[var(--sys-text)]">{t.message}</p>
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Đóng thông báo"
                className="sys-compact-btn inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-[var(--sys-text-muted)] hover:bg-[var(--sys-surface-muted)] hover:text-[var(--sys-text-strong)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
