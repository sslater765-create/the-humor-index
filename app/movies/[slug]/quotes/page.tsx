import Link from 'next/link';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import { getMovies, getMovie, jokeLines, bestLine, featurable, filmTime, shortTitle, TMDB_IMG } from '@/lib/movies';
import NextUp from '@/components/ui/NextUp';
import { nextForMovie } from '@/lib/nextUp';
import WatchClip from '@/components/ui/WatchClip';
import { MOVIE_CLIPS } from '@/lib/clips';
import { jokeClips } from '@/lib/jokeClips';
import AdSlot from '@/components/ads/AdSlot';
import CopyQuote from '@/components/movies/CopyQuote';
import { SITE_URL } from '@/lib/site';
import QuickPick from '@/components/comedy-dna/QuickPick';
import { getFilmDnaJokes } from '@/lib/dnaFilm';

export const dynamic = 'force-static';

export async function generateStaticParams() {
  return (await getMovies()).map(m => ({ slug: m.slug }));
}

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const m = await getMovie(params.slug);
  if (!m) return {};
  const name = shortTitle(m.title);
  const best = [...m.jokes].filter(featurable).sort((a, b) => b.score - a.score)[0];
  const n = Math.min(m.total_jokes, 50);
  return {
    title: `${name} Quotes: The ${n} Funniest Lines, Ranked`,
    description: `"${best ? bestLine(best).slice(0, 110) : ''}" Every line in ${m.title} (${m.year}) scored for craft and impact and ranked, from the funniest down.`,
    alternates: { canonical: `${SITE_URL}/movies/${m.slug}/quotes/` },
  };
}

