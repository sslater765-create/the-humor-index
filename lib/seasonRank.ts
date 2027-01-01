import { possessive } from './text';
import type { SeasonScore } from './types';
import { formatIndex } from './scoring';
import { ordinal } from './claims';

/**
 * Answers for the "Seasons, Ranked" pages. People search "best season of veep",
 * "futurama seasons ranked" and "when does veep get good", so the page and its
 * search snippet state the answer. Everything is computed from the season
 * scores, so a rescore updates the copy.
 */
export interface SeasonAnswers {
  /** Best first; equal published scores share a rank. */
  ranked: Array<SeasonScore & { rank: number }>;
  best: SeasonScore[];
  worst: SeasonScore[];
  /** Episode-weighted average of the season scores. */
  average: number;
  /** First season at or above that average. */
  getsGood: SeasonScore | null;
}

export function joinNames(xs: Array<string | number>): string {
  const s = xs.map(String);
  if (s.length < 2) return s.join('');
  return `${s.slice(0, -1).join(', ')} and ${s[s.length - 1]}`;
}

export function rankSeasons(seasons: SeasonScore[]): SeasonAnswers | null {
  const scored = seasons.filter(s => s.humor_index > 0);
  if (scored.length === 0) return null;
  const sorted = [...scored].sort((a, b) => b.humor_index - a.humor_index || a.season - b.season);
  const ranked = sorted.map(s => ({ ...s, rank: sorted.findIndex(x => x.humor_index === s.humor_index) + 1 }));
  const weight = (s: SeasonScore) => s.episodes_analyzed || 1;
  const average = scored.reduce((n, s) => n + s.humor_index * weight(s), 0) / scored.reduce((n, s) => n + weight(s), 0);
  const inOrder = [...scored].sort((a, b) => a.season - b.season);
  return {
    ranked,
    best: sorted.filter(s => s.humor_index === sorted[0].humor_index),
    worst: sorted.filter(s => s.humor_index === sorted[sorted.length - 1].humor_index),
    average,
    getsGood: inOrder.find(s => s.humor_index >= average) ?? null,
  };
}

/** "Season 7" or "Seasons 5 and 7". */
export function seasonNames(xs: SeasonScore[]): string {
  return `${xs.length > 1 ? 'Seasons' : 'Season'} ${joinNames(xs.map(s => s.season))}`;
}

/** "Season 7 is the funniest season of Veep, at 98.1 on the Humor Index." */
export function bestSeasonText(name: string, a: SeasonAnswers): string {
  const score = formatIndex(a.best[0].humor_index);
  return a.best.length > 1
    ? `${seasonNames(a.best)} tie as the funniest seasons of ${name}, at ${score} on the Humor Index.`
    : `${seasonNames(a.best)} is the funniest season of ${name}, at ${score} on the Humor Index.`;
}

export function getsGoodText(name: string, a: SeasonAnswers): string {
  if (!a.getsGood) return '';
  const first = [...a.ranked].sort((x, y) => x.season - y.season)[0];
  if (a.getsGood.season === first.season) {
    return `Right away. ${possessive(name)} season ${first.season} scores ${formatIndex(first.humor_index)}, already at or above the show's average season.`;
  }
  return `Season ${a.getsGood.season} is the first to reach the show's average season score (${formatIndex(a.average)}). Season ${first.season} scores ${formatIndex(first.humor_index)}, ${first.rank === a.ranked.length ? 'the lowest of the run' : `${ordinal(first.rank)} of ${a.ranked.length}`}.`;
}
