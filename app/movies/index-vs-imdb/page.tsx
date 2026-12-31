import Link from 'next/link';
import { getMovieStats, indexImdbCorrelation, ordinal, placeText, type MovieStats } from '@/lib/movieStats';
import { bestLine, jokeLines, lineSpeaker, featurable, TMDB_IMG } from '@/lib/movies';
import { formatIndex } from '@/lib/scoring';
import Image from 'next/image';
import Header from '@/components/disagree/Header';
import FaceOff, { type FaceOffSide } from '@/components/disagree/FaceOff';
import GapList, { GapKey, type GapItem } from '@/components/disagree/GapList';
import FilmMap from '@/components/disagree/FilmMap';
import BreadcrumbJsonLd from '@/components/seo/BreadcrumbJsonLd';
import MovieLists from '@/components/movies/MovieLists';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';

async function load() {
  const rated = (await getMovieStats()).filter(s => s.imdb);
  const byGap = [...rated].sort((a, b) => b.imdb!.gap - a.imdb!.gap);
  return { rated, under: byGap.slice(0, 10), over: [...byGap].reverse().slice(0, 10), r: indexImdbCorrelation(rated) };
}

export async function generateMetadata() {
  const { rated, under, over } = await load();
  const u = under[0], o = over[0];
  return {
    title: 'Comedy Movies: Humor Index vs IMDb, Where Jokes and Fans Disagree',
    description: `${rated.length} comedy movies ranked by joke scores and by IMDb rating. ${u.name} is #${u.summary.rank} on jokes and ${placeText(u.imdb!.place)} on IMDb; ${o.name} is #${o.summary.rank} and ${placeText(o.imdb!.place)}.`,
    alternates: { canonical: `${SITE_URL}/movies/index-vs-imdb/` },
  };
}

function side(s: MovieStats, heading: string): FaceOffSide {
  // Same pick as the movie leaderboard: the best joke that reads as a spoken line.
  const jokes = [...s.film.jokes].filter(featurable).sort((a, b) => b.score - a.score);
  const j = jokes.find(x => jokeLines(x.text, x.characters).some(l => !l.note && l.speaker)) ?? jokes[0];
  const line = j ? bestLine(j) : undefined;
  return {
    href: `/movies/${s.summary.slug}`, heading, title: s.name, sub: `${s.summary.year} · ${s.summary.director}`,
    image: s.summary.backdrop_path ? `${TMDB_IMG}/w1280${s.summary.backdrop_path}` : null,
    index: `#${s.summary.rank}`, imdb: ordinal(s.imdb!.place.rank), imdbTied: s.imdb!.place.tied, quote: line, who: line ? lineSpeaker(line, j.characters) : undefined,
  };
}

function toItem(s: MovieStats, of: number): GapItem {
  // Ends of the track are first and last place; ties sit at the middle of the tie, as the gap does.
  const at = (place: number) => ((of - place) / (of - 1)) * 100;
  return {
    key: s.summary.slug, href: `/movies/${s.summary.slug}`, title: s.name, sub: String(s.summary.year),
    image: s.summary.poster_path ? `${TMDB_IMG}/w154${s.summary.poster_path}` : null,
    index: at(s.summary.rank), imdb: at(s.summary.rank + s.imdb!.gap),
    indexText: `#${s.summary.rank} (${formatIndex(s.summary.humor_index)})`, imdbText: `${placeText(s.imdb!.place)} (${s.imdb!.rating.toFixed(1)})`,
    gap: String(Math.round(Math.abs(s.imdb!.gap))),
  };
}

