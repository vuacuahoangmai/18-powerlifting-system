'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { ThemePreference } from '@/lib/types/domain';

export const THEME_STORAGE_KEY = 'the18-theme';
export const RPG_STORAGE_KEY = 'the18-rpg-mode';

export const THEME_OPTIONS: Array<{
  id: ThemePreference;
  shortLabel: string;
  label: string;
  subtitle: string;
  swatches: [string, string, string];
}> = [
  {
    id: 'system_light',
    shortLabel: 'Sáng gọn gàng',
    label: 'Sáng gọn gàng (System Light)',
    subtitle: 'Giao diện sáng, sạch, chữ đậm tương phản cao — khuyên dùng cho đa số học viên',
    swatches: ['#F3F5F9', '#0284C7', '#0F172A'],
  },
  {
    id: 'miami_vice',
    shortLabel: 'Tối hiệu suất',
    label: 'Tối hiệu suất (Miami Vice)',
    subtitle: 'Nền tối sâu tương phản cao — Cyan & Magenta nổi bật khi tập trong phòng gym',
    swatches: ['#070612', '#00F0FF', '#FF2A85'],
  },
  {
    id: 'system_dark',
    shortLabel: 'Tối cổ điển',
    label: 'Tối cổ điển (The System Dark)',
    subtitle: 'Giao diện tối xanh lạnh chuẩn hiệu suất',
    swatches: ['#04070F', '#00E5FF', '#3B82F6'],
  },
];

function isValidTheme(val: unknown): val is ThemePreference {
  return val === 'miami_vice' || val === 'system_dark' || val === 'system_light';
}

function applyThemeToDocument(theme: ThemePreference) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', theme === 'system_light' ? 'light' : 'dark');
  }
}

interface ThemeContextValue {
  theme: ThemePreference;
  setTheme: (next: ThemePreference, options?: { syncProfile?: boolean }) => Promise<void>;
  rpgMode: boolean;
  setRpgMode: (next: boolean, options?: { syncProfile?: boolean }) => Promise<void>;
  hydrateTheme: (serverTheme: ThemePreference, serverRpgMode?: boolean) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'system_light',
  setTheme: async () => {},
  rpgMode: false,
  setRpgMode: async () => {},
  hydrateTheme: () => {},
});

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemeSyncMount({
  serverTheme,
  serverRpgMode = false,
}: {
  serverTheme: ThemePreference;
  serverRpgMode?: boolean;
}) {
  const { hydrateTheme } = useTheme();
  useEffect(() => {
    hydrateTheme(serverTheme, serverRpgMode);
  }, [serverTheme, serverRpgMode, hydrateTheme]);
  return null;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemePreference>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved =
          localStorage.getItem(THEME_STORAGE_KEY) ||
          localStorage.getItem('18pl-theme');
        if (isValidTheme(saved)) return saved;
      } catch {
        // Ignore storage restrictions
      }
    }
    return 'system_light';
  });

  const [rpgMode, setRpgModeState] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      try {
        return localStorage.getItem(RPG_STORAGE_KEY) === 'true';
      } catch {
        return false;
      }
    }
    return false;
  });

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key === THEME_STORAGE_KEY && isValidTheme(e.newValue)) {
        setThemeState(e.newValue);
        applyThemeToDocument(e.newValue);
      }
      if (e.key === RPG_STORAGE_KEY && e.newValue !== null) {
        setRpgModeState(e.newValue === 'true');
      }
    }
    window.addEventListener('storage', onStorage);

    const probe = document.createElement('div');
    probe.popover = 'hint';
    const supportsHint = probe.popover === 'hint';

    function handleBeforeToggle(event: Event) {
      if (supportsHint) return;
      const e = event as ToggleEvent;
      const target = e.target as HTMLElement | null;
      if (!target || e.newState !== 'open') return;
      if (target.getAttribute('popover') === 'hint' && target.id) {
        const invoker = document.querySelector(`[popovertarget="${CSS.escape(target.id)}"]`);
        if (invoker) {
          target.setAttribute('popover', 'auto');
        }
      }
    }

    function handleToggle(event: Event) {
      const e = event as ToggleEvent;
      const target = e.target as HTMLElement | null;
      if (!target?.id) return;
      const triggers = document.querySelectorAll<HTMLElement>(
        `[popovertarget="${CSS.escape(target.id)}"], [interestfor="${CSS.escape(target.id)}"]`
      );
      triggers.forEach((btn) => {
        btn.setAttribute('aria-expanded', String(e.newState === 'open'));
      });
    }

    document.addEventListener('beforetoggle', handleBeforeToggle, true);
    document.addEventListener('toggle', handleToggle, true);

    return () => {
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('beforetoggle', handleBeforeToggle, true);
      document.removeEventListener('toggle', handleToggle, true);
    };
  }, []);

  const setTheme = useCallback(
    async (next: ThemePreference, options?: { syncProfile?: boolean }) => {
      setThemeState(next);
      applyThemeToDocument(next);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      if (options?.syncProfile) {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          await supabase
            .from('profiles')
            .update({ theme_preference: next })
            .eq('id', user.id);
        }
      }
    },
    []
  );

  const setRpgMode = useCallback(
    async (next: boolean, options?: { syncProfile?: boolean }) => {
      setRpgModeState(next);
      try {
        localStorage.setItem(RPG_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      if (options?.syncProfile) {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          await supabase
            .from('profiles')
            .update({ rpg_mode: next })
            .eq('id', user.id);
        }
      }
    },
    []
  );

  const hydrateTheme = useCallback(
    (serverTheme: ThemePreference, serverRpgMode?: boolean) => {
      if (isValidTheme(serverTheme)) {
        setThemeState(serverTheme);
        applyThemeToDocument(serverTheme);
        try {
          localStorage.setItem(THEME_STORAGE_KEY, serverTheme);
        } catch {
          // Ignore storage errors
        }
      }
      if (typeof serverRpgMode === 'boolean') {
        setRpgModeState(serverRpgMode);
        try {
          localStorage.setItem(RPG_STORAGE_KEY, String(serverRpgMode));
        } catch {
          // Ignore storage errors
        }
      }
    },
    []
  );

  return (
    <ThemeContext.Provider
      value={{ theme, setTheme, rpgMode, setRpgMode, hydrateTheme }}
    >
      {children}
    </ThemeContext.Provider>
  );
}
