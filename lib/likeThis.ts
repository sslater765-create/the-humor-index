import { possessive } from './text';
// "Shows like X" / "Movies like X": the recommendation pages at /like/<slug>/.
//
// Every show and movie on the site has a joke-type fingerprint (what share of its
// jokes are character comedy, cringe, wordplay, slapstick...). Two titles match
// when their fingerprints lean the same way relative to the whole catalog: the
// same weighted cosine the Comedy DNA quiz uses. Shows also get a nudge for
// sharing a format (multi-cam, single-cam, animation, sketch), because that
// shapes how a show feels as much as its joke mix does.
//
// Shows still on the earlier scoring model are never recommended to current-model
// titles: their fingerprints come from a different instrument and cluster with
// each other for that reason alone. Their own pages still get matches, and two
// earlier-model shows pair only when they share a format.

import { cache } from 'react';
import fs from 'fs';
import path from 'path';
import { getAllShows } from './data';
import { getMovies, getMovieDna, getMovieBoard, shortTitle } from './movies';
import { DNA_TYPES, TYPE_LABEL, buildWeights, wcos } from './comedyDna';
import { isAwaitingRescore, rankable } from './scale';
import { boardTiers, tierName } from './boardTiers';
import { withIntervals } from './siteStats';
import type { JokeType, ShowFormat } from './types';

export type LikeKind = 'tv' | 'movie';

export interface LikeItem {
  slug: string;
  name: string;
  kind: LikeKind;
  href: string;
  humor_index: number;
  /** Earlier-model show: score not comparable, unranked. */
  legacy: boolean;
  tier?: string;
  rank?: number;
  meta: string;
  image?: string;
  quotesHref: string;
  format?: ShowFormat | 'sketch' | 'animation';
  jokes: number;
  fp: number[];
}

export interface LikePick {
  item: LikeItem;
  /** 0-100 match, same honest scale as Comedy DNA: 50 is neutral. */
  match: number;
  shared: string[];
  sameFormat: boolean;
}

export interface LikePage {
  me: LikeItem;
  /** Signature joke types: what this title does more than the catalog. */
  signature: string[];
  same: LikePick[];
  cross: LikePick[];
}

// 65 films leave room for ten close matches; 18 ranked shows do not.
const SAME_N = { tv: 6, movie: 10 } as const;
const CROSS_N = 3;
const SHRINK_K = 4000;
const FORMAT_WEIGHT = 0.25;

function formatFamily(f?: string): string {
  if (!f) return 'film';
  if (f.startsWith('multi_camera')) return 'multi';
  if (f === 'animation' || f === 'sketch') return f;
  return 'single';
}

const FORMAT_PHRASE: Record<string, string> = {
  multi: 'a multi-camera sitcom',
  single: 'a single-camera comedy',
  animation: 'an animated comedy',
  sketch: 'a sketch show',
};

function readDna(): Record<string, Record<string, number>> {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public', 'data', 'comedy-dna.json'), 'utf-8'));
  } catch {
    return {};
  }
}

function l1(v: number[]): number[] {
  const s = v.reduce((a, b) => a + b, 0) || 1;
  return v.map(x => x / s);
}

export const getLikeCatalog = cache(async (): Promise<LikeItem[]> => {
  const dna = readDna();
  const shows = await getAllShows();
  const ranked = rankable(shows).sort((a, b) => b.humor_index - a.humor_index);
  const { tierOf } = boardTiers(await withIntervals(ranked));
  const out: LikeItem[] = [];

  for (const s of shows) {
    if (s.humor_index <= 0) continue;
    const dist = dna[s.slug];
    if (!dist) continue;
    const legacy = isAwaitingRescore(s.slug);
    const t = tierOf.get(s.slug);
    out.push({
      slug: s.slug,
      name: s.name,
      kind: 'tv',
      href: `/shows/${s.slug}/`,
      humor_index: s.humor_index,
      legacy,
      tier: !legacy && t ? tierName(t) : undefined,
      rank: legacy ? undefined : ranked.findIndex(r => r.slug === s.slug) + 1 || undefined,
      meta: [s.network, s.aired].filter(Boolean).join(' · '),
      image: s.backdrop_path ? `https://image.tmdb.org/t/p/w780${s.backdrop_path}` : undefined,
      quotesHref: `/shows/${s.slug}/best-jokes/`,
      format: s.format,
      jokes: s.total_jokes_analyzed || 1,
      fp: l1(DNA_TYPES.map(k => dist[k] || 0)),
    });
  }

  const movieDna = await getMovieDna();
  const board = (await getMovieBoard()).sort((a, b) => b.humor_index - a.humor_index);
  const mTiers = boardTiers(board).tierOf;
  for (const m of await getMovies()) {
    const dist = movieDna[m.slug];
    if (!dist) continue;
    if (out.some(o => o.slug === m.slug)) continue; // a show already owns this URL
    const t = mTiers.get(m.slug);
    out.push({
      slug: m.slug,
      name: shortTitle(m.title),
      kind: 'movie',
      href: `/movies/${m.slug}/`,
      humor_index: m.humor_index,
      legacy: false,
      tier: t ? tierName(t) : undefined,
      rank: m.rank,
      meta: [String(m.year), m.director ? `dir. ${m.director}` : ''].filter(Boolean).join(' · '),
      image: m.backdrop_path ? `https://image.tmdb.org/t/p/w780${m.backdrop_path}` : undefined,
      quotesHref: `/movies/${m.slug}/quotes/`,
      jokes: m.total_jokes || 1,
      fp: l1(DNA_TYPES.map(k => dist[k] || 0)),
    });
  }
  return out;
});

