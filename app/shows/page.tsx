import Image from 'next/image';
import Link from 'next/link';
import { getAllShows } from '@/lib/data';
import FormatBadge from '@/components/ui/FormatBadge';
import ShowsGrid from './ShowsGrid';
import { SITE_URL } from '@/lib/site';
import ShowCard from '@/components/ui/ShowCard';
import { rankable, awaitingRescore } from '@/lib/scale';
import { withIntervals } from '@/lib/siteStats';
import { boardTiers, tierName } from '@/lib/boardTiers';
import { formatIndex } from '@/lib/scoring';

export const metadata = {
  title: 'Sitcoms Ranked by Humor Index Score',
  description:
    'Every sitcom we’ve scored, ranked by Humor Index: 30 Rock, Veep, Arrested Development, Seinfeld, The Office and more. Joke density, craft and impact for each show.',
  alternates: {
    canonical: `${SITE_URL}/shows/`,
  },
  openGraph: {
    title: 'Sitcoms Ranked by Humor Index Score',
    description: 'AI-scored comedy rankings: joke density, craft, and impact for every analyzed sitcom.',
    images: ['/og-image.png'],
  },
};

export const dynamic = 'force-static';

export default async function ShowsPage() {
  const shows = await getAllShows();
  const scored = shows.filter(s => s.humor_index > 0);
  const ranked = rankable(shows);
  const pending = awaitingRescore(shows).sort((a, b) => a.name.localeCompare(b.name));
  const upcoming = shows.filter(s => s.humor_index === 0);
  const totalJokes = scored.reduce((s, show) => s + show.total_jokes_analyzed, 0);
  // Same tier words as the homepage board (Pantheon, Second Floor...).
  const withCi = await withIntervals([...ranked].sort((a, b) => b.humor_index - a.humor_index));
  const { tierOf } = boardTiers(withCi);
  const tiers: Record<string, string> = {};
  for (const s of withCi) { const t = tierOf.get(s.slug); if (t) tiers[s.slug] = tierName(t).replace(/^The /, ''); }
  const top3 = withCi.slice(0, 3);

  return (
    <div>
      {/* Editorial hero */}
      <section className="relative border-b border-brand-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-10 sm:pt-16 sm:pb-14 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14 lg:items-end">
          <div>
          <p className="text-xs uppercase tracking-[0.25em] text-brand-gold mb-4">The Catalog</p>
          <h1 className="font-serif italic text-4xl sm:text-6xl text-brand-text-primary leading-[1.05] mb-5 max-w-3xl">
            Every show we&rsquo;ve scored, ranked.
          </h1>
          <p className="text-base sm:text-lg text-brand-text-secondary max-w-2xl leading-relaxed mb-8">
            Sort by Humor Index, WAR or joke count, and filter by format to compare like against like.
            WAR counts how many jokes a show&rsquo;s characters land above a bench-level character, so long runs
            score higher. Looking for films? <Link href="/movies" className="text-brand-gold hover:underline">See the movie rankings</Link>.
          </p>

          {/* 3-up cover stats */}
          <div className="grid grid-cols-3 gap-4 sm:gap-8 max-w-2xl">
            <div>
              <p className="font-serif italic text-3xl sm:text-5xl [overflow-wrap:anywhere] text-brand-gold leading-none">
                {scored.length}
              </p>
              <p className="text-[11px] sm:text-xs uppercase tracking-widest text-brand-text-muted mt-2">Scored</p>
            </div>
            <div>
              <p className="font-serif italic text-3xl sm:text-5xl [overflow-wrap:anywhere] text-brand-blue leading-none">
                {upcoming.length}
              </p>
              <p className="text-[11px] sm:text-xs uppercase tracking-widest text-brand-text-muted mt-2">In the queue</p>
            </div>
            <div>
              <p className="font-serif italic text-3xl sm:text-5xl [overflow-wrap:anywhere] text-emerald-400 leading-none">
                {totalJokes.toLocaleString()}
              </p>
              <p className="text-[11px] sm:text-xs uppercase tracking-widest text-brand-text-muted mt-2">Jokes scored</p>
            </div>
          </div>
          </div>
          {/* Wide screens: the answer most visitors came for, next to the intro. */}
          {top3.length > 0 && (
            <div className="hidden lg:block bg-brand-card border border-brand-border rounded-2xl p-5">
              <p className="text-[11px] uppercase tracking-[0.25em] text-brand-gold mb-3">Top 3 right now</p>
              <ol className="space-y-1">
                {top3.map((s, i) => (
                  <li key={s.slug}>
                    <Link href={`/shows/${s.slug}`} className="flex items-baseline justify-between gap-3 py-2 border-b border-brand-border/60 last:border-0 group">
                      <span className="text-brand-text-primary group-hover:text-brand-gold transition-colors"><span className="font-mono text-xs text-brand-text-muted mr-2">{i + 1}</span>{s.name}</span>
                      <span className="font-mono text-brand-gold">{formatIndex(s.humor_index)}</span>
                    </Link>
                  </li>
                ))}
              </ol>
              <a href="#board" className="mt-3 inline-block text-xs text-brand-text-muted hover:text-brand-gold">All {ranked.length} ranked shows ↓</a>
            </div>
          )}
        </div>
      </section>

      <div id="board" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 scroll-mt-16">
        <ShowsGrid shows={ranked} tiers={tiers} />

        {pending.length > 0 && (
          <section className="mt-20 pt-12 border-t border-brand-border">
            <p className="text-[11px] uppercase tracking-[0.25em] text-brand-text-muted mb-3">Earlier model</p>
            <h2 className="font-serif text-3xl sm:text-4xl text-brand-text-primary leading-tight mb-2">
              Scored on the earlier model.
            </h2>
            <p className="text-sm text-brand-text-secondary max-w-2xl mb-8 leading-relaxed">
              These {pending.length} shows are fully scored, but on our earlier model, so they stay unranked. Friends,
              Sunny, Community, Curb and Futurama gained 7 to 17 points when they moved to the current model; each card below shows
              where that range would put the show. Estimates, not scores. Their episode pages are still open.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {pending.map(show => (
                <ShowCard key={show.slug} show={show} pending />
              ))}
            </div>
          </section>
        )}

        {upcoming.length > 0 && (
          <section className="mt-20 pt-12 border-t border-brand-border">
            <p className="text-[11px] uppercase tracking-[0.25em] text-brand-gold mb-3">Up Next on the Slate</p>
            <h2 className="font-serif text-3xl sm:text-4xl text-brand-text-primary leading-tight mb-2">
              Coming soon.
            </h2>
            <p className="text-sm text-brand-text-secondary max-w-xl mb-8 leading-relaxed">
              {upcoming.length} shows in the queue: transcripts collected, episodes counted, awaiting their three AI passes.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {upcoming.map(show => (
                <Link key={show.slug} href={`/shows/${show.slug}`} className="block group">
                  <div className="relative bg-brand-card border border-brand-border rounded-2xl overflow-hidden hover:border-brand-gold/30 transition-colors">
                    {show.backdrop_path && (
                      <div className="relative h-36 w-full">
                        <Image
                          src={`https://image.tmdb.org/t/p/w780${show.backdrop_path}`}
                          alt={show.name}
                          fill
                          className="object-cover opacity-40 group-hover:opacity-55 transition-opacity"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-brand-card via-brand-card/60 to-transparent" />
                        <span className="absolute bottom-3 right-4 text-[11px] uppercase tracking-widest text-brand-gold/80">
                          Queued
                        </span>
                      </div>
                    )}
                    <div className="p-5">
                      <h3 className="font-serif text-xl text-brand-text-primary mb-2 group-hover:text-brand-gold transition-colors leading-tight">
                        {show.name}
                      </h3>
                      <p className="text-xs text-brand-text-muted mb-3 line-clamp-2 leading-relaxed">{show.description}</p>
                      <div className="flex items-center gap-2 mb-3 flex-wrap">
                        <FormatBadge format={show.format} />
                        {show.network && (
                          <span className="text-[11px] uppercase tracking-widest text-brand-text-muted">{show.network}</span>
                        )}
                        {show.aired && (
                          <span className="text-[11px] uppercase tracking-widest text-brand-text-muted">{show.aired}</span>
                        )}
                      </div>
                      {show.avg_imdb_rating && (
                        <p className="text-xs text-brand-text-muted">
                          <span className="bg-[#F5C518] text-black font-bold text-[11px] px-1.5 py-0.5 rounded mr-1">IMDb</span>
                          {show.avg_imdb_rating.toFixed(1)} avg
                        </p>
                      )}
                      <p className="text-[11px] uppercase tracking-widest text-brand-text-muted mt-3 pt-3 border-t border-brand-border">
                        {show.total_episodes} episodes queued
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
