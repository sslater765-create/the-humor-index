import path from 'path';
import fs from 'fs';
import { getMovies, getMovie, getMovieBoard, shortTitle, type MovieDetail, type MovieJoke, type MovieSummary } from './movies';
import { boardTiers } from './boardTiers';
import { getPeople, personSlug } from './people';

/**
 * Everything on a movie page that needs the rest of the board to mean
 * something: ranks, shares against the average movie, character WAR, callback
 * links. All computed from the published film files, so a new film updates
 * every page on the next build.
 */

/** A joke scoring this or more (craft and impact averaged) counts as elite. */
export const ELITE = 8.5;

/**
 * Movie WAR uses the TV formula with movie baselines, because movie jokes
 * score higher on average and the TV baseline would flatter every lead.
 * Replacement: 25th percentile of average joke score among characters with 10
 * to 50 jokes. Median: all characters with 10 or more. Fixed from the first 65
 * films so a new film doesn't move old numbers. Not comparable to TV WAR.
 */
export const MOVIE_WAR = { replacement: 6.986, median: 7.189, k: 30 };

export interface MovieCharacterStat {
  name: string; jokes: number; avg: number; war: number;
  /** Share of the film's jokes this character is credited on, 0 to 1. */
  share: number;
  actor?: string; profile_path?: string | null;
}
export interface DnaRow { type: string; share: number; board: number; count: number }
export interface CallbackLink { from: MovieJoke; to: MovieJoke; gap: number }
export interface Placed { rank: number; tied: boolean }
export interface MovieStats {
  film: MovieDetail; summary: MovieSummary; name: string;
  elite: { count: number; share: number; place: Placed };
  callbacks: { count: number; share: number; place: Placed; links: CallbackLink[] };
  /** gap: places the Index ranks it above (+) or below (-) IMDb, ties averaged. */
  imdb: { rating: number; votes: number; place: Placed; of: number; gap: number } | null;
  dna: DnaRow[];
  /** The joke type it uses most out of proportion to other movies. */
  signature: (DnaRow & { lift: number }) | null;
  characters: MovieCharacterStat[];
  tier: number; tierSize: number; ci: [number, number] | null;
}

const place = (v: number, all: number[]): Placed => ({
  rank: 1 + all.filter(x => x > v).length,
  tied: all.filter(x => x === v).length > 1,
});
const midRank = (v: number, all: number[]) => 1 + all.filter(x => x > v).length + (all.filter(x => x === v).length - 1) / 2;

export const ordinal = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};
/** "4th" or "tied 7th". */
export const placeText = (p: Placed) => `${p.tied ? 'tied ' : ''}${ordinal(p.rank)}`;
export const pct = (x: number) => `${Math.round(x * 100)}%`;

