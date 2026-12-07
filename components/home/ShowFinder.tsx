'use client';
// Homepage hero search: type a show or film, go straight to its page.
// Exact title matches jump to the page; anything else falls through to /search.
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { trackEvent } from '@/lib/analytics';

export interface FinderTitle { name: string; href: string }

const norm = (t: string) => t.toLowerCase().replace(/^the\s+/, '').replace(/[^a-z0-9]+/g, ' ').trim();

export default function ShowFinder({ titles, className = '' }: { titles: FinderTitle[]; className?: string }) {
  const router = useRouter();
  const [q, setQ] = useState('');

  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const query = q.trim();
    if (!query) return;
    const n = norm(query);
    const hit = titles.find(t => norm(t.name) === n)
      ?? titles.find(t => norm(t.name).startsWith(n))
      ?? titles.find(t => norm(t.name).includes(n));
    trackEvent('home_show_finder', { query, matched: hit ? hit.href : 'search' });
    router.push(hit ? hit.href : `/search/?q=${encodeURIComponent(query)}`);
  };

  return (
    <form onSubmit={go} role="search" className={`flex w-full sm:w-auto ${className}`}>
      <input
        type="search"
        list="home-show-finder"
        value={q}
        onChange={e => setQ(e.target.value)}
        placeholder="Find your show"
        aria-label="Find a show or movie"
        className="min-w-0 flex-1 sm:w-56 rounded-l-full border border-brand-border bg-brand-card px-4 py-3 text-sm text-brand-text-primary placeholder:text-brand-text-muted focus:border-brand-gold focus:outline-none"
      />
      <datalist id="home-show-finder">
        {titles.map(t => <option key={t.href} value={t.name} />)}
      </datalist>
      <button
        type="submit"
        className="rounded-r-full border border-l-0 border-brand-border bg-brand-card px-4 text-sm font-semibold text-brand-text-primary hover:border-brand-gold hover:text-brand-gold transition-colors"
      >
        Go
      </button>
    </form>
  );
}
