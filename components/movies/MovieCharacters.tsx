import Link from 'next/link';
import Image from 'next/image';
import { bestLine, featurable, TMDB_IMG } from '@/lib/movies';
import { getMovieStats, type MovieCharacterStat, type MovieStats } from '@/lib/movieStats';

export type RankedMovieCharacter = MovieCharacterStat & { stats: MovieStats };

/** Every movie character with at least 10 jokes, best WAR first. */
export async function rankedMovieCharacters(): Promise<RankedMovieCharacter[]> {
  return (await getMovieStats())
    .flatMap(stats => stats.characters.filter(c => c.jokes >= 10).map(c => ({ ...c, stats })))
    .sort((a, b) => b.war - a.war);
}

// Lines that shouldn't stand alone as someone's headline on a ranking page.
const SKIP = /years? old|rapist|molest/i;

/** The best-scoring line the character leads. */
export function characterLine(c: RankedMovieCharacter): string {
  const own = [...c.stats.film.jokes].filter(j => featurable(j) && !SKIP.test(j.text) && j.characters[0] === c.name).sort((a, b) => b.score - a.score)[0];
  return own ? bestLine(own) : '';
}

/**
 * Funniest movie characters across every scored film, by WAR on movie
 * baselines. It sits beside the TV list, not inside it.
 */
export default async function MovieCharacters({ limit = 12 }: { limit?: number }) {
  const rows = (await rankedMovieCharacters()).slice(0, limit);
  if (!rows.length) return null;
  return (
    <section className="mt-14">
      <p className="text-[11px] uppercase tracking-[0.25em] text-brand-gold mb-1">Movies</p>
      <h2 className="font-serif text-2xl sm:text-3xl text-brand-text-primary">The funniest movie characters</h2>
      <p className="text-sm text-brand-text-secondary mt-1 mb-4">
        By WAR on movie baselines, so the numbers don&rsquo;t compare with TV.{' '}
        <Link href="/movies/funniest-characters" className="text-brand-gold hover:underline">See the top 50</Link>
      </p>
      <div className="grid sm:grid-cols-2 gap-3">
        {rows.map((c, i) => {
          const line = characterLine(c);
          return (
            <Link key={`${c.stats.summary.slug}-${c.name}`} href={`/movies/${c.stats.summary.slug}/quotes/`}
              className="flex gap-3 rounded-xl border border-brand-border bg-brand-card p-4 hover:border-brand-gold/40 transition-colors">
              <span className="relative w-12 h-12 rounded-full overflow-hidden bg-brand-surface border border-brand-border shrink-0">
                {c.profile_path
                  ? <Image src={`${TMDB_IMG}/w185${c.profile_path}`} alt={c.actor ?? c.name} fill sizes="48px" className="object-cover" />
                  : <span className="absolute inset-0 flex items-center justify-center text-brand-text-muted">{c.name[0]}</span>}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-brand-text-primary font-medium truncate"><span className="font-mono text-xs text-brand-text-muted mr-2">#{i + 1}</span>{c.name}</span>
                <span className="block text-xs text-brand-text-muted truncate">{c.stats.name} ({c.stats.summary.year}){c.actor ? ` · ${c.actor}` : ''} · {c.jokes} jokes</span>
                {line && <span className="text-sm text-brand-text-secondary mt-1 line-clamp-2">&ldquo;{line}&rdquo;</span>}
              </span>
              <span className="font-mono text-sm text-brand-gold shrink-0">{c.war.toFixed(1)}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
