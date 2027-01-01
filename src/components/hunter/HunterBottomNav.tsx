'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  Award,
  ClipboardCheck,
  Dumbbell,
  Flame,
  LogOut,
  Share2,
  Trophy,
  User,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useTheme } from '@/components/system-ui/ThemeProvider';
import { useHunterNavigation } from '@/components/hunter/HunterNavigationShell';
import { BRAND_NAME, PLATFORM_NAME, getSystemTerms } from '@/lib/copy/system-copy';

const NAV_ITEMS = [
  { href: '/', label: 'Tổng quan', icon: Activity },
  { href: '/quests', label: 'Tập luyện', icon: Dumbbell },
  { href: '/checkin', label: 'Check-in', icon: ClipboardCheck },
  { href: '/leaderboard', label: 'Xếp hạng', icon: Trophy },
  { href: '/card', label: 'Thành tích', icon: Share2 },
];

export function HunterMobileTopBar({
  fullName,
  rank,
  streakDays,
}: {
  fullName: string;
  rank: string;
  streakDays: number;
}) {
  const router = useRouter();
  const { rpgMode } = useTheme();
  const { startNavigation } = useHunterNavigation();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--sys-border)] bg-[var(--sys-nav-bg)] backdrop-blur-md lg:hidden">
      <div className="mx-auto flex items-center justify-between gap-2 px-3.5 py-2.5">
        <Link
          href="/"
          prefetch={true}
          onClick={() => startNavigation('/')}
          className="flex min-w-0 items-center gap-2.5"
        >
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--sys-border-strong)] bg-[var(--sys-accent-soft)] font-hud text-base font-extrabold text-[var(--sys-accent)]">
            18
          </span>
          <div className="min-w-0">
            <p className="font-hud text-xs font-bold tracking-wider text-[var(--sys-accent)]">
              {PLATFORM_NAME}
            </p>
            <p className="truncate text-xs font-medium text-[var(--sys-text-strong)]">
              {fullName} • {rpgMode ? `Rank ${rank}` : `Cấp ${rank}`}
            </p>
          </div>
        </Link>

        <div className="flex shrink-0 items-center gap-1.5">
          <Link
            href="/quests"
            prefetch={true}
            onClick={() => startNavigation('/quests')}
            aria-label={`Chuỗi ${streakDays} ngày`}
            className="inline-flex h-10 items-center gap-1 rounded-lg border border-[var(--sys-border)] bg-[var(--sys-surface-muted)] px-2 font-hud text-xs font-bold text-[var(--sys-accent-2)]"
          >
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="tabular-nums">{streakDays}</span>
          </Link>
          <Link
            href="/profile"
            prefetch={true}
            onClick={() => startNavigation('/profile')}
            aria-label="Cài đặt & Hồ sơ"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--sys-border)] bg-[var(--sys-surface-muted)] text-[var(--sys-text)] hover:border-[var(--sys-accent)] hover:text-[var(--sys-accent)]"
          >
            <User className="h-4 w-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Đăng xuất"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--sys-border)] bg-[var(--sys-surface-muted)] text-[var(--sys-text-muted)] hover:border-[var(--sys-red)] hover:text-[var(--sys-red)]"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}

