import Image from 'next/image';
import Link from 'next/link';

export interface GapItem {
  key: string; href: string; title: string; sub: string; image?: string | null;
  /** Where each side puts it, 0 (last) to 100 (first). */
  index: number; imdb: number;
  indexText: string; imdbText: string;
  /** Size of the disagreement, in places or percentile points. */
  gap: string;
}

/**
 * One row per disagreement: a track from last to first, a gold dot where the
 * Index puts it, a white dot where IMDb voters do. The bar between is the gap.
 */
export default function GapList({ items, unit, wide = false }: { items: GapItem[]; unit: string; wide?: boolean }) {
  return (
    <ol className="divide-y divide-brand-border border-y border-brand-border">
      {items.map(r => {
        const lo = Math.min(r.index, r.imdb), hi = Math.max(r.index, r.imdb);
        const up = r.index > r.imdb;
        return (
          <li key={r.key}>
            <Link href={r.href} className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 py-3.5">
              <span className={`relative block shrink-0 overflow-hidden rounded-md bg-brand-surface ${wide ? 'w-20 sm:w-24 aspect-video' : 'w-12 aspect-[2/3]'}`}>
                {r.image && <Image src={r.image} alt="" fill sizes={wide ? '96px' : '48px'} className="object-cover" />}
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] leading-snug text-brand-text-primary transition-colors group-hover:text-brand-gold line-clamp-2">{r.title}</span>
                <span className="block text-xs text-brand-text-muted truncate">{r.sub}</span>
                <span className="relative mt-2.5 block h-3" aria-hidden="true">
                  <span className="absolute inset-x-0 top-1/2 h-px bg-brand-border" />
                  <span className="absolute top-1/2 h-[3px] -translate-y-1/2" style={{ left: `${lo}%`, width: `${hi - lo}%`, background: up ? 'linear-gradient(90deg, rgba(245,245,245,.25), #E8B931)' : 'linear-gradient(90deg, #E8B931, rgba(245,245,245,.8))' }} />
                  <span className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-brand-text-primary bg-brand-dark" style={{ left: `${r.imdb}%` }} />
                  <span className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-gold" style={{ left: `${r.index}%` }} />
                </span>
                <span className="mt-1.5 flex flex-wrap gap-x-3 font-mono text-[11px] sm:text-xs">
                  <span className="text-brand-gold"><span className="sr-only">Humor Index </span>{r.indexText}</span>
                  <span className="text-brand-text-secondary">IMDb {r.imdbText}</span>
                </span>
              </span>
              <span className="w-12 text-right">
                <span className="block font-mono text-xl leading-none text-brand-text-primary">{r.gap}</span>
                <span className="block mt-1 text-[11px] text-brand-text-muted">{unit}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

export function GapKey({ low, high }: { low: string; high: string }) {
  return (
    <p className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-brand-text-secondary">
      <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-brand-gold" />Humor Index</span>
      <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-full border-2 border-brand-text-primary" />IMDb voters</span>
      <span className="text-brand-text-muted">Left is {low}, right is {high}.</span>
    </p>
  );
}
