import React from 'react';
import Link from 'next/link';
import { WifiOff } from 'lucide-react';

export default function OfflineFallbackPage() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-5 text-center">
      <div className="sys-panel w-full rounded-2xl p-6">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--sys-amber)]/40 bg-amber-500/10 text-[var(--sys-amber)]">
          <WifiOff className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-4 font-hud text-xs font-bold tracking-wider text-[var(--sys-accent)]">
          THE 18 SYSTEM • CHẾ ĐỘ NGOẠI TUYẾN
        </p>
        <h1 className="mt-1 font-hud text-2xl font-extrabold text-[var(--sys-text-strong)]">
          Mất kết nối mạng
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--sys-text-muted)]">
          Trang bạn vừa mở chưa được lưu sẵn trong bộ nhớ đệm. Các buổi tập bạn đã mở
          trước khi vào phòng gym vẫn có thể xem và ghi hiệp tập bình thường — dữ liệu sẽ
          tự động đồng bộ ngay khi có 4G/Wi-Fi.
        </p>
        <div className="mt-5 flex flex-col gap-2.5">
          <Link
            href="/quests"
            className="sys-glow-btn flex min-h-11 w-full items-center justify-center rounded-lg font-hud text-sm font-bold"
          >
            Quay lại lịch tập đã lưu
          </Link>
          <Link
            href="/"
            className="flex min-h-11 w-full items-center justify-center rounded-lg border border-[var(--sys-border)] bg-[var(--sys-surface-muted)] font-hud text-sm font-bold text-[var(--sys-text)]"
          >
            Về trang Tổng quan
          </Link>
        </div>
      </div>
    </div>
  );
}
