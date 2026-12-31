'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { trackEvent } from '@/lib/analytics';

/** Pages that carry this bar; the newsletter bar stays off them so only one thing is pinned. */
export const NEXT_UP_PATHS = /^\/(movies\/[^/]+\/quotes|shows\/[^/]+\/best-jokes|shows\/[^/]+\/characters\/)/;

export default function NextUpBar({ href, label, from }: { href: string; label: string; from: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    // A few screens in: far enough that they are reading, not so far that a long list hides it.
    const on = () => setShow(window.scrollY > 1500);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const visible = show && !closed;
  useEffect(() => {
    document.body.style.paddingBottom = visible ? `${ref.current?.offsetHeight ?? 0}px` : '';
    return () => { document.body.style.paddingBottom = ''; };
  }, [visible]);
  if (!visible) return null;
  return (
    <div ref={ref} className="fixed inset-x-0 bottom-0 z-50 border-t border-brand-border bg-brand-card/95 backdrop-blur-md animate-rise-in">
      <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-2.5 sm:px-6">
        <Link href={href} onClick={() => trackEvent('next_up_click', { from, spot: 'bar', to: href })} className="flex min-w-0 flex-1 items-center gap-2 text-sm">
          <span className="shrink-0 text-brand-text-muted">Up next</span>
          <span className="truncate font-medium text-brand-text-primary">{label}</span>
          <span className="shrink-0 text-brand-gold">→</span>
        </Link>
        <button type="button" onClick={() => setClosed(true)} aria-label="Hide" className="shrink-0 px-2 text-lg leading-none text-brand-text-muted hover:text-brand-text-primary">×</button>
      </div>
    </div>
  );
}
