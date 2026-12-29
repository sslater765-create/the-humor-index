import Link from 'next/link';
import { getMovieDirectors } from '@/lib/movieStats';
import { formatIndex } from '@/lib/scoring';
import PageHeader from '@/components/layout/PageHeader';
import BreadcrumbJsonLd from '@/components/seo/BreadcrumbJsonLd';
import MovieLists from '@/components/movies/MovieLists';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';

const load = async () => (await getMovieDirectors()).filter(d => d.films.length >= 2);

export async function generateMetadata() {
  const rows = await load();
  const most = [...rows].sort((a, b) => b.films.length - a.films.length)[0];
  return {
    title: 'The Funniest Comedy Movie Directors, Ranked by Every Joke',
    description: `${rows.length} directors with two or more scored comedies, by average Humor Index. ${rows[0].name} leads at ${formatIndex(rows[0].avg)}; ${most.name} has the most films scored, ${most.films.length}.`,
    alternates: { canonical: `${SITE_URL}/movies/directors/` },
  };
}

export default async function MovieDirectorsPage() {
  const rows = await load();
  return (
    <div>
      <BreadcrumbJsonLd crumbs={[{ name: 'Movies', path: '/movies' }, { name: 'Directors', path: '/movies/directors' }]} />
      <PageHeader width="max-w-4xl" label="Movies" title="Comedy movie directors, ranked by every joke"
        subtitle={`The ${rows.length} directors with at least two films on the board, by average Humor Index. Most have only two or three, so small gaps between them mean little.`} />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        <ol className="space-y-3">
          {rows.map((d, i) => (
            <li key={d.slug} className="rounded-xl border border-brand-border bg-brand-card p-4">
              <div className="flex items-baseline gap-4">
                <span className={`font-mono text-sm w-6 shrink-0 ${i < 3 ? 'text-brand-gold' : 'text-brand-text-muted'}`}>{i + 1}</span>
                <Link href={`/people/${d.slug}/`} className="flex-1 min-w-0 text-brand-text-primary font-medium hover:text-brand-gold">{d.name}</Link>
                <span className="text-xs text-brand-text-muted">{d.films.length} films</span>
                <span className="font-mono text-lg text-brand-gold">{formatIndex(d.avg)}</span>
              </div>
              <p className="mt-2 ml-10 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {d.films.map(f => (
                  <Link key={f.summary.slug} href={`/movies/${f.summary.slug}`} className="text-brand-text-secondary hover:text-brand-gold">
                    {f.name} <span className="font-mono text-xs text-brand-text-muted">{formatIndex(f.summary.humor_index)}</span>
                  </Link>
                ))}
              </p>
            </li>
          ))}
        </ol>
        <p className="mt-8 text-xs text-brand-text-muted leading-relaxed">
          A co-directed film counts in full for each director. We choose which films to score, so this covers part of most careers. For TV, see{' '}
          <Link href="/people" className="text-brand-gold hover:underline">sitcom writers and directors</Link>.
        </p>
        <MovieLists current="/movies/directors" className="mt-8" />
      </div>
    </div>
  );
}
