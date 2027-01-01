import { possessive } from '@/lib/text';
import Link from 'next/link';
import { featurable, filmTime, type MovieJoke } from '@/lib/movies';
import { placeText, pct, type CallbackLink, type MovieStats } from '@/lib/movieStats';

/** Longest waits first, one row per setup so a running gag doesn't fill the list. */
export function topCallbacks(links: CallbackLink[], n: number): CallbackLink[] {
  const seen = new Set<number>();
  return [...links].filter(l => featurable(l.from) && featurable(l.to)).sort((a, b) => b.gap - a.gap)
    .filter(l => (seen.has(l.from.id) ? false : (seen.add(l.from.id), true))).slice(0, n);
}

const mins = (s: number) => `${Math.round(s / 60)} min`;

// The full text, not just the headline line: a payoff often only makes sense with
// the description around it. A joke that is one plain quote loses its quote marks.
const spoken = (j: MovieJoke) => {
  const m = j.text.match(/^(['"])([^'"]+(?:'[a-z][^'"]*)*)\1$/);
  return m ? m[2] : j.text;
};

export function CallbackPair({ link }: { link: CallbackLink }) {
  return (
    <div className="grid sm:grid-cols-[1fr_auto_1fr] gap-2 sm:gap-4 items-center">
      <p className="text-sm text-brand-text-secondary leading-relaxed line-clamp-4">
        <span className="font-mono text-xs text-brand-text-muted mr-2">{filmTime(link.from.t)}</span>{spoken(link.from)}
      </p>
      <p className="font-mono text-xs text-brand-gold whitespace-nowrap">{mins(link.gap)} later →</p>
      <p className="text-sm text-brand-text-primary leading-relaxed line-clamp-4">
        <span className="font-mono text-xs text-brand-text-muted mr-2">{filmTime(link.to.t)}</span>{spoken(link.to)}
      </p>
    </div>
  );
}

/** How much a film calls back to itself, with arcs from setup to payoff. */
export default function CallbackMap({ stats, total }: { stats: MovieStats; total: number }) {
  const { callbacks: cb, film, name } = stats;
  const end = film.laugh_map[film.laugh_map.length - 1]?.end || 1;
  const x = (t: number) => (t / end) * 1000;
  const rows = topCallbacks(cb.links, 4);
  const longest = Math.max(...cb.links.map(l => l.gap), 1);
  const ticks = Array.from({ length: Math.floor(end / 900) + 1 }, (_, i) => i * 15);
  return (
    <section>
      <h2 className="text-xl sm:text-2xl font-semibold text-brand-text-primary">Callbacks</h2>
      <p className="text-sm text-brand-text-secondary mt-1 mb-4">
        {cb.count} of {possessive(name)} {film.jokes.length} jokes ({pct(cb.share)}) build on an earlier one, {placeText(cb.place)} of {total} movies.{' '}
        <Link href="/movies/callbacks" className="text-brand-gold hover:underline">See the ranking</Link>
      </p>
      {rows.length > 0 && (
        <div className="rounded-xl border border-brand-border bg-brand-card p-4 sm:p-5">
          <svg viewBox="0 0 1000 100" preserveAspectRatio="none" className="w-full h-24 sm:h-32" role="img"
            aria-label={`${cb.links.length} callback${cb.links.length === 1 ? '' : 's'} drawn as arcs from setup to payoff across the film`}>
            {cb.links.map(l => {
              const a = x(l.from.t!), b = x(l.to.t!), h = 25 + (l.gap / longest) * 160;
              return <path key={l.to.id} d={`M ${a} 99 Q ${(a + b) / 2} ${99 - h} ${b} 99`} fill="none" stroke="#E8B931"
                strokeOpacity={rows.includes(l) ? 0.95 : 0.35} strokeWidth={rows.includes(l) ? 2 : 1.25} vectorEffect="non-scaling-stroke" />;
            })}
          </svg>
          <div className="relative h-5 border-t border-brand-border">
            {ticks.map(t => <span key={t} className="absolute top-1 text-[11px] text-brand-text-muted" style={{ left: `${(t * 60 / end) * 100}%` }}>{t}m</span>)}
          </div>
          <p className="mt-4 mb-1 text-[11px] uppercase tracking-wider text-brand-text-muted">Longest wait for the payoff</p>
          <ul className="divide-y divide-brand-border">
            {rows.map(l => <li key={l.to.id} className="py-3"><CallbackPair link={l} /></li>)}
          </ul>
          <p className="mt-2 text-xs text-brand-text-muted">
            Arcs run from setup to payoff. Only callbacks at least five minutes apart that we could trace to one earlier joke are drawn ({cb.links.length} here).
          </p>
        </div>
      )}
    </section>
  );
}
