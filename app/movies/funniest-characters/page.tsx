import Link from 'next/link';
import Image from 'next/image';
import { getMovieStats, pct } from '@/lib/movieStats';
import { characterLine, rankedMovieCharacters } from '@/components/movies/MovieCharacters';
import { TMDB_IMG } from '@/lib/movies';
import PageHeader from '@/components/layout/PageHeader';
import BreadcrumbJsonLd from '@/components/seo/BreadcrumbJsonLd';
import MovieLists from '@/components/movies/MovieLists';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';

export async function generateMetadata() {
  const top = (await rankedMovieCharacters()).slice(0, 3);
  return {
    title: 'The Funniest Movie Characters, Ranked by Every Joke',
    description: `${top.map(c => `${c.name} (${c.stats.name})`).join(', ')} lead our ranking of comedy movie characters, by comedy WAR: how much each adds over a bench-level character.`,
    alternates: { canonical: `${SITE_URL}/movies/funniest-characters/` },
  };
}

export default async function FunniestMovieCharactersPage() {
  const all = await rankedMovieCharacters();
  const rows = all.slice(0, 50);
  const films = await getMovieStats();
  // Who carries their film, and whose film spreads the jokes around.
  const leads = films.map(s => ({ s, c: [...s.characters].sort((a, b) => b.share - a.share)[0] })).filter(x => x.c);
  const solo = [...leads].sort((a, b) => b.c.share - a.c.share).slice(0, 5);
  const spread = [...leads].sort((a, b) => a.c.share - b.c.share).slice(0, 5);
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'ItemList', name: 'The funniest movie characters',
    itemListElement: rows.slice(0, 30).map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: `${c.name}: ${c.stats.name} (${c.stats.summary.year})` })),
  };
  const Mini = ({ title, items }: { title: string; items: typeof solo }) => (
    <section className="rounded-xl border border-brand-border bg-brand-card p-4 sm:p-5">
      <h2 className="text-lg font-medium text-brand-text-primary mb-3">{title}</h2>
      <ul className="space-y-2">
        {items.map(({ s, c }) => (
          <li key={s.summary.slug} className="flex items-baseline justify-between gap-3 text-sm">
            <Link href={`/movies/${s.summary.slug}`} className="text-brand-text-secondary hover:text-brand-gold min-w-0 truncate">{c.name}, {s.name}</Link>
            <span className="font-mono text-brand-gold">{pct(c.share)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <BreadcrumbJsonLd crumbs={[{ name: 'Movies', path: '/movies' }, { name: 'Funniest characters', path: '/movies/funniest-characters' }]} />
      <PageHeader width="max-w-4xl" label="Movies" title="The funniest movie characters"
        subtitle={`The top ${rows.length} from ${films.length} comedies, by WAR: how much comedy each adds over a bench-level movie character.`} />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-10">
        <ol className="space-y-2.5">
          {rows.map((c, i) => {
            const line = characterLine(c);
            return (
              <li key={`${c.stats.summary.slug}-${c.name}`}>
                <Link href={`/movies/${c.stats.summary.slug}`} className="flex items-center gap-3 sm:gap-4 rounded-xl border border-brand-border bg-brand-card p-4 hover:border-brand-gold/40 transition-colors">
                  <span className={`font-mono text-sm w-6 shrink-0 ${i < 3 ? 'text-brand-gold' : 'text-brand-text-muted'}`}>{i + 1}</span>
                  <span className="relative w-12 h-12 rounded-full overflow-hidden bg-brand-surface border border-brand-border shrink-0">
                    {c.profile_path
                      ? <Image src={`${TMDB_IMG}/w185${c.profile_path}`} alt={c.actor ?? c.name} fill sizes="48px" className="object-cover" />
                      : <span className="absolute inset-0 flex items-center justify-center text-brand-text-muted">{c.name[0]}</span>}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-brand-text-primary font-medium">{c.name}</span>
                    <span className="block text-xs text-brand-text-muted">{c.stats.name} ({c.stats.summary.year}){c.actor ? ` · ${c.actor}` : ''} · {c.jokes} jokes, {pct(c.share)} of the film</span>
                    {line && <span className="text-sm text-brand-text-secondary mt-1 line-clamp-2">&ldquo;{line}&rdquo;</span>}
                  </span>
                  <span className="text-right shrink-0">
                    <span className="block font-mono text-lg text-brand-gold">{c.war.toFixed(1)}</span>
                    <span className="block text-[11px] uppercase tracking-wider text-brand-text-muted">WAR</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Mini title="One-person shows" items={solo} />
          <Mini title="True ensembles: smallest lead share" items={spread} />
        </div>
        <p className="text-xs text-brand-text-muted leading-relaxed">
          Same WAR formula as TV, with baselines set from movie characters, so the two aren&rsquo;t comparable. A joke can be credited to two characters, so shares in a film can add to more than 100%.{' '}
          <Link href="/methodology#movies" className="text-brand-gold hover:underline">How it works</Link>. For TV, see{' '}
          <Link href="/rankings/funniest-characters" className="text-brand-gold hover:underline">the funniest sitcom characters</Link>.
        </p>
        <MovieLists current="/movies/funniest-characters" />
      </div>
    </div>
  );
}
