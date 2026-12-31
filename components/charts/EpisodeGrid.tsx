'use client';
import { useState } from 'react';
import Link from 'next/link';
import type { EpisodeScore, ShowScore } from '@/lib/types';
import { formatIndex } from '@/lib/scoring';
import { isAwaitingRescore } from '@/lib/scale';
import { trackEvent } from '@/lib/analytics';
import ShareButton from '../ui/ShareButton';

type Mode = 'index' | 'imdb';
interface Band { min: number; bg: string; fg: string; label: string }

// Gold is the Index, white is IMDb, as on the Index vs IMDb pages. Red is the
// one alarm colour, for the bottom band only.
const GOLD: [string, string][] = [['#7E2A2A', '#FFE3E0'], ['#5E4517', '#F5E6C0'], ['#9A6D17', '#FFFFFF'], ['#E8B931', '#14100A'], ['#FFE9A8', '#14100A']];
const WHITE: [string, string][] = [['#7E2A2A', '#FFE3E0'], ['#3C3C3C', '#E4E4E4'], ['#5F5F5F', '#FFFFFF'], ['#ADADAD', '#111111'], ['#F2F2F2', '#111111']];
const bands = (cuts: number[], ramp: [string, string][], unit: (n: number) => string): Band[] =>
  ramp.map(([bg, fg], i) => ({ bg, fg, min: i === 0 ? -Infinity : cuts[i - 1], label: i === 0 ? `under ${unit(cuts[0])}` : `${unit(cuts[i - 1])}+` }));

/** Every episode as a tile with its score: seasons across, episodes down. */
export default function EpisodeGrid({ episodes, show }: { episodes: EpisodeScore[]; show: ShowScore }) {
  const [mode, setMode] = useState<Mode>('index');
  const hasImdb = episodes.some(e => e.imdb_rating);
  // Shows on the earlier model score about 15 points lower across the board.
  const scale = mode === 'imdb'
    ? bands([7, 7.5, 8, 8.5], WHITE, n => n.toFixed(1))
    : bands(isAwaitingRescore(show.slug) ? [70, 75, 80, 85] : [85, 90, 95, 98], GOLD, String);
  const value = (e: EpisodeScore) => (mode === 'imdb' ? e.imdb_rating || 0 : e.humor_index);
  const bandOf = (v: number) => [...scale].reverse().find(b => v >= b.min)!;

  const seasons = Array.from(new Set(episodes.map(e => e.season))).sort((a, b) => a - b)
    .map(n => ({ n, eps: episodes.filter(e => e.season === n).sort((a, b) => a.episode_number - b.episode_number) }));
  const scored = episodes.filter(e => value(e) > 0);
  const used = scale.map(b => ({ ...b, count: scored.filter(e => bandOf(value(e)) === b || bandOf(value(e)).min === b.min).length }));
  const pick = (m: Mode) => { setMode(m); trackEvent('episode_grid_mode', { mode: m, show: show.slug }); };

  return (
    <div className="bg-brand-card border border-brand-border rounded-xl p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <p className="text-lg font-medium text-brand-text-primary">Every episode, scored</p>
          <p className="text-sm text-brand-text-secondary mt-0.5">Seasons across, episodes down. Pick one to see its jokes.{seasons.length > 7 && <span className="sm:hidden"> Swipe for seasons 8 to {seasons[seasons.length - 1].n}.</span>}</p>
        </div>
        <div className="flex items-center gap-2">
          {hasImdb && (
            <div className="inline-flex rounded-lg border border-brand-border bg-brand-dark p-0.5" role="group" aria-label="Score shown">
              {([['index', 'Humor Index'], ['imdb', 'IMDb']] as [Mode, string][]).map(([m, label]) => (
                <button key={m} type="button" onClick={() => pick(m)} aria-pressed={mode === m}
                  className={`rounded-md px-3 py-1.5 text-xs transition-colors ${mode === m ? 'bg-brand-text-primary text-brand-dark font-medium' : 'text-brand-text-secondary hover:text-brand-text-primary'}`}>
                  {label}
                </button>
              ))}
            </div>
          )}
          <ShareButton targetId="episode-grid" filename={`${show.name}-episodes`} />
        </div>
      </div>

      <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
        {/* Few seasons keep sensible tile widths; many seasons scroll sideways on a phone. */}
        <div id="episode-grid" className="grid gap-[3px] pb-1" style={{ gridTemplateColumns: `repeat(${seasons.length}, minmax(40px, 150px))` }}>
          {seasons.map(s => (
            <div key={s.n} className="flex flex-col gap-[3px]">
              <span className="pb-1 text-center font-mono text-[11px] text-brand-text-muted">S{s.n}</span>
              {s.eps.map(e => {
                const v = value(e), b = v > 0 ? bandOf(v) : null;
                const text = v > 0 ? (mode === 'imdb' ? v.toFixed(1) : formatIndex(v)) : '–';
                const name = `S${e.season}E${e.episode_number} ${e.title}`;
                return (
                  <Link key={e.episode_number} href={`/shows/${show.slug}/${e.season}/${e.episode_number}`} prefetch={false}
                    title={`${name}: ${text}`} aria-label={`${name}, ${mode === 'imdb' ? 'IMDb' : 'Humor Index'} ${text}`}
                    className="flex h-7 min-h-0 items-center justify-center rounded-[4px] font-mono text-[11px] font-medium transition-shadow hover:ring-2 hover:ring-brand-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-text-primary"
                    style={{ backgroundColor: b?.bg ?? 'transparent', color: b?.fg ?? '#8A8A8A' }}>
                    {text}
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-brand-text-secondary">
        {used.map(b => (
          <li key={b.label} className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-[3px]" style={{ backgroundColor: b.bg }} />
            {b.label} <span className="font-mono text-brand-text-muted">{b.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
