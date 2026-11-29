'use client';

import { cn } from '@/lib/utils';

/** "Whose is this?" Lets a caregiver choose which parent (or themselves) a screen is showing.
 *  One button per linked elder plus "For myself"; nothing is shown when there is no elder. */
export function ActingForSwitch({
  elders,
  selfId,
  activeId,
  onChange,
  className,
}: {
  elders: { id: string; name: string }[];
  selfId: string;
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  if (elders.length === 0) return null;
  const options = [...elders.map((e) => ({ id: e.id, label: e.name })), { id: selfId, label: 'For myself' }];
  return (
    <div role="group" aria-label="Whose is this?" className={cn('flex w-fit max-w-full flex-wrap items-center gap-1 rounded-xl bg-primary-50 p-1', className)}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={activeId === o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            'min-h-11 min-w-[7rem] flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition-colors',
            activeId === o.id ? 'bg-surface text-primary-900 shadow-sm' : 'text-primary-900/70',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
