'use client';
// Share one quote: the phone share sheet where there is one, otherwise copy a
// link that opens the list at this quote.
import { useState } from 'react';
import { trackShareClick } from '@/lib/analytics';
import { SITE_URL } from '@/lib/site';
import CopiedCheck from '@/components/ui/CopiedCheck';

export default function QuoteShare({ path, anchor, text, show }: { path: string; anchor: string; text: string; show: string }) {
  const [copied, setCopied] = useState(false);
  const url = `${SITE_URL}${path}#${anchor}`;
  const share = async () => {
    const line = text.length > 180 ? `${text.slice(0, 177)}...` : text;
    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await navigator.share({ title: `${show} quote`, text: `"${line}"`, url });
        trackShareClick('quote_native', url);
        return;
      } catch { /* cancelled: fall through to copy */ }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      trackShareClick('quote_copy', url);
    } catch { /* clipboard blocked */ }
  };
  return (
    <button
      type="button"
      onClick={share}
      className="inline-flex items-center gap-1 rounded-md border border-brand-border px-2 py-1 text-[11px] text-brand-text-muted hover:border-brand-gold hover:text-brand-gold transition-colors"
      aria-label={`Share quote ${anchor.replace('quote-', '#')}`}
    >
      {copied ? <CopiedCheck label="Link copied" /> : 'Share'}
    </button>
  );
}
