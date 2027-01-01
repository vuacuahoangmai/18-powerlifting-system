'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Check,
  Copy,
  LayoutDashboard,
  Library,
  LogOut,
  Palette,
  Shield,
  Users,
  Zap,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { THEME_OPTIONS, useTheme } from '@/components/system-ui/ThemeProvider';

export function CoachSidebar({
  coachName,
  role,
  pendingCount,
}: {
  coachName: string;
  role: 'head_coach' | 'assistant_coach';
  pendingCount: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  const effectivePath = pendingHref ?? pathname;

  async function handleCopyAwakening() {
    const url = `${window.location.origin}/awakening`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleCycleTheme() {
    const idx = THEME_OPTIONS.findIndex((t) => t.id === theme);
    const next = THEME_OPTIONS[(idx + 1) % THEME_OPTIONS.length];
    await setTheme(next.id, { syncProfile: true });
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  const navLinks = [
    {
      href: '/coach',
      label: 'Command Center',
      icon: LayoutDashboard,
      badge: pendingCount > 0 ? pendingCount : undefined,
      exact: true,
    },
    {
      href: '/coach/hunters',
      label: 'Học viên',
      icon: Users,
      exact: false,
    },
    {
      href: '/coach/quests',
      label: 'Nhiệm vụ Hệ thống',
      icon: Zap,
      exact: false,
    },
    ...(role === 'head_coach'
      ? [
          {
            href: '/coach/templates',
            label: 'Thư viện Giáo án',
            icon: Library,
            exact: false,
          },
        ]
      : []),
  ];

  const currentThemeLabel =
    THEME_OPTIONS.find((t) => t.id === theme)?.label ?? 'Miami Vice';

  return (
    <aside className="flex w-full shrink-0 flex-col border-b border-[var(--sys-border)] bg-[var(--sys-nav-bg)] backdrop-blur-md lg:min-h-dvh lg:w-64 lg:border-r lg:border-b-0">
      <div className="border-b border-[var(--sys-border)] p-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--sys-border-strong)] bg-[var(--sys-accent-soft)] font-hud text-base font-extrabold text-[var(--sys-accent)]">
            18
          </div>
          <div>
            <p className="font-hud text-xs font-bold tracking-wider text-[var(--sys-accent)]">
              THE 18 SYSTEM • ADMIN
            </p>
            <p className="text-xs text-[var(--sys-text-muted)]">18 Training System</p>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between rounded-xl border border-[var(--sys-border)] bg-[var(--sys-surface-muted)] px-3 py-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-[var(--sys-text-strong)]">
              {coachName}
            </p>
            <p className="flex items-center gap-1 font-hud text-[11px] font-bold text-[var(--sys-accent-2)]">
              <Shield className="h-3 w-3" aria-hidden="true" />
              {role === 'head_coach' ? 'Head Coach (Full)' : 'Assistant Coach'}
            </p>
          </div>
        </div>
      </div>

      <nav aria-label="Điều hướng Coach" className="flex-1 p-3">
        <ul className="flex flex-row gap-1.5 overflow-x-auto lg:flex-col">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? effectivePath === item.href
              : effectivePath.startsWith(item.href);

            return (
              <li key={item.href} className="shrink-0">
                <Link
                  href={item.href}
                  prefetch={true}
                  onClick={() => {
                    if (item.href !== pathname) setPendingHref(item.href);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-11 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                    active
                      ? 'border-[var(--sys-border-strong)] bg-[var(--sys-accent-soft)] text-[var(--sys-accent)] font-bold'
                      : 'border-transparent text-[var(--sys-text-muted)] hover:bg-[var(--sys-surface-muted)] hover:text-[var(--sys-text-strong)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="font-hud text-sm font-bold">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="tabular-nums rounded-full bg-amber-500/20 px-2 py-0.5 font-hud text-xs font-bold text-[var(--sys-amber)]">
                      {item.badge}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="space-y-2 border-t border-[var(--sys-border)] p-3">
        <button
          type="button"
          onClick={handleCycleTheme}
          className="flex min-h-10 w-full items-center justify-between gap-2 rounded-lg border border-[var(--sys-border)] bg-[var(--sys-surface-muted)] px-3 text-xs font-medium text-[var(--sys-text)] hover:border-[var(--sys-accent)]"
        >
          <span className="flex items-center gap-1.5 truncate">
            <Palette className="h-3.5 w-3.5 shrink-0 text-[var(--sys-accent)]" aria-hidden="true" />
            <span className="truncate">{currentThemeLabel}</span>
          </span>
          <span className="font-hud text-[11px] font-bold text-[var(--sys-accent)]">Đổi</span>
        </button>

        <button
          type="button"
          onClick={handleCopyAwakening}
          className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-[var(--sys-border-strong)] bg-[var(--sys-accent-soft)] px-3 text-xs font-semibold text-[var(--sys-accent)] hover:border-[var(--sys-accent)]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[var(--sys-green)]" aria-hidden="true" />
              Đã copy link Thiết lập (/awakening)
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy link Thiết lập (/awakening)
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleSignOut}
          className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-[var(--sys-border)] bg-[var(--sys-surface-muted)] px-3 text-xs font-medium text-[var(--sys-text-muted)] hover:border-[var(--sys-red)] hover:text-[var(--sys-red)]"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Đăng xuất
        </button>
      </div>
    </aside>
  );
}
