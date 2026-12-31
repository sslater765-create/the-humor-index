'use client';
import { useState } from 'react';
import Link from 'next/link';
import { trackEvent } from '@/lib/analytics';

export interface AgreementShow { slug: string; name: string; r: number; n: number; /** SVG path, one zero-length stroke per episode */ dots: string }

/**
 * Left: how closely the Index and IMDb voters agree inside each show.
 * Right: the episodes behind that number, both sides as places within the show.
 */
export default function ShowAgreement({ shows, initial }: { shows: AgreementShow[]; initial: string }) {
  const [slug, setSlug] = useState(initial);
  const s = shows.find(x => x.slug === slug) ?? shows[0];
  const pick = (k: string) => { setSlug(k); trackEvent('imdb_show_pick', { show: k }); };
  const max = 0.7, zero = 30; // zero line at 30% leaves room for negatives
  const word = s.r >= 0.45 ? 'Fans and jokes often pick the same episodes.' : s.r >= 0.25 ? 'Some overlap, with plenty of arguments.' : s.r >= 0.1 ? 'Little overlap.' : s.r > -0.1 ? 'No real pattern: knowing one tells you almost nothing about the other.' : 'If anything, they pull in opposite directions.';
  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
      <div>
        <div className="grid grid-cols-[8.5rem_1fr_3rem] sm:grid-cols-[11rem_1fr_3rem] gap-x-3 pb-2 text-[11px] text-brand-text-muted">
          <span /><span className="relative"><span className="absolute" style={{ left: `${zero}%` }}>agree →</span></span><span className="text-right font-mono">r</span>
        </div>
        <ul>
          {shows.map(x => {
            const w = (Math.abs(x.r) / max) * (100 - zero), on = x.slug === s.slug;
            return (
              <li key={x.slug}>
                <button type="button" onClick={() => pick(x.slug)} aria-pressed={on}
                  className={`grid w-full grid-cols-[8.5rem_1fr_3rem] sm:grid-cols-[11rem_1fr_3rem] items-center gap-x-3 rounded-md py-1.5 text-left transition-colors ${on ? 'bg-brand-card' : 'hover:bg-brand-surface'}`}>
                  <span className={`truncate pl-2 text-sm ${on ? 'text-brand-text-primary font-medium' : 'text-brand-text-secondary'}`}>{x.name}</span>
                  <span className="relative h-4">
                    <span className="absolute inset-y-0 w-px bg-[#666]" style={{ left: `${zero}%` }} />
                    <span className={`absolute inset-y-0.5 rounded-[2px] ${on ? 'bg-brand-text-primary' : 'bg-[#777]'}`} style={{ left: `${x.r >= 0 ? zero : zero - w}%`, width: `${Math.max(w, 0.6)}%` }} />
                  </span>
                  <span className="pr-2 text-right font-mono text-xs text-brand-text-secondary">{x.r.toFixed(2).replace('-', '−')}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="lg:sticky lg:top-24 lg:self-start">
        <p className="text-lg text-brand-text-primary">{s.name} <span className="text-sm text-brand-text-muted">{s.n} episodes</span></p>
        <p className="mt-1 mb-4 min-h-[2.5rem] text-sm text-brand-text-secondary" aria-live="polite">{word}{s.n < 30 && ` Only ${s.n} episodes, so read it loosely.`}</p>
        <div className="relative aspect-square max-h-[440px] w-full border-b border-l border-brand-border">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" role="img" aria-label={`${s.name} episodes by IMDb place and Humor Index place, correlation ${s.r.toFixed(2)}`}>
            <path d="M0 100L100 0" stroke="#3a3a3a" strokeWidth="1" strokeDasharray="4 5" vectorEffect="non-scaling-stroke" />
            <path d={s.dots} stroke="#E8B931" strokeOpacity="0.8" strokeWidth="8" strokeLinecap="round" vectorEffect="non-scaling-stroke" fill="none" />
          </svg>
          <span className="absolute left-3 top-2 text-xs text-brand-text-secondary">Jokes love it, fans don&rsquo;t</span>
          <span className="absolute bottom-2 right-3 text-xs text-brand-text-secondary">Fans love it, jokes don&rsquo;t</span>
        </div>
        <div className="mt-2 flex justify-between text-xs text-brand-text-muted"><span>↑ Humor Index</span><span>IMDb rating →</span></div>
        <Link href={`/shows/${s.slug}/episodes-ranked`} className="mt-4 inline-flex text-sm text-brand-gold hover:underline">Every {s.name} episode, ranked →</Link>
      </div>
    </div>
  );
}
