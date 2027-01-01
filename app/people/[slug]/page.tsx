import Link from 'next/link';
import { notFound } from 'next/navigation';
import PageHeader from '@/components/layout/PageHeader';
import { getPeople, getPerson } from '@/lib/people';
import { directorPageSlugs, getMovieDirectors, type MovieDirector } from '@/lib/movieStats';
import { formatIndex } from '@/lib/scoring';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';
export const dynamicParams = false;

export async function generateStaticParams() {
  const slugs = new Set((await getPeople()).map(p => p.slug));
  (await directorPageSlugs()).forEach(s => slugs.add(s));
  return Array.from(slugs).map(slug => ({ slug }));
}

const directorOf = async (slug: string) => (await getMovieDirectors()).find(d => d.slug === slug) ?? null;

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const p = await getPerson(params.slug);
  const d = await directorOf(params.slug);
  const canonical = `${SITE_URL}/people/${params.slug}/`;
  if (!p) {
    if (!d) return {};
    return {
      title: `${d.name} Movies Ranked by Every Joke`,
      description: `${d.films.length} ${d.name} comedies, funniest first: ${d.films.map(f => `${f.name} (${formatIndex(f.summary.humor_index)})`).join(', ')}. ${d.jokes.toLocaleString()} jokes scored.`,
      alternates: { canonical },
    };
  }
  return {
    title: d ? `${p.name}: Every Episode and Movie Ranked by the Humor Index` : `${p.name}: Every Episode Ranked by the Humor Index`,
    description: `${p.name}'s ${p.episodes.length} credited episodes across ${p.shows.join(', ')}, ranked joke by joke. Average Humor Index ${formatIndex(p.avg)}.${d ? ` Also directed ${d.films.map(f => f.name).join(', ')}.` : ''}`,
    alternates: { canonical },
  };
}

function Films({ d }: { d: MovieDirector }) {
  return (
    <ol className="space-y-2.5">
      {d.films.map((f, i) => (
        <li key={f.summary.slug}>
          <Link href={`/movies/${f.summary.slug}/`}
            className="flex items-center gap-4 rounded-xl border border-brand-border bg-brand-card p-4 hover:border-brand-gold/40 transition-colors">
            <span className="font-mono text-sm text-brand-text-muted w-6">{i + 1}</span>
            <span className="flex-1 min-w-0">
              <span className="block text-brand-text-primary truncate">{f.name}</span>
              <span className="block text-xs text-brand-text-muted">{f.summary.year} · #{f.summary.rank} on the movie board · {f.film.jokes.length} jokes</span>
            </span>
            <span className="font-mono text-lg text-brand-gold">{formatIndex(f.summary.humor_index)}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

export default async function PersonPage({ params }: { params: { slug: string } }) {
  const p = await getPerson(params.slug);
  const d = await directorOf(params.slug);
  if (!p) {
    if (!d) notFound();
    return (
      <div>
        <PageHeader width="max-w-3xl" label="People" title={`${d.name} movies, ranked by every joke`}
          subtitle={`${d.films.length} ${d.films.length === 1 ? 'comedy' : 'comedies'} we've scored, ${d.jokes.toLocaleString()} jokes. Average Humor Index ${formatIndex(d.avg)}.`} />
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
          <Films d={d} />
          <p className="mt-6 text-sm"><Link href="/movies/directors" className="text-brand-gold hover:underline">All movie directors →</Link></p>
        </div>
      </div>
    );
  }
  const roles = [p.writerCount ? `wrote ${p.writerCount}` : '', p.directorCount ? `directed ${p.directorCount}` : ''].filter(Boolean).join(' and ');
  return (
    <div>
      <PageHeader width="max-w-3xl" label="People" title={p.name}
        subtitle={`${roles.charAt(0).toUpperCase() + roles.slice(1)} episode${p.episodes.length === 1 ? '' : 's'} we've scored, across ${p.shows.join(', ')}. Average Humor Index ${formatIndex(p.avg)}, ${p.plus >= 0 ? '+' : ''}${p.plus.toFixed(1)} (±${p.plusCi.toFixed(1)}) against the show’s average episode.`} />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        {d && (
          <section className="mb-10">
            <h2 className="font-serif text-2xl text-brand-text-primary mb-1">Movies directed</h2>
            <p className="text-sm text-brand-text-secondary mb-4">Ranked against other movies, so the scores don&rsquo;t compare with the episodes below.</p>
            <Films d={d} />
            <h2 className="font-serif text-2xl text-brand-text-primary mt-10">Episodes</h2>
          </section>
        )}
        <ol className="space-y-2.5">
          {p.episodes.map((e, i) => (
            <li key={`${e.showSlug}-${e.season}-${e.episode}-${e.role}`}>
              <Link href={`/shows/${e.showSlug}/${e.season}/${e.episode}/`}
                className="flex items-center gap-4 rounded-xl border border-brand-border bg-brand-card p-4 hover:border-brand-gold/40 transition-colors">
                <span className="font-mono text-sm text-brand-text-muted w-6">{i + 1}</span>
                <span className="flex-1 min-w-0">
                  <span className="block text-brand-text-primary truncate">{e.title}</span>
                  <span className="block text-xs text-brand-text-muted">{e.show} · S{e.season}E{e.episode} · {e.role === 'writer' ? 'Writer' : 'Director'}</span>
                </span>
                <span className="font-mono text-lg text-brand-gold">{formatIndex(e.hi)}</span>
              </Link>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-sm"><Link href="/people" className="text-brand-gold hover:underline">All writers and directors →</Link></p>
      </div>
    </div>
  );
}
