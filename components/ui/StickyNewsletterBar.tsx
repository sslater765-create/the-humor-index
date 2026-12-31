'use client';
import { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { NEXT_UP_PATHS } from './NextUpBar';
import { trackNewsletterSignup } from '@/lib/analytics';

const DISMISS_KEY = 'humor_index_sticky_dismissed';

export default function StickyNewsletterBar() {
  const pathname = usePathname();
  const barRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    try {
      const d = localStorage.getItem(DISMISS_KEY);
      if (d && Date.now() - parseInt(d, 10) < 7 * 24 * 60 * 60 * 1000) {
        setDismissed(true);
        return;
      }
    } catch { /* ignore */ }

    const handleScroll = () => {
      const scrollPercent = window.scrollY / (document.documentElement.scrollHeight - window.innerHeight);
      setVisible(scrollPercent > 0.35);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // The homepage has its own signup under the board; a second ask there is noise.
  // Quote pages pin an "up next" link instead: zero sign-ups came from this bar in a month.
  const hidden = pathname === '/' || NEXT_UP_PATHS.test(pathname) || dismissed || !visible;

  // Reserve room at the bottom so the bar never covers the last thing on the page.
  useEffect(() => {
    if (hidden) { document.body.style.paddingBottom = ''; return; }
    const h = barRef.current?.offsetHeight ?? 0;
    document.body.style.paddingBottom = `${h}px`;
    return () => { document.body.style.paddingBottom = ''; };
  }, [hidden, subscribed]);

  const handleDismiss = () => {
    setDismissed(true);
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch { /* ignore */ }
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    try {
      const resp = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (resp.ok) {
        setSubscribed(true);
        setEmail('');
        trackNewsletterSignup('sticky_bar');
        setTimeout(handleDismiss, 3000);
      }
    } catch { /* ignore */ }
    setLoading(false);
  };

  if (hidden) return null;

  return (
    <div ref={barRef} className="fixed bottom-0 left-0 right-0 z-50 bg-brand-card/95 backdrop-blur-md border-t border-brand-border shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-3 gap-y-2">
        {subscribed ? (
          <p className="text-sm text-brand-gold flex-1">Subscribed! Next issue drops Friday.</p>
        ) : (
          <>
            <p className="text-xs sm:text-sm text-brand-text-secondary sm:whitespace-nowrap flex-1 sm:flex-none">
              <span className="text-brand-gold font-medium">Weekly comedy rankings.</span> Free, no spam.
            </p>
            <form onSubmit={handleSubscribe} className="order-last sm:order-none basis-full sm:basis-auto flex gap-2 sm:min-w-[320px]">
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@email.com"
                required
                aria-label="Email for newsletter"
                className="min-w-0 flex-1 bg-brand-surface border border-brand-border rounded-lg px-3 py-1.5 text-sm text-brand-text-primary placeholder:text-brand-text-secondary focus:outline-none focus:border-brand-gold transition-colors"
              />
              <button
                type="submit"
                disabled={loading}
                className="bg-brand-gold text-black text-sm font-medium px-3 py-1.5 rounded-lg hover:bg-brand-gold-dim transition-colors whitespace-nowrap disabled:opacity-50"
              >
                {loading ? '...' : 'Subscribe'}
              </button>
            </form>
          </>
        )}
        <button
          onClick={handleDismiss}
          className="text-brand-text-muted hover:text-brand-text-primary transition-colors p-1 shrink-0"
          aria-label="Dismiss"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
