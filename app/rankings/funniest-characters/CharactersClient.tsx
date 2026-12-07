'use client';
import { useState, useMemo } from 'react';
import { characterHref } from '@/lib/characterPages';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';

export interface WarCharacter {
  name: string;
  showName: string;
  showSlug: string;
  showFormat: string;
  war: number;
  warPerEpisode: number;
  totalJokes: number;
  episodesAppeared: number;
  showTotalEpisodes: number;
  avgCraft: number;
  avgImpact: number;
  qualityIndex: number;
}

type SortMode = 'total_war' | 'war_per_ep' | 'quality_index';
type Tier = 'all' | 'main' | 'recurring' | 'guest';
type FormatFilter = 'all' | 'single_camera' | 'multi_camera_live' | 'multi_camera_sweetened' | 'hybrid';

const FORMAT_FILTER_LABEL: Record<FormatFilter, string> = {
  all: 'All formats',
  single_camera: 'Single-cam',
  multi_camera_live: 'Multi-cam (live)',
  multi_camera_sweetened: 'Multi-cam (laugh track)',
  hybrid: 'Hybrid',
};

const TIER_LABEL: Record<Tier, string> = {
  all: 'All characters',
  main: 'Main cast',
  recurring: 'Recurring',
  guest: 'Guest / minor',
};

const TIER_DESCRIPTION: Record<Tier, string> = {
  all: 'Every character with at least 10 jokes analyzed.',
  main: 'Appears in 70%+ of a show\'s episodes — the core ensemble.',
  recurring: 'Appears in 30–70% of episodes — regular supporting players.',
  guest: 'Appears in under 30% of episodes — one-offs and short arcs.',
};

function classifyTier(c: WarCharacter): Tier {
  // Show-proportional: anyone in 70%+ of the show's episodes is main cast.
  // (Michael Scott left The Office in S7 — 149/201 = 74% — still main cast.)
  // Falls back to absolute thresholds when we don't know show total.
  const total = c.showTotalEpisodes;
  if (total > 0) {
    const ratio = c.episodesAppeared / total;
    if (ratio >= 0.7) return 'main';
    if (ratio >= 0.3) return 'recurring';
    return 'guest';
  }
  if (c.episodesAppeared >= 200 || c.totalJokes >= 1000) return 'main';
  if (c.episodesAppeared >= 25) return 'recurring';
  return 'guest';
}

