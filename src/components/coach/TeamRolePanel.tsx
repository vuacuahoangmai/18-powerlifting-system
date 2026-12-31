'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shield } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useSystemToast } from '@/components/system-ui/SystemToastProvider';
import { SystemHeaderTag, SystemPanel } from '@/components/system-ui/SystemPrimitives';

interface TeamMember {
  id: string;
  full_name: string;
  role: string;
}

export function TeamRolePanel({
  members,
  currentUserId,
}: {
  members: TeamMember[];
  currentUserId: string;
}) {
  const router = useRouter();
  const { pushToast } = useSystemToast();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleRoleChange(userId: string, nextRole: 'assistant_coach' | 'hunter') {
    setBusyId(userId);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc('coach_set_member_role', {
        p_user_id: userId,
        p_role: nextRole,
      });
      if (error) throw error;
      pushToast({
        title: '[THÔNG BÁO HỆ THỐNG]',
        message: `Đã cập nhật phân quyền thành ${nextRole}.`,
        tone: 'quest',
      });
      router.refresh();
    } catch (err: unknown) {
      pushToast({
        title: '[CẢNH BÁO]',
        message: err instanceof Error ? err.message : 'Không thể đổi quyền',
        tone: 'warning',
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <SystemPanel>
      <SystemHeaderTag label="Phân quyền đội ngũ (Head Coach)" />
      <p className="mt-2 text-xs text-[var(--sys-text-muted)]">
        Assistant Coach chỉ xem danh sách, chỉ số check-in và đánh dấu đã nhắc check form Zalo; không sửa được chương trình hay giáo án.
      </p>
      <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
        {members
          .filter((m) => m.id !== currentUserId)
          .map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-[var(--sys-border)] bg-[var(--sys-surface-muted)] px-3 py-2"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[var(--sys-text-strong)]">{m.full_name}</p>
                <p className="flex items-center gap-1 font-hud text-[11px] font-bold uppercase text-[var(--sys-accent-2)]">
                  <Shield className="h-3 w-3" aria-hidden="true" />
                  {m.role}
                </p>
              </div>
              {m.role !== 'head_coach' && (
                <button
                  type="button"
                  disabled={busyId === m.id}
                  onClick={() =>
                    handleRoleChange(
                      m.id,
                      m.role === 'assistant_coach' ? 'hunter' : 'assistant_coach'
                    )
                  }
                  className="sys-compact-btn shrink-0 rounded border border-[var(--sys-border)] bg-[var(--sys-surface)] px-2.5 py-1 font-hud text-xs font-bold text-[var(--sys-accent)] hover:border-[var(--sys-accent)]"
                >
                  {m.role === 'assistant_coach' ? 'Hạ xuống Thành viên' : 'Cấp Assistant'}
                </button>
              )}
            </div>
          ))}
      </div>
    </SystemPanel>
  );
}