export default async function MovieIndexVsImdbPage() {
  const { rated, under, over, r } = await load();
  const strength = Math.abs(r) < 0.2 ? 'almost no relationship' : Math.abs(r) < 0.4 ? 'a weak relationship' : 'a moderate relationship';
  const n = rated.length;
  const both = rated.filter(s => s.summary.rank <= 12 && s.imdb!.place.rank <= 12).sort((a, b) => a.summary.rank - b.summary.rank);
  return (
    <div>
      <BreadcrumbJsonLd crumbs={[{ name: 'Movies', path: '/movies' }, { name: 'Index vs IMDb', path: '/movies/index-vs-imdb' }]} />
      <Header on="movies" title="Where the jokes and the fans disagree on comedy movies">
        IMDb rates the whole movie. We only score the jokes. Here are {n} comedies where you can see the difference.
      </Header>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-14 sm:space-y-20">
        <FaceOff sides={[side(under[0], 'Funniest next to its rating'), side(over[0], 'Best loved next to its jokes')]} />

        <section>
          <h2 className="font-serif italic text-2xl sm:text-4xl text-brand-text-primary">All {n}, on one map</h2>
          <p className="mt-2 mb-6 max-w-2xl text-sm sm:text-base text-brand-text-secondary">
            The two scores have {strength} (r = <span className="font-mono">{r.toFixed(2)}</span>). Gold films rank at least 20 places higher on jokes than on IMDb, white ones at least 20 lower.
          </p>
          <FilmMap initial={under[0].summary.slug} films={rated.map(s => ({
            slug: s.summary.slug, name: s.name, year: s.summary.year, poster: s.summary.poster_path ?? null, hi: s.summary.humor_index,
            imdb: s.imdb!.rating, rank: s.summary.rank, place: placeText(s.imdb!.place), gap: s.imdb!.gap,
          }))} />
        </section>

        <section>
          <GapKey low="last place" high="first" />
          <div className="mt-6 grid gap-12 lg:grid-cols-2">
            <div>
              <h2 className="font-serif italic text-2xl sm:text-3xl text-brand-text-primary mb-1">Funnier than their rating</h2>
              <p className="text-sm text-brand-text-secondary mb-4">High on the Humor Index, low on IMDb.</p>
              <GapList items={under.map(s => toItem(s, n))} unit="places" />
            </div>
            <div>
              <h2 className="font-serif italic text-2xl sm:text-3xl text-brand-text-primary mb-1">Loved for more than the jokes</h2>
              <p className="text-sm text-brand-text-secondary mb-4">High on IMDb, low on the Humor Index.</p>
              <GapList items={over.map(s => toItem(s, n))} unit="places" />
            </div>
          </div>
        </section>

        {both.length >= 3 && (
          <section>
            <h2 className="font-serif italic text-2xl sm:text-3xl text-brand-text-primary mb-1">No argument here</h2>
            <p className="text-sm text-brand-text-secondary mb-5">In the top 12 on both lists.</p>
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4 lg:grid-cols-6">
              {both.slice(0, 6).map(s => (
                <li key={s.summary.slug}>
                  <Link href={`/movies/${s.summary.slug}`} className="group block">
                    <span className="relative block aspect-[2/3] overflow-hidden rounded-lg border border-brand-border bg-brand-card">
                      {s.summary.poster_path && <Image src={`${TMDB_IMG}/w342${s.summary.poster_path}`} alt="" fill sizes="(min-width: 1024px) 180px, 33vw" className="object-cover" />}
                    </span>
                    <span className="mt-2 block text-sm leading-snug text-brand-text-primary group-hover:text-brand-gold">{s.name}</span>
                    <span className="block font-mono text-[11px] text-brand-text-secondary"><span className="text-brand-gold">#{s.summary.rank}</span> · IMDb {placeText(s.imdb!.place)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div>
          <p className="text-xs text-brand-text-muted leading-relaxed max-w-3xl">
            IMDb places are among the {n} movies we&rsquo;ve scored, not all of IMDb. Ratings are rounded to a tenth, so many films tie; a tied film sits at the middle of its tie when we measure the gap.
            Every film here is well liked: a low place on either list is low among good comedies.
          </p>
          <MovieLists current="/movies/index-vs-imdb" className="mt-6" />
        </div>
      </div>
    </div>
  );
}