export default function CharactersClient({ characters, ascending = false }: { characters: WarCharacter[]; ascending?: boolean }) {
  const [sortMode, setSortMode] = useState<SortMode>('total_war');
  const [tier, setTier] = useState<Tier>('all');
  const [showSlug, setShowSlug] = useState<string>('all');
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all');

  // Unique shows present in the data, sorted alphabetically
  const shows = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of characters) {
      if (!map.has(c.showSlug)) map.set(c.showSlug, c.showName);
    }
    return Array.from(map.entries())
      .map(([slug, name]) => ({ slug, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [characters]);

  const availableFormats = useMemo(() => {
    return Array.from(new Set(characters.map(c => c.showFormat))) as FormatFilter[];
  }, [characters]);

  const baseList = useMemo(() => {
    let list = characters;
    if (showSlug !== 'all') list = list.filter(c => c.showSlug === showSlug);
    if (formatFilter !== 'all') list = list.filter(c => c.showFormat === formatFilter);
    if (tier !== 'all') list = list.filter(c => classifyTier(c) === tier);
    return list;
  }, [characters, showSlug, formatFilter, tier]);

  const filtered = useMemo(() => {
    const sorted = [...baseList].sort((a, b) => {
      if (ascending) {
        // Sort by quality (craft+impact)/2 ascending — least funny first.
        // WAR is 0-floored so it's useless for ranking the bottom.
        const qa = (a.avgCraft + a.avgImpact) / 2;
        const qb = (b.avgCraft + b.avgImpact) / 2;
        return qa - qb;
      }
      if (sortMode === 'quality_index') return b.qualityIndex - a.qualityIndex;
      return sortMode === 'total_war' ? b.war - a.war : b.warPerEpisode - a.warPerEpisode;
    });
    return sorted.slice(0, 30);
  }, [baseList, sortMode, ascending]);

  // Two-tower view: side-by-side leaderboards for Total WAR vs WAR/ep
  const towerList = useMemo(() => {
    const byTotal = [...baseList].sort((a, b) => b.war - a.war).slice(0, 10);
    const byPerEp = [...baseList].sort((a, b) => b.warPerEpisode - a.warPerEpisode).slice(0, 10);
    return { byTotal, byPerEp };
  }, [baseList]);

  const maxValueForBar = useMemo(() => {
    if (!filtered.length) return 1;
    if (sortMode === 'quality_index') return filtered[0].qualityIndex;
    return sortMode === 'total_war' ? filtered[0].war : filtered[0].warPerEpisode;
  }, [filtered, sortMode]);

  return (
    <div>
      {/* Section heading */}
      <div className="mb-5">
        <p className="text-xs uppercase tracking-widest text-brand-gold mb-1">Most Valuable Characters of All Time</p>
        <p className="text-sm text-brand-text-muted">
          Career WAR (Wins Above Replacement) — total comedic value across every episode.
        </p>
      </div>

      {/* Toggles */}
      <div className="flex flex-wrap gap-3 mb-5">
        {/* Sort mode */}
        <div className="flex gap-1 p-1 bg-brand-surface border border-brand-border rounded-lg">
          {([
            { key: 'total_war', label: 'Total WAR' },
            { key: 'war_per_ep', label: 'WAR / Episode' },
            { key: 'quality_index', label: 'Per-joke Quality' },
          ] as const).map(opt => (
            <button
              key={opt.key}
              onClick={() => setSortMode(opt.key)}
              className={`text-xs px-3 py-1.5 rounded-md transition-ui ${
                sortMode === opt.key
                  ? 'bg-brand-gold text-black font-medium'
                  : 'text-brand-text-secondary hover:text-brand-text-primary'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Show filter */}
        <div className="flex items-center gap-2 p-1 bg-brand-surface border border-brand-border rounded-lg">
          <label htmlFor="show-filter" className="text-xs text-brand-text-muted pl-2">Show:</label>
          <select
            id="show-filter"
            value={showSlug}
            onChange={e => setShowSlug(e.target.value)}
            className="text-xs bg-transparent text-brand-text-primary py-1 pr-2 pl-1 focus:outline-none cursor-pointer"
          >
            <option value="all">All shows</option>
            {shows.map(s => (
              <option key={s.slug} value={s.slug}>{s.name}</option>
            ))}
          </select>
        </div>

        {/* Format filter */}
        <div className="flex items-center gap-2 p-1 bg-brand-surface border border-brand-border rounded-lg">
          <label htmlFor="format-filter" className="text-xs text-brand-text-muted pl-2">Format:</label>
          <select
            id="format-filter"
            value={formatFilter}
            onChange={e => setFormatFilter(e.target.value as FormatFilter)}
            className="text-xs bg-transparent text-brand-text-primary py-1 pr-2 pl-1 focus:outline-none cursor-pointer"
          >
            <option value="all">{FORMAT_FILTER_LABEL.all}</option>
            {availableFormats.map(f => (
              <option key={f} value={f}>{FORMAT_FILTER_LABEL[f]}</option>
            ))}
          </select>
        </div>

        {/* Tier */}
        <div className="flex gap-1 p-1 bg-brand-surface border border-brand-border rounded-lg">
          {(['all', 'main', 'recurring', 'guest'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTier(t)}
              className={`text-xs px-3 py-1.5 rounded-md transition-ui ${
                tier === t
                  ? 'bg-brand-gold text-black font-medium'
                  : 'text-brand-text-secondary hover:text-brand-text-primary'
              }`}
            >
              {TIER_LABEL[t]}
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs text-brand-text-muted mb-4">{TIER_DESCRIPTION[tier]}</p>

      {/* Main ranked leaderboard with horizontal bars */}
      <div className="space-y-2 mb-12">
        {/* initial={false}: rows are visible in the server HTML; only filter and sort changes animate. */}
        <AnimatePresence mode="popLayout" initial={false}>
          {filtered.map((c, i) => {
            const value = sortMode === 'total_war' ? c.war
              : sortMode === 'war_per_ep' ? c.warPerEpisode
              : c.qualityIndex;
            // Below-replacement characters carry a negative WAR; the bar floors at zero width
            // even though the number itself keeps its sign.
            const pct = maxValueForBar > 0 ? Math.max((value / maxValueForBar) * 100, 0) : 0;
            return (
              <motion.div
                key={`${c.name}-${c.showSlug}`}
                layout
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
              >
                <Link
                  href={characterHref(c.showSlug, c.name) ?? `/shows/${c.showSlug}/`}
                  className="relative block bg-brand-card border border-brand-border rounded-xl p-4 hover:border-brand-gold/40 transition-colors group overflow-hidden"
                >
                  {/* Background bar */}
                  <div
                    className="absolute inset-y-0 left-0 w-full origin-left bg-brand-gold/5 border-r border-brand-gold/20 transition-transform duration-300 ease-out"
                    style={{ transform: `scaleX(${pct / 100})` }}
                    aria-hidden="true"
                  />
                  <div className="relative flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <span className={`font-mono text-sm w-8 text-right ${i < 3 ? 'text-brand-gold font-medium' : 'text-brand-text-muted'}`}>
                        {i + 1}
                      </span>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-brand-text-primary font-medium group-hover:text-brand-gold transition-colors">{c.name}</span>
                          <span className="text-xs text-brand-text-muted">{c.showName}</span>
                        </div>
                        <div className="flex gap-3 mt-1 text-xs text-brand-text-muted">
                          <span>{c.totalJokes.toLocaleString()} jokes</span>
                          <span>{c.episodesAppeared} eps</span>
                          {sortMode === 'total_war' && <span>{c.warPerEpisode.toFixed(2)} WAR/ep</span>}
                          {sortMode === 'war_per_ep' && <span>{c.war.toFixed(1)} total WAR</span>}
                          {sortMode === 'quality_index' && <span>{c.war.toFixed(1)} total WAR</span>}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-mono text-lg text-brand-gold font-medium">{value.toFixed(sortMode === 'total_war' ? 1 : 2)}</span>
                      <p className="text-[11px] text-brand-text-muted uppercase tracking-widest">
                        {sortMode === 'total_war' ? 'WAR' : sortMode === 'war_per_ep' ? 'WAR/ep' : 'Quality'}
                      </p>
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {filtered.length === 0 && (
          <p className="text-brand-text-muted text-center py-8 text-sm">No characters match this filter.</p>
        )}
      </div>

      {/* Two-tower comparison */}
      <div className="mb-10">
        <p className="text-xs uppercase tracking-widest text-brand-gold mb-1">Head-to-Head: Volume vs Efficiency</p>
        <p className="text-sm text-brand-text-muted mb-4">
          Who racked up the most total value versus who delivered the most value per appearance.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Total WAR tower */}
          <div className="bg-brand-card border border-brand-border rounded-xl p-4">
            <div className="flex items-baseline justify-between mb-3">
              <p className="text-xs uppercase tracking-widest text-brand-text-primary font-medium">Most Total WAR</p>
              <p className="text-[11px] uppercase tracking-widest text-brand-text-muted">Volume</p>
            </div>
            <div className="space-y-1.5">
              {towerList.byTotal.map((c, i) => {
                const pct = towerList.byTotal[0].war > 0 ? (c.war / towerList.byTotal[0].war) * 100 : 0;
                return (
                  <Link
                    key={`tw-total-${c.name}-${c.showSlug}`}
                    href={characterHref(c.showSlug, c.name) ?? `/shows/${c.showSlug}/`}
                    className="relative block px-3 py-2 rounded-lg bg-brand-surface/50 hover:bg-brand-surface transition-colors group overflow-hidden"
                  >
                    <div
                      className="absolute inset-y-0 left-0 bg-brand-gold/10"
                      style={{ width: `${pct}%` }}
                      aria-hidden="true"
                    />
                    <div className="relative flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className={`font-mono text-xs w-5 text-right shrink-0 ${i < 3 ? 'text-brand-gold' : 'text-brand-text-muted'}`}>{i + 1}</span>
                        <div className="min-w-0">
                          <div className="text-sm text-brand-text-primary group-hover:text-brand-gold transition-colors truncate">{c.name}</div>
                          <div className="text-[11px] text-brand-text-muted truncate">{c.showName}</div>
                        </div>
                      </div>
                      <span className="font-mono text-sm text-brand-gold shrink-0">{c.war.toFixed(1)}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* WAR/ep tower */}
          <div className="bg-brand-card border border-brand-border rounded-xl p-4">
            <div className="flex items-baseline justify-between mb-3">
              <p className="text-xs uppercase tracking-widest text-brand-text-primary font-medium">Most WAR per Episode</p>
              <p className="text-[11px] uppercase tracking-widest text-brand-text-muted">Efficiency</p>
            </div>
            <div className="space-y-1.5">
              {towerList.byPerEp.map((c, i) => {
                const pct = towerList.byPerEp[0].warPerEpisode > 0 ? (c.warPerEpisode / towerList.byPerEp[0].warPerEpisode) * 100 : 0;
                return (
                  <Link
                    key={`tw-perep-${c.name}-${c.showSlug}`}
                    href={characterHref(c.showSlug, c.name) ?? `/shows/${c.showSlug}/`}
                    className="relative block px-3 py-2 rounded-lg bg-brand-surface/50 hover:bg-brand-surface transition-colors group overflow-hidden"
                  >
                    <div
                      className="absolute inset-y-0 left-0 bg-brand-gold/10"
                      style={{ width: `${pct}%` }}
                      aria-hidden="true"
                    />
                    <div className="relative flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className={`font-mono text-xs w-5 text-right shrink-0 ${i < 3 ? 'text-brand-gold' : 'text-brand-text-muted'}`}>{i + 1}</span>
                        <div className="min-w-0">
                          <div className="text-sm text-brand-text-primary group-hover:text-brand-gold transition-colors truncate">{c.name}</div>
                          <div className="text-[11px] text-brand-text-muted truncate">{c.showName}</div>
                        </div>
                      </div>
                      <span className="font-mono text-sm text-brand-gold shrink-0">{c.warPerEpisode.toFixed(2)}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
