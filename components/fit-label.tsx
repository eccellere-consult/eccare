'use client';

import { useLayoutEffect, useRef } from 'react';

/**
 * A short label that always fits the space it is given, in any language.
 *
 * The same word is a different width in each script: "Contacts" is 8 letters, its Malayalam and
 * Tamil equivalents are far wider at the same size, and they are single words, so they cannot wrap.
 * In a fixed-width slot (a menu item, a small button) that made labels run into their neighbours.
 *
 * This starts at the size the design asks for and, only if the text is wider than its slot, steps
 * the size down until it fits, never below `min`. Below that it lets the word break, as a last
 * resort, so it can never overlap what is next to it. It measures again when the text, the
 * language or the screen width changes.
 */
export function FitLabel({ children, max = 12, min = 9, className = '' }: { children: string; max?: number; min?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.overflowWrap = 'normal';
      let size = max;
      el.style.fontSize = `${size}px`;
      // scrollWidth is the width the words need; clientWidth is the slot.
      while (size > min && el.scrollWidth > el.clientWidth + 0.5) {
        size -= 0.5;
        el.style.fontSize = `${size}px`;
      }
      if (el.scrollWidth > el.clientWidth + 0.5) el.style.overflowWrap = 'anywhere';
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el.parentElement ?? el);
    return () => watch.disconnect();
  }, [children, max, min]);

  return (
    <span ref={ref} className={`block w-full min-w-0 text-center leading-tight ${className}`} style={{ fontSize: max }}>
      {children}
    </span>
  );
}
