import { NextResponse } from 'next/server';
import { getAllShows } from '@/lib/data';
import { getMovies, shortTitle } from '@/lib/movies';
import { rankable, isAwaitingRescore } from '@/lib/scale';
import { formatIndex, byHumorIndexDesc } from '@/lib/scoring';
import { ordinal } from '@/lib/claims';
import type { AlertTitle } from '@/lib/showAlert';

/** Every title we know, with its result when it has one. Loaded when someone starts typing in an alert form. */
export const dynamic = 'force-static';

export async function GET() {
  const shows = await getAllShows();
  const films = await getMovies();
  const board = [...rankable(shows)].sort(byHumorIndexDesc);
  const place = new Map(board.map((s, i) => [s.slug, i + 1] as [string, number]));
  const titles: AlertTitle[] = [
    ...shows.filter(s => !place.has(s.slug)).map(s => ({
      name: s.name, slug: s.slug,
      // Scored on the earlier model: there is a page to read, but the alert still makes sense.
      ...(isAwaitingRescore(s.slug) ? { href: `/shows/${s.slug}/` } : {}),
    })),
    ...board.map(s => ({
      name: s.name, slug: s.slug, href: `/shows/${s.slug}/`,
      result: `${formatIndex(s.humor_index)}, ${ordinal(place.get(s.slug)!)} of ${board.length} shows`,
    })),
    ...films.map(m => ({
      name: shortTitle(m.title), slug: m.slug, href: `/movies/${m.slug}/`,
      result: `${formatIndex(m.humor_index)}, ${ordinal(m.rank)} of ${films.length} films`,
    })),
  ];
  return NextResponse.json(titles);
}
