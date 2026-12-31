import { getAllShows, getCharacters } from './data';
import { getMovies, shortTitle, TMDB_IMG } from './movies';
import { getLikePage } from './likeThis';
import { charImageSrc } from './charImage';
import { characterHref } from './characterPages';

/**
 * Where a reader goes after a quote page. Search sends people to quote pages
 * more than anywhere else, they read for a minute or more, and until now the
 * page gave them nowhere to go. Picks are the closest things to what they just
 * read: the same star, then the same joke mix.
 */
export interface NextItem { href: string; title: string; kicker: string; image?: string | null; score?: string }

export async function nextForMovie(slug: string, n = 3): Promise<NextItem[]> {
  const movies = await getMovies();
  const me = movies.find(m => m.slug === slug);
  if (!me) return [];
  const item = (m: typeof me, kicker: string): NextItem => ({
    href: `/movies/${m.slug}/quotes/`, title: `${shortTitle(m.title)} quotes`, kicker,
    image: m.poster_path ? `${TMDB_IMG}/w342${m.poster_path}` : null, score: m.humor_index.toFixed(1),
  });
  const out = new Map<string, NextItem>();
  const others = movies.filter(m => m.slug !== slug);
  for (const star of me.stars.slice(0, 3)) {
    for (const m of others) if (m.stars.slice(0, 3).includes(star) && !out.has(m.slug)) out.set(m.slug, item(m, `More ${star}`));
  }
  for (const d of me.director.split(/,\s*/).filter(Boolean)) {
    for (const m of others) if (m.director.split(/,\s*/).includes(d) && !out.has(m.slug)) out.set(m.slug, item(m, `Also by ${d}`));
  }
  const like = await getLikePage(slug);
  for (const p of like?.same ?? []) {
    const m = movies.find(x => x.slug === p.item.slug);
    if (m && !out.has(m.slug)) out.set(m.slug, item(m, 'Similar jokes'));
  }
  return Array.from(out.values()).slice(0, n);
}

export async function nextForShow(slug: string, n = 3): Promise<NextItem[]> {
  const shows = await getAllShows();
  const like = await getLikePage(slug);
  return (like?.same ?? []).slice(0, n).map(p => {
    const s = shows.find(x => x.slug === p.item.slug);
    return {
      href: `/shows/${p.item.slug}/best-jokes/`, title: `${p.item.name} quotes`, kicker: 'Similar jokes',
      image: s?.poster_path ? `${TMDB_IMG}/w342${s.poster_path}` : null, score: p.item.legacy ? undefined : p.item.humor_index.toFixed(1),
    };
  });
}

/** From a character: the show's best lines, then the two castmates with the most jokes. */
export async function nextForCharacter(slug: string, name: string): Promise<NextItem[]> {
  const show = (await getAllShows()).find(s => s.slug === slug);
  if (!show) return [];
  const mates = (await getCharacters(slug))
    .filter(c => c.name !== name && (c.total_jokes ?? 0) >= 20 && (c.episodes_appeared ?? 0) >= 3 && characterHref(slug, c.name))
    .sort((a, b) => (b.total_jokes ?? 0) - (a.total_jokes ?? 0)).slice(0, 2);
  return [
    { href: `/shows/${slug}/best-jokes/`, title: `Funniest ${show.name} quotes`, kicker: 'The whole show', image: show.poster_path ? `${TMDB_IMG}/w342${show.poster_path}` : null },
    ...mates.map(c => ({
      href: characterHref(slug, c.name)!, title: `${c.character_full_name || c.name} quotes`, kicker: 'Same cast',
      image: charImageSrc((c as { profile_path?: string | null }).profile_path) ?? null,
    })),
  ];
}
