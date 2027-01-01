// Film jokes as Comedy DNA face-off jokes, for the one-pair card on a film's
// quotes page: this film's best clean one-liners against one from each other
// film. Picks go into the same saved profile as every other face-off, and a
// film's own record counts toward its match. Server only.
import { cache } from 'react';
import { DNA_TYPES, type QuizJoke } from './comedyDna';
import { getMovie, getMovieDna, getMovieGameJokes } from './movies';

const OWN = 10; // this film's jokes on its page

/** Joke ids repeat across films, so each film gets its own block of ids, clear of TV joke ids. */
function filmBase(slug: string): number {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) % 100_000;
  return 2_000_000_000 + h * 10_000;
}

const all = cache(async (): Promise<Record<string, QuizJoke[]>> => {
  const dna = await getMovieDna();
  const bySlug: Record<string, QuizJoke[]> = {};
  const types: Record<string, Map<number, string[]>> = {};
  const game = (await getMovieGameJokes()).filter(j => !j.explicit && dna[j.slug]).sort((a, b) => b.score - a.score);
  for (const j of game) {
    const list = (bySlug[j.slug] ||= []);
    if (list.length >= OWN) continue;
    if (!types[j.slug]) {
      const d = await getMovie(j.slug);
      types[j.slug] = new Map((d?.jokes ?? []).map(x => [x.id, x.joke_types]));
    }
    const t = types[j.slug].get(j.id) ?? [];
    const vec = DNA_TYPES.map(k => (t.includes(k) ? 1 : 0));
    if (!vec.some(Boolean)) continue;
    list.push({
      id: filmBase(j.slug) + j.id, text: j.text, slug: j.slug, show: `${j.movie} (${j.year})`,
      vec, quot: j.quot ?? undefined, speaker: j.who,
    });
  }
  return bySlug;
});

/** This film's face-off jokes and one from each other film. Empty when the film has too few clean lines. */
export async function getFilmDnaJokes(slug: string): Promise<{ film: QuizJoke[]; others: QuizJoke[] }> {
  const bySlug = await all();
  const film = bySlug[slug] ?? [];
  if (film.length < 3) return { film: [], others: [] };
  const others = Object.entries(bySlug).filter(([s, js]) => s !== slug && js.length).map(([, js]) => js[0]);
  return { film, others };
}
