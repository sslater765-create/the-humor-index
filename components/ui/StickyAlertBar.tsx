'use client';
import { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { NEXT_UP_PATHS } from './NextUpBar';
import { ShowAlertForm } from './ShowAlert';
import { trackEvent } from '@/lib/analytics';

const DISMISS_KEY = 'humor_index_sticky_dismissed';
const WEEK = 7 * 24 * 60 * 60 * 1000;

/** One line at the bottom of long pages; the form opens only when asked for. */
export default function StickyAlertBar() {
  const pathname = usePathname();
  const barRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const d = localStorage.getItem(DISMISS_KEY);
      if (d && Date.now() - parseInt(d, 10) < WEEK) { setDismissed(true); return; }
    } catch { /* ignore */ }
    const onScroll = () => {
      setVisible(window.scrollY / (document.documentElement.scrollHeight - window.innerHeight) > 0.35);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // The homepage and the request page have their own ask; quote pages pin an "up next" link instead.
  const hidden = pathname === '/' || pathname.startsWith('/request') || NEXT_UP_PATHS.test(pathname) || dismissed || (!visible && !open);

  // Reserve room at the bottom so the bar never covers the last thing on the page.
  useEffect(() => {
    document.body.style.paddingBottom = hidden ? '' : `${barRef.current?.offsetHeight ?? 0}px`;
    return () => { document.body.style.paddingBottom = ''; };
  }, [hidden, open]);

  const remember = () => { try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch { /* ignore */ } };

  if (hidden) return null;
  return (
    <div ref={barRef} className="fixed bottom-0 left-0 right-0 z-50 border-t border-brand-border bg-brand-card/95 shadow-lg backdrop-blur-md">
      <div className="mx-auto max-w-3xl px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <p className="min-w-0 flex-1 text-sm text-brand-text-secondary">
            <span className="font-medium text-brand-text-primary">Favorite show missing?</span> We&apos;ll email you when it&apos;s scored.
          </p>
          {!open && (
            <button type="button" onClick={() => { setOpen(true); trackEvent('show_alert_open', { source: 'bar' }); }}
              className="shrink-0 rounded-lg bg-brand-gold px-3 py-1.5 text-sm font-medium text-black hover:bg-brand-gold-dim">Pick one</button>
          )}
          <button type="button" onClick={() => { setDismissed(true); remember(); }} aria-label="Dismiss"
            className="shrink-0 p-1 text-lg leading-none text-brand-text-muted hover:text-brand-text-primary">×</button>
        </div>
        {open && <div className="mt-3"><ShowAlertForm source="bar" onDone={remember} /></div>}
      </div>
    </div>
  );
}