export default async function MovieQuotesPage({ params }: { params: { slug: string } }) {
  const m = await getMovie(params.slug);
  if (!m) notFound();
  const name = shortTitle(m.title);
  // Lines that are only a description of action read badly in a quote list.
  const ranked = [...m.jokes]
    .filter(j => jokeLines(j.text, j.characters).some(l => !l.note))
    .sort((a, b) => b.score - a.score);
  const characters = m.characters.filter(c => c.jokes >= 5).slice(0, 8);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${name} quotes ranked`,
    itemListElement: ranked.slice(0, 20).map((j, i) => ({
      '@type': 'ListItem', position: i + 1,
      item: { '@type': 'Quotation', text: bestLine(j), spokenByCharacter: j.characters[0] ? { '@type': 'Person', name: j.characters[0] } : undefined },
    })),
  };

  const TOP = 50;
  const all = await getMovies();
  const rank = all.find(x => x.slug === m.slug)?.rank;
  const next = await nextForMovie(m.slug);
  const clip = MOVIE_CLIPS[m.slug];
  // One face-off, a few lines in: this film's jokes against other films'.
  const dna = await getFilmDnaJokes(m.slug);
  const clips = jokeClips(m.slug, ranked.map(j => ({ key: j.id, text: j.text, score: j.score })));
  const row = (j: typeof ranked[number], i: number) => {
    const lines = jokeLines(j.text, j.characters);
    return (
      <li key={j.id}>
        {i === 5 && dna.film.length > 0 && (
          <QuickPick jokes={[...dna.film, ...dna.others]} focus={m.slug} source="movie_quotes" className="my-8"
            title={`Is ${name} your kind of funny?`}
            subtitle={`Pick the funnier line. A few picks and every film and show here gets a match for your taste.`} />
        )}
        {i === 10 && <AdSlot placement="in-article" className="my-6" />}
        {i === 20 && <NextUp items={next} from="movie-quotes" spot="inline" heading={`More like ${name}`} className="my-8" />}
        <div className="rounded-xl border border-brand-border bg-brand-card p-4 flex gap-4">
          <span className="font-mono text-sm text-brand-text-muted w-8 shrink-0 pt-0.5">{i + 1}</span>
          <div className="flex-1 min-w-0 space-y-1">
            {lines.map((l, k) => (
              <p key={k} className={`text-[15px] leading-relaxed ${l.note ? 'italic text-brand-text-secondary' : 'text-brand-text-primary'}`}>
                {l.speaker && <span className="text-brand-gold font-medium mr-1.5">{l.speaker}:</span>}
                {l.line}
              </p>
            ))}
            <p className="text-[11px] text-brand-text-muted pt-1">{filmTime(j.t)}</p>
            {clips.has(j.id) && <WatchClip clip={clips.get(j.id)!} name={name} spot="joke" variant="chip" className="!mt-2" />}
          </div>
          <div className="flex flex-col items-end gap-2 shrink-0">
            <span className="font-mono text-base text-brand-gold">{j.score.toFixed(1)}</span>
            {i < TOP && <CopyQuote text={`"${bestLine(j)}" (${name}, ${m.year})`} slug={m.slug} />}
          </div>
        </div>
      </li>
    );
  };

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <header className="border-b border-brand-border bg-brand-surface">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 pb-8">
          <nav className="text-xs text-brand-text-muted mb-5">
            <Link href="/movies" className="hover:text-brand-gold">Movies</Link>
            <span className="mx-1">/</span>
            <Link href={`/movies/${m.slug}`} className="hover:text-brand-gold">{name}</Link>
            <span className="mx-1">/</span> Quotes
          </nav>
          <div className="flex gap-4 sm:gap-6">
            {m.poster_path && (
              <Link href={`/movies/${m.slug}`} className="relative block w-24 sm:w-32 aspect-[2/3] shrink-0 self-start overflow-hidden rounded-lg border border-brand-border">
                <Image src={`${TMDB_IMG}/w342${m.poster_path}`} alt={`${m.title} poster`} fill priority sizes="128px" className="object-cover" />
              </Link>
            )}
            <div className="min-w-0">
              <h1 className="font-serif italic text-3xl sm:text-5xl leading-[1.08] text-brand-text-primary text-balance">{name} quotes, ranked</h1>
              <p className="mt-3 font-mono text-sm text-brand-text-secondary">
                <span className="text-brand-gold">{m.humor_index.toFixed(1)}</span>{rank ? <> · #{rank} of {all.length} movies</> : null} · {ranked.length} lines
              </p>
              <p className="mt-2 text-sm text-brand-text-secondary leading-relaxed">
                Every line in {m.title} ({m.year}), scored for how well it&rsquo;s built and how hard it lands. Funniest first.
              </p>
            </div>
          </div>
          {characters.length > 1 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {characters.map(c => (
                <a key={c.name} href={`#${slugify(c.name)}`}
                  className="inline-flex items-center text-xs rounded-full border border-brand-border px-3 py-1 text-brand-text-secondary hover:border-brand-gold/50 hover:text-brand-gold">
                  {c.name}
                </a>
              ))}
            </div>
          )}
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      {clip && <WatchClip clip={clip} name={name} image={m.backdrop_path} spot="movie-quotes" className="mb-8" />}
      <ol className="space-y-3">{ranked.slice(0, TOP).map(row)}</ol>

      {characters.length > 1 && (
        <section className="mt-14 space-y-10">
          <h2 className="text-xl font-semibold text-brand-text-primary">Best lines by character</h2>
          {characters.map(c => {
            const own = ranked.filter(j => j.characters[0] === c.name).slice(0, 5);
            if (!own.length) return null;
            return (
              <div key={c.name} id={slugify(c.name)} className="scroll-mt-20">
                <h3 className="text-lg text-brand-text-primary font-medium">
                  {c.name} quotes{c.actor && <span className="text-sm text-brand-text-muted font-normal"> · {c.actor}</span>}
                </h3>
                <ul className="mt-3 space-y-2">
                  {own.map(j => (
                    <li key={j.id} className="text-sm text-brand-text-secondary leading-relaxed border-l-2 border-brand-gold/40 pl-3">
                      &ldquo;{bestLine(j)}&rdquo; <span className="text-[11px] text-brand-text-muted font-mono ml-1">{filmTime(j.t)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </section>
      )}

      <NextUp items={next} from="movie-quotes" heading={`Read next`} bar className="mt-14" />
      <div className="mt-8 flex flex-wrap gap-2">
        {[[`/movies/${m.slug}`, `${name}: where it’s funniest`], [`/like/${m.slug}`, `Movies like ${name}`], ['/movies', `All ${all.length} movies, ranked`]].map(([href, label]) => (
          <Link key={href} href={href} className="inline-flex items-center text-xs px-3.5 py-2 rounded-full border border-brand-border text-brand-text-secondary hover:text-brand-gold hover:border-brand-gold/50">{label} →</Link>
        ))}
      </div>

      {ranked.length > TOP && (
        <details className="mt-14 group">
          <summary className="cursor-pointer list-none rounded-xl border border-brand-border bg-brand-card px-4 py-3.5 text-sm text-brand-text-primary hover:border-brand-gold/50">
            The other {ranked.length - TOP} lines, #{TOP + 1} to #{ranked.length} <span className="text-brand-gold group-open:hidden">Show ↓</span>
          </summary>
          <ol start={TOP + 1} className="mt-3 space-y-3">{ranked.slice(TOP).map((j, i) => row(j, i + TOP))}</ol>
        </details>
      )}
      </div>
    </div>
  );
}