export const getLikePage = cache(async (slug: string): Promise<LikePage | null> => {
  const all = await getLikeCatalog();
  const me = all.find(i => i.slug === slug);
  if (!me) return null;

  // Centre on the current-model catalog so the earlier model's quirks don't set the baseline.
  const base = all.filter(i => !i.legacy);
  const mean = DNA_TYPES.map((_, d) => base.reduce((s, i) => s + i.fp[d], 0) / (base.length || 1));
  const w = buildWeights(mean);
  const centred = (i: LikeItem) =>
    DNA_TYPES.map((_, d) => (i.jokes * i.fp[d] + SHRINK_K * mean[d]) / (i.jokes + SHRINK_K) - mean[d]);
  const mine = centred(me);

  const signature = DNA_TYPES
    .map((t, d) => ({ t, v: w[d] * mine[d] }))
    .filter(x => x.v > 0)
    .sort((a, b) => b.v - a.v)
    .slice(0, 3)
    .map(x => TYPE_LABEL[x.t as JokeType]);

  const myFormat = formatFamily(me.format);
  const scored = all
    .filter(i => i.slug !== me.slug)
    // Earlier-model shows match each other on the instrument alone, so pair them
    // only when the format agrees too (The Simpsons and Futurama, say).
    .filter(i => !i.legacy || (me.legacy && formatFamily(i.format) === myFormat))
    .map(i => {
      const c = centred(i);
      const sim = wcos(mine, c, w);
      const sameFormat = me.kind === 'tv' && i.kind === 'tv' && formatFamily(i.format) === myFormat;
      const score = sim + (sameFormat ? FORMAT_WEIGHT : 0);
      const shared = DNA_TYPES
        .map((t, d) => ({ t, v: w[d] * Math.min(mine[d], c[d]) }))
        .filter(x => x.v > 0)
        .sort((a, b) => b.v - a.v)
        .slice(0, 2)
        .map(x => TYPE_LABEL[x.t as JokeType]);
      const match = Math.max(2, Math.min(98, Math.round(50 + 48 * Math.tanh(1.8 * sim))));
      return { item: i, score, match, shared, sameFormat };
    })
    .sort((a, b) => b.score - a.score);

  const pick = ({ item, match, shared, sameFormat }: typeof scored[number]): LikePick => ({ item, match, shared, sameFormat });
  return {
    me,
    signature,
    same: scored.filter(x => x.item.kind === me.kind).slice(0, SAME_N[me.kind]).map(pick),
    cross: scored.filter(x => x.item.kind !== me.kind).slice(0, CROSS_N).map(pick),
  };
});

/** One plain sentence on why a pick fits, for the card and the FAQ answer. */
export function pickReason(me: LikeItem, p: LikePick): string {
  const parts: string[] = [];
  if (p.shared.length === 2) parts.push(`leans on ${p.shared[0]} and ${p.shared[1]} like ${me.name} does`);
  else if (p.shared.length === 1) parts.push(`shares ${possessive(me.name)} ${p.shared[0]}`);
  if (p.sameFormat) parts.push(`it's ${FORMAT_PHRASE[formatFamily(p.item.format)]} too`);
  if (!parts.length) return `The closest joke mix to ${me.name} among the ${p.item.kind === 'tv' ? 'shows' : 'movies'} we've scored.`;
  const s = parts.join(', and ');
  return s.charAt(0).toUpperCase() + s.slice(1) + '.';
}

export const kindNoun = (k: LikeKind, plural = true) => (k === 'tv' ? (plural ? 'Shows' : 'Show') : (plural ? 'Movies' : 'Movie'));
