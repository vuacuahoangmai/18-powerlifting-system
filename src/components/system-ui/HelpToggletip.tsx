'use client';

import React, { useId } from 'react';

export function HelpToggletip({
  label,
  content,
}: {
  label: string;
  content: string;
}) {
  const id = useId();

  return (
    <span className="relative inline-flex items-center align-middle">
      <button
        type="button"
        aria-expanded="false"
        aria-label={`Giải thích: ${label}`}
        {...({
          interestfor: id,
          popovertarget: id,
          popovertargetaction: 'show',
        } as Record<string, string>)}
        className="sys-compact-btn relative inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--sys-border)] bg-[var(--sys-surface-muted)] text-[11px] font-bold text-[var(--sys-accent)] transition hover:border-[var(--sys-accent)] hover:bg-[var(--sys-accent-soft)] before:absolute before:-inset-2 before:content-['']"
      >
        ?
      </button>
      <div
        id={id}
        role="tooltip"
        {...({ popover: 'hint' } as Record<string, string>)}
        className="sys-toggletip"
      >
        <p className="font-hud text-sm font-bold text-[var(--sys-accent)]">{label}</p>
        <p className="mt-1 text-xs leading-relaxed text-[var(--sys-text)]">{content}</p>
      </div>
    </span>
  );
}
