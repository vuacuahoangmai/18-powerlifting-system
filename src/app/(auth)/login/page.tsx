'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, LogIn, Sparkles, Terminal } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { SystemPanel } from '@/components/system-ui/SystemPrimitives';
import { BRAND_NAME, PLATFORM_NAME } from '@/lib/copy/system-copy';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.user) {
        setErrorMsg(
          error?.message || 'Đăng nhập thất bại. Vui lòng kiểm tra lại email hoặc mật khẩu.'
        );
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .maybeSingle();

      if (profile?.role === 'head_coach' || profile?.role === 'assistant_coach') {
        router.push('/coach');
      } else {
        router.push('/');
      }
      router.refresh();
    } catch {
      setErrorMsg('Không thể kết nối tới Hệ Thống. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-8">
      <div className="mb-6 text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--sys-border-strong)] bg-[var(--sys-accent-soft)] px-3.5 py-1 font-hud text-xs font-bold tracking-wider text-[var(--sys-accent)]">
          <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
          {BRAND_NAME} • {PLATFORM_NAME}
        </div>
        <h1 className="font-hud text-4xl font-extrabold text-[var(--sys-text-strong)]">
          Đăng nhập {PLATFORM_NAME}
        </h1>
        <p className="mt-1.5 text-sm text-[var(--sys-text-muted)]">
          Đồng bộ lịch tập, chỉ số cơ thể và tiến độ tuần cùng Coach.
        </p>
      </div>

      <SystemPanel>
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-[var(--sys-red)]/60 bg-[var(--sys-danger-bg)] px-3.5 py-2.5 text-sm text-[var(--sys-danger-text)]"
            >
              <strong className="font-hud text-[var(--sys-red)]">[LƯU Ý] </strong>
              {errorMsg}
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="text-xs font-semibold text-[var(--sys-text)]">
              Email tài khoản
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ten@18trainingsystem.vn"
              className="sys-input w-full rounded-lg px-3.5 py-2.5 placeholder:text-[var(--sys-text-muted)]/60"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className="text-xs font-semibold text-[var(--sys-text)]">
              Mật khẩu
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                enterKeyHint="done"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="sys-input w-full rounded-lg py-2.5 pr-12 pl-3.5 placeholder:text-[var(--sys-text-muted)]/60"
              />
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="sys-compact-btn absolute inset-y-0 right-1 my-auto inline-flex h-10 w-10 items-center justify-center rounded-md text-[var(--sys-text-muted)] hover:text-[var(--sys-accent)]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="sys-glow-btn flex min-h-12 w-full items-center justify-center gap-2 rounded-lg px-4 font-hud text-base font-bold transition disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            {loading ? 'Đang xác thực...' : 'Đăng nhập ngay'}
          </button>
        </form>
      </SystemPanel>

      <div className="mt-5 text-center">
        <p className="text-xs text-[var(--sys-text-muted)]">
          Thành viên mới tham gia {BRAND_NAME}?
        </p>
        <Link
          href="/awakening"
          className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--sys-border-strong)] bg-[var(--sys-accent-soft)] px-4 py-2 font-hud text-sm font-bold text-[var(--sys-accent)] hover:border-[var(--sys-accent)]"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Thiết lập lộ trình mới (/awakening)
        </Link>
      </div>
    </main>
  );
}