export function HunterResponsiveNav({
  fullName,
  rank,
  level,
  streakDays,
}: {
  fullName: string;
  rank: string;
  level: number;
  streakDays: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { rpgMode } = useTheme();
  const terms = getSystemTerms(rpgMode);
  const { navigatingTo, startNavigation } = useHunterNavigation();

  // Warm up all primary hunter tabs in router cache immediately after mount
  useEffect(() => {
    const routes = ['/', '/quests', '/checkin', '/leaderboard', '/card', '/profile'];
    for (const href of routes) {
      if (href !== pathname) {
        router.prefetch(href);
      }
    }
  }, [pathname, router]);

  const effectivePath = navigatingTo ?? pathname;

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <nav
      aria-label="Điều hướng chính"
      className="safe-bottom-bar fixed inset-x-0 bottom-0 z-40 border-t border-[var(--sys-border)] bg-[var(--sys-nav-bg)] backdrop-blur-md lg:sticky lg:top-0 lg:inset-x-auto lg:bottom-auto lg:flex lg:h-dvh lg:w-64 lg:shrink-0 lg:flex-col lg:border-t-0 lg:border-r lg:p-4"
    >
      {/* Desktop Brand & Member Summary */}
      <div className="hidden lg:block lg:border-b lg:border-[var(--sys-border)] lg:pb-4">
        <Link
          href="/"
          prefetch={true}
          onClick={() => startNavigation('/')}
          className="flex items-center gap-3"
        >
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--sys-border-strong)] bg-[var(--sys-accent-soft)] font-hud text-lg font-extrabold text-[var(--sys-accent)]">
            18
          </span>
          <div>
            <p className="font-hud text-sm font-bold text-[var(--sys-accent)]">
              {PLATFORM_NAME}
            </p>
            <p className="text-xs text-[var(--sys-text-muted)]">{BRAND_NAME}</p>
          </div>
        </Link>

        <div className="mt-4 rounded-xl border border-[var(--sys-border)] bg-[var(--sys-surface-muted)] p-3">
          <p className="truncate text-sm font-semibold text-[var(--sys-text-strong)]">
            {fullName}
          </p>
          <div className="mt-1 flex items-center justify-between text-xs text-[var(--sys-text-muted)]">
            <span>
              {rpgMode ? `Lv.${level} • Rank ${rank}` : `Cấp ${level} • Kỷ luật ${rank}`}
            </span>
            <span className="inline-flex items-center gap-1 font-hud font-bold text-[var(--sys-accent-2)]">
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              {streakDays} ngày
            </span>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <ul className="mx-auto grid max-w-lg grid-cols-5 gap-1 pt-1.5 lg:mx-0 lg:mt-4 lg:flex lg:max-w-none lg:flex-1 lg:flex-col lg:gap-1.5 lg:pt-0">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === '/'
              ? effectivePath === '/'
              : effectivePath.startsWith(item.href);
          const isNavigatingTo = navigatingTo === item.href && pathname !== item.href;
          const navLabel =
            item.href === '/quests' && rpgMode ? 'Nhiệm vụ' : item.label;

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                prefetch={true}
                onClick={() => startNavigation(item.href)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-11 flex-col items-center justify-center rounded-lg border px-1 py-1 text-center transition lg:flex-row lg:justify-start lg:gap-3 lg:px-3.5 lg:py-2.5 lg:text-left ${
                  active
                    ? 'border-[var(--sys-border-strong)] bg-[var(--sys-accent-soft)] text-[var(--sys-accent)] font-semibold'
                    : 'border-transparent text-[var(--sys-text-muted)] hover:bg-[var(--sys-surface-muted)] hover:text-[var(--sys-text-strong)]'
                } ${isNavigatingTo ? 'opacity-80' : ''}`}
              >
                <Icon
                  className={`h-5 w-5 shrink-0 ${isNavigatingTo ? 'animate-pulse' : ''}`}
                  aria-hidden="true"
                />
                <span className="mt-0.5 font-hud text-[11px] font-bold lg:mt-0 lg:text-sm">
                  {navLabel}
                </span>
              </Link>
            </li>
          );
        })}

        <li className="hidden lg:block lg:mt-1">
          <Link
            href="/profile"
            prefetch={true}
            onClick={() => startNavigation('/profile')}
            aria-current={effectivePath.startsWith('/profile') ? 'page' : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-lg border px-3.5 py-2.5 transition ${
              effectivePath.startsWith('/profile')
                ? 'border-[var(--sys-border-strong)] bg-[var(--sys-accent-soft)] text-[var(--sys-accent)] font-semibold'
                : 'border-transparent text-[var(--sys-text-muted)] hover:bg-[var(--sys-surface-muted)] hover:text-[var(--sys-text-strong)]'
            }`}
          >
            <User className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="font-hud text-sm font-bold">
              Cài đặt &amp; Hồ sơ ({terms.memberNoun})
            </span>
          </Link>
        </li>
      </ul>

      <div className="hidden lg:block lg:border-t lg:border-[var(--sys-border)] lg:pt-3">
        <button
          type="button"
          onClick={handleSignOut}
          className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-[var(--sys-border)] bg-[var(--sys-surface-muted)] px-3 text-xs font-semibold text-[var(--sys-text-muted)] hover:border-[var(--sys-red)] hover:text-[var(--sys-red)]"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Đăng xuất
        </button>
      </div>
    </nav>
  );
}

export function PendingAwakeningCard({
  fullName,
  classType,
  status,
  note,
  rpgMode = false,
}: {
  fullName: string;
  classType: string | null;
  status: string;
  note?: string | null;
  rpgMode?: boolean;
}) {
  const isRejected = status === 'rejected';
  const terms = getSystemTerms(rpgMode);

  return (
    <div className="mx-auto flex min-h-[75dvh] max-w-md flex-col justify-center px-4">
      <div className={isRejected ? 'sys-panel-danger rounded-xl p-6' : 'sys-panel rounded-xl p-6'}>
        <div className="flex items-center gap-2 font-hud text-sm font-bold text-[var(--sys-accent)]">
          <Award className="h-4 w-4" aria-hidden="true" />
          {PLATFORM_NAME}
        </div>
        <h1 className="mt-2 font-hud text-2xl font-bold text-[var(--sys-text-strong)]">
          {isRejected
            ? 'Hồ sơ cần bổ sung thông tin'
            : status === 'none'
              ? `Chưa hoàn tất ${terms.onboardingTitle}`
              : 'Đang chờ Coach duyệt lộ trình'}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--sys-text)]">
          Xin chào <strong className="text-[var(--sys-text-strong)]">{fullName}</strong>.
          {isRejected
            ? ` Hồ sơ của bạn cần chỉnh sửa: ${note || 'Vui lòng liên hệ Coach qua Zalo.'}`
            : status === 'none'
              ? ' Bạn chưa gửi thông số ban đầu để Coach thiết lập giáo án 16 tuần.'
              : ` Hồ sơ nhánh ${classType ?? ''} của bạn đã vào hàng đợi duyệt. Ngay khi Coach kích hoạt, lịch tập 16 tuần và Tuần 1 sẽ tự động mở khóa.`}
        </p>

        {status === 'none' && (
          <Link
            href="/awakening"
            className="sys-glow-btn mt-5 flex min-h-11 w-full items-center justify-center rounded-lg font-hud text-sm font-bold"
          >
            {terms.onboardingTitle}
          </Link>
        )}
      </div>
    </div>
  );
}