function readData<T>(file: string, fallback: T): T {
  try { return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public', 'data', file), 'utf-8')); } catch { return fallback; }
}

function characterStats(film: MovieDetail): MovieCharacterStat[] {
  const map = new Map<string, number[]>();
  for (const j of film.jokes) {
    // Same credit rule as the film files: the first two people named.
    for (const n of Array.from(new Set(j.characters.slice(0, 2)))) map.set(n, [...(map.get(n) ?? []), j.score]);
  }
  const known = new Map(film.characters.map(c => [c.name, c]));
  const { replacement, median, k } = MOVIE_WAR;
  // "Ray Stantz" is credited as "Dr. Raymond Stantz": fall back to the surname
  // when exactly one cast entry ends with it.
  const last = (x: string) => x.toLowerCase().replace(/\(.*?\)/g, '').trim().split(/\s+/).pop() ?? '';
  const bySurname = (name: string) => {
    if (!name.includes(' ') || last(name).length < 4) return undefined;
    const hits = film.cast.filter(x => last(x.character) === last(name));
    return hits.length === 1 ? { actor: hits[0].name, profile_path: hits[0].profile_path } : undefined;
  };
  return Array.from(map.entries()).map(([name, s]) => {
    const n = s.length, sum = s.reduce((a, b) => a + b, 0);
    const own = known.get(name);
    const c = own?.actor ? own : bySurname(name);
    return {
      name, jokes: n, avg: sum / n, share: n / film.jokes.length,
      war: n * Math.max((sum + k * median) / (n + k) - replacement, 0),
      actor: c?.actor, profile_path: c?.profile_path,
    };
  }).sort((a, b) => b.war - a.war || b.jokes - a.jokes);
}

async function build(): Promise<MovieStats[]> {
  const summaries = await getMovies();
  const films: { s: MovieSummary; d: MovieDetail }[] = [];
  for (const s of summaries) { const d = await getMovie(s.slug); if (d) films.push({ s, d }); }
  const imdb = readData<Record<string, { rating: number; votes: number }>>('movie-imdb.json', {});
  const linkData = readData<Record<string, { id: number; from: number }[]>>('movie-callbacks.json', {});
  const board = (await getMovieBoard()).sort((a, b) => b.humor_index - a.humor_index);
  const { tierOf, sizes } = boardTiers(board);

  const typeCount = (js: MovieJoke[]) => {
    const c = new Map<string, number>();
    js.forEach(j => { const t = j.joke_types[0]; if (t) c.set(t, (c.get(t) ?? 0) + 1); });
    return c;
  };
  const all = typeCount(films.flatMap(f => f.d.jokes));
  const allN = Array.from(all.values()).reduce((a, b) => a + b, 0) || 1;

  const eliteOf = (d: MovieDetail) => d.jokes.filter(j => j.score >= ELITE).length;
  const cbOf = (d: MovieDetail) => d.jokes.filter(j => j.callback).length;
  const eliteShares = films.map(f => eliteOf(f.d) / f.d.jokes.length);
  const cbShares = films.map(f => cbOf(f.d) / f.d.jokes.length);
  const rated = films.filter(f => imdb[f.s.slug]);
  const ratings = rated.map(f => imdb[f.s.slug].rating);
  const ratedHi = rated.map(f => f.s.humor_index);

  return films.map(({ s, d }, i) => {
    const mine = typeCount(d.jokes);
    const n = Array.from(mine.values()).reduce((a, b) => a + b, 0) || 1;
    const dna = Array.from(mine.entries())
      .map(([type, count]) => ({ type, count, share: count / n, board: (all.get(type) ?? 0) / allN }))
      .sort((a, b) => b.share - a.share);
    const sig = dna.filter(x => x.count >= 6 && x.board > 0).map(x => ({ ...x, lift: x.share / x.board })).sort((a, b) => b.lift - a.lift)[0];
    const byId = new Map(d.jokes.map(j => [j.id, j]));
    const links = (linkData[s.slug] ?? []).flatMap(l => {
      const from = byId.get(l.from), to = byId.get(l.id);
      return from?.t != null && to?.t != null && to.t > from.t ? [{ from, to, gap: to.t - from.t }] : [];
    });
    const r = imdb[s.slug];
    const b = board.find(x => x.slug === s.slug);
    const tier = tierOf.get(s.slug) ?? 0;
    return {
      film: d, summary: s, name: shortTitle(s.title),
      elite: { count: eliteOf(d), share: eliteShares[i], place: place(eliteShares[i], eliteShares) },
      callbacks: { count: cbOf(d), share: cbShares[i], place: place(cbShares[i], cbShares), links },
      imdb: r ? { ...r, place: place(r.rating, ratings), of: rated.length, gap: midRank(r.rating, ratings) - midRank(s.humor_index, ratedHi) } : null,
      dna,
      signature: sig && sig.lift >= 1.25 ? sig : null,
      characters: characterStats(d),
      tier, tierSize: tier ? sizes[tier - 1] : 0,
      ci: b?.ci_95_low != null && b?.ci_95_high != null ? [b.ci_95_low, b.ci_95_high] : null,
    };
  });
}

// One build renders every film page; do the board-wide work once per process.
let memo: Promise<MovieStats[]> | null = null;
export const getMovieStats = () => (memo ??= build());
export const getMovieStat = async (slug: string) => (await getMovieStats()).find(x => x.summary.slug === slug) ?? null;

/** Pearson r between Humor Index and IMDb rating across rated films. */
export function indexImdbCorrelation(stats: MovieStats[]): number {
  const xs = stats.filter(s => s.imdb).map(s => [s.summary.humor_index, s.imdb!.rating]);
  const n = xs.length || 1;
  const mx = xs.reduce((a, x) => a + x[0], 0) / n, my = xs.reduce((a, x) => a + x[1], 0) / n;
  const cov = xs.reduce((a, x) => a + (x[0] - mx) * (x[1] - my), 0);
  const sx = Math.sqrt(xs.reduce((a, x) => a + (x[0] - mx) ** 2, 0)), sy = Math.sqrt(xs.reduce((a, x) => a + (x[1] - my) ** 2, 0));
  return sx && sy ? cov / (sx * sy) : 0;
}

export interface MovieDirector { slug: string; name: string; films: MovieStats[]; avg: number; jokes: number }

/** Every credited film director. A co-directed film counts in full for each. */
export async function getMovieDirectors(): Promise<MovieDirector[]> {
  const map = new Map<string, MovieDirector>();
  for (const m of await getMovieStats()) {
    for (const name of m.summary.director.split(/,\s*/).filter(Boolean)) {
      const slug = personSlug(name);
      const d = map.get(slug) ?? { slug, name, films: [], avg: 0, jokes: 0 };
      d.films.push(m);
      map.set(slug, d);
    }
  }
  const out = Array.from(map.values());
  for (const d of out) {
    d.films.sort((a, b) => a.summary.rank - b.summary.rank);
    d.avg = d.films.reduce((a, f) => a + f.summary.humor_index, 0) / d.films.length;
    d.jokes = d.films.reduce((a, f) => a + f.film.jokes.length, 0);
  }
  return out.sort((a, b) => b.avg - a.avg);
}

let tvPeople: Promise<Set<string>> | null = null;
/** Directors with a page under /people/: two scored films, or TV credits too. */
export async function directorPageSlugs(): Promise<Set<string>> {
  tvPeople ??= getPeople().then(ps => new Set(ps.map(p => p.slug)));
  const tv = await tvPeople;
  return new Set((await getMovieDirectors()).filter(d => d.films.length >= 2 || tv.has(d.slug)).map(d => d.slug));
}
