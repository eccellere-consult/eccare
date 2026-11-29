'use client';

import { useEffect, useRef } from 'react';

/**
 * Folds every <section> inside it down to its heading. Tapping a heading opens that section;
 * tapping again closes it. Used on the elder's Health page, where fourteen sections on one page
 * meant about eleven screens of scrolling: now the elder sees a short list of headings and opens
 * the one wanted. Nothing is removed, and each section keeps working exactly as before, because it
 * is the same markup, only hidden until asked for (styles: `.ec-fold` in app/globals.css).
 *
 * Works on the sections as they are in the page, including ones rendered by other components, so
 * no section had to be rewritten to be foldable.
 */
export function FoldableSections({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = box.current;
    if (!root) return;
    const dress = () =>
      root.querySelectorAll<HTMLElement>('section h2').forEach((h) => {
        const section = h.closest('section');
        if (!section || h.dataset.foldReady) return;
        h.dataset.foldReady = '1';
        h.tabIndex = 0;
        h.setAttribute('role', 'button');
        h.setAttribute('aria-expanded', String(section.hasAttribute('data-open')));
      });
    dress();
    // Sections that arrive later (data still loading) get the same treatment.
    const watch = new MutationObserver(dress);
    watch.observe(root, { childList: true, subtree: true });
    return () => watch.disconnect();
  }, []);

  function toggle(target: EventTarget | null) {
    const heading = (target as HTMLElement | null)?.closest?.('h2');
    const section = heading?.closest('section');
    if (!heading || !section || !box.current?.contains(section)) return;
    const open = section.toggleAttribute('data-open');
    heading.setAttribute('aria-expanded', String(open));
    if (open) section.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  return (
    <div
      ref={box}
      className="ec-fold"
      onClick={(e) => toggle(e.target)}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && (e.target as HTMLElement).tagName === 'H2') {
          e.preventDefault();
          toggle(e.target);
        }
      }}
    >
      {children}
    </div>
  );
}
