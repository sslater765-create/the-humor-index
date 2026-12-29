import Link from 'next/link';
import { getMovieStats, indexImdbCorrelation, placeText, type MovieStats } from '@/lib/movieStats';
import { formatIndex } from '@/lib/scoring';
import PageHeader from '@/components/layout/PageHeader';
import BreadcrumbJsonLd from '@/components/seo/BreadcrumbJsonLd';
import MovieLists from '@/components/movies/MovieLists';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';

async function load() {
  const rated = (await getMovieStats()).filter(s => s.imdb);
  const byGap = [...rated].sort((a, b) => b.imdb!.gap - a.imdb!.gap);
  return { rated, under: byGap.slice(0, 12), over: [...byGap].reverse().slice(0, 12), r: indexImdbCorrelation(rated) };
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

function List({ items }: { items: MovieStats[] }) {
  return (
    <ol className="space-y-2.5">
      {items.map((s, i) => (
        <li key={s.summary.slug}>
          <Link href={`/movies/${s.summary.slug}`} className="flex items-center gap-4 rounded-xl border border-brand-border bg-brand-card p-4 hover:border-brand-gold/40 transition-colors">
            <span className="font-mono text-sm text-brand-text-muted w-6 shrink-0">{i + 1}</span>
            <span className="flex-1 min-w-0">
              <span className="block text-brand-text-primary truncate">{s.name}</span>
              <span className="block text-xs text-brand-text-muted">{s.summary.year}</span>
            </span>
            <span className="text-right shrink-0 text-xs text-brand-text-secondary">
              <span className="block">Index <span className="font-mono text-brand-gold">#{s.summary.rank}</span> <span className="text-brand-text-muted">({formatIndex(s.summary.humor_index)})</span></span>
              <span className="block">IMDb <span className="font-mono text-brand-text-primary">{placeText(s.imdb!.place)}</span> <span className="text-brand-text-muted">({s.imdb!.rating.toFixed(1)})</span></span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

export default async function MovieIndexVsImdbPage() {
  const { rated, under, over, r } = await load();
  const strength = Math.abs(r) < 0.2 ? 'almost no relationship' : Math.abs(r) < 0.4 ? 'a weak relationship' : 'a moderate relationship';
  return (
    <div>
      <BreadcrumbJsonLd crumbs={[{ name: 'Movies', path: '/movies' }, { name: 'Index vs IMDb', path: '/movies/index-vs-imdb' }]} />
      <PageHeader width="max-w-6xl" label="Movies" title="Where the jokes and the fans disagree on comedy movies"
        subtitle={`Across ${rated.length} films, the Humor Index and IMDb ratings correlate at r = ${r.toFixed(2)}: ${strength}. IMDb rates the whole movie. We only score the jokes.`} />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid gap-10 lg:grid-cols-2">
          <section>
            <h2 className="font-serif text-2xl text-brand-text-primary mb-1">Funnier than their rating</h2>
            <p className="text-sm text-brand-text-secondary mb-4">High on the Humor Index, low on IMDb.</p>
            <List items={under} />
          </section>
          <section>
            <h2 className="font-serif text-2xl text-brand-text-primary mb-1">Loved for more than the jokes</h2>
            <p className="text-sm text-brand-text-secondary mb-4">High on IMDb, low on the Humor Index.</p>
            <List items={over} />
          </section>
        </div>
        <p className="mt-8 text-xs text-brand-text-muted leading-relaxed">
          IMDb places are among the {rated.length} movies we&rsquo;ve scored, not all of IMDb. Ratings are rounded to a tenth, so many films tie.
          Every film here is well liked: a low place on either list is low among good comedies. For TV, see{' '}
          <Link href="/rankings/index-vs-imdb" className="text-brand-gold hover:underline">episodes, Index vs IMDb</Link>.
        </p>
        <MovieLists current="/movies/index-vs-imdb" className="mt-8" />
      </div>
    </div>
  );
}
