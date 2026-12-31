import React from 'react';
import { redirect } from 'next/navigation';
import { requireCoachProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { TemplateLibraryClient } from '@/components/coach/TemplateLibraryClient';

export default async function CoachTemplatesPage() {
  const { profile } = await requireCoachProfile();

  if (profile.role !== 'head_coach') {
    redirect('/coach');
  }

  const supabase = await createClient();
  const { data: templates } = await supabase
    .from('program_templates')
    .select('*')
    .order('class_type', { ascending: true })
    .order('created_at', { ascending: true });

  return (
    <div className="space-y-5">
      <header>
        <p className="font-hud text-xs font-bold tracking-wider text-[var(--sys-accent)]">
          THƯ VIỆN GIÁO ÁN MẪU
        </p>
        <h1 className="mt-1 font-hud text-2xl font-extrabold text-[var(--sys-text-strong)]">
          Thư viện Giáo án (3 Nhánh × Giai đoạn)
        </h1>
        <p className="mt-1 text-sm text-[var(--sys-text-muted)]">
          Hệ thống tự động clone các mẫu này khi duyệt hồ sơ mới hoặc khi học viên bước sang giai đoạn mới.
        </p>
      </header>

      <TemplateLibraryClient templates={templates ?? []} coachId={profile.id} />
    </div>
  );
}
