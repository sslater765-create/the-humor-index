import Link from 'next/link';
import { getMovieStats, pct } from '@/lib/movieStats';
import { topCallbacks, CallbackPair } from '@/components/movies/CallbackMap';
import PageHeader from '@/components/layout/PageHeader';
import BreadcrumbJsonLd from '@/components/seo/BreadcrumbJsonLd';
import MovieLists from '@/components/movies/MovieLists';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';

const ranked = async () => [...await getMovieStats()].sort((a, b) => b.callbacks.share - a.callbacks.share);

export async function generateMetadata() {
  const rows = await ranked();
  return {
    title: 'Comedy Movies With the Most Callbacks and Running Gags',
    description: `How often ${rows.length} comedy movies build on their own earlier jokes. ${rows[0].name} leads: ${pct(rows[0].callbacks.share)} of its jokes are callbacks. Plus the longest waits between setup and payoff.`,
    alternates: { canonical: `${SITE_URL}/movies/callbacks/` },
  };
}

export default async function MovieCallbacksPage() {
  const rows = await ranked();
  const jokes = rows.reduce((a, s) => a + s.film.jokes.length, 0);
  const cbs = rows.reduce((a, s) => a + s.callbacks.count, 0);
  const longest = rows.flatMap(s => topCallbacks(s.callbacks.links, 1).map(link => ({ s, link })))
    .sort((a, b) => b.link.gap - a.link.gap).slice(0, 10);
  const max = rows[0].callbacks.share || 1;
  return (
    <div>
      <BreadcrumbJsonLd crumbs={[{ name: 'Movies', path: '/movies' }, { name: 'Callbacks', path: '/movies/callbacks' }]} />
      <PageHeader width="max-w-4xl" label="Movies" title="The movies that call back the most"
        subtitle={`${cbs.toLocaleString()} of ${jokes.toLocaleString()} movie jokes (${pct(cbs / jokes)}) build on an earlier joke: a callback, a running gag or a late payoff. ${rows[0].name} does it most.`} />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-12">
        <section>
          <h2 className="font-serif text-2xl text-brand-text-primary mb-1">The longest waits for a payoff</h2>
          <p className="text-sm text-brand-text-secondary mb-4">One per film, by time from setup to payoff.</p>
          <ol className="space-y-3">
            {longest.map(({ s, link }) => (
              <li key={s.summary.slug} className="rounded-xl border border-brand-border bg-brand-card p-4">
                <Link href={`/movies/${s.summary.slug}`} className="block mb-2 text-brand-text-primary font-medium hover:text-brand-gold">
                  {s.name} <span className="text-sm font-normal text-brand-text-muted">({s.summary.year})</span>
                </Link>
                <CallbackPair link={link} />
              </li>
            ))}
          </ol>
        </section>
        <section>
          <h2 className="font-serif text-2xl text-brand-text-primary mb-4">Every movie by callback share</h2>
          <ol className="space-y-2">
            {rows.map(s => (
              <li key={s.summary.slug}>
                <Link href={`/movies/${s.summary.slug}`} className="flex items-center gap-4 rounded-xl border border-brand-border bg-brand-card p-4 hover:border-brand-gold/40 transition-colors">
                  <span className="font-mono text-sm text-brand-text-muted w-8 shrink-0">{s.callbacks.place.rank}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-brand-text-primary truncate">{s.name} <span className="text-sm text-brand-text-muted">({s.summary.year})</span></span>
                    <span className="block text-xs text-brand-text-muted">{s.callbacks.count} of {s.film.jokes.length} jokes · #{s.summary.rank} on the Humor Index</span>
                    <span className="block mt-2 h-1.5 max-w-md rounded-full bg-brand-surface overflow-hidden">
                      <span className="block h-full rounded-full bg-brand-gold/70" style={{ width: `${(s.callbacks.share / max) * 100}%` }} />
                    </span>
                  </span>
                  <span className="font-mono text-lg text-brand-gold shrink-0">{(s.callbacks.share * 100).toFixed(1)}%</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
        <p className="text-xs text-brand-text-muted leading-relaxed">
          The scorer marks a joke as a callback when it depends on an earlier one, including a gag repeated within a scene.
          The setup and payoff pairs are the ones at least five minutes apart that we could trace to a single earlier joke, so longer ones may be missing. For TV, see{' '}
          <Link href="/rankings/running-gags" className="text-brand-gold hover:underline">running gags</Link>.
        </p>
        <MovieLists current="/movies/callbacks" />
      </div>
    </div>
  );
}
