import Link from 'next/link';
import { getAllShows, getEpisodes, getEpisodeDetail, getCharacters, getSearchableJokeCount } from '@/lib/data';
import { formatIndex, scoreToColor, byHumorIndexDesc } from '@/lib/scoring';
import PageHeader from '@/components/layout/PageHeader';

import BestJokeRotator from "@/components/ui/BestJokeRotator";
import topJokes from "@/public/data/top-jokes.json";
import { SITE_URL } from '@/lib/site';
import { charImageSrc } from '@/lib/charImage';
import { rankable, isAwaitingRescore } from '@/lib/scale';
import ScaleNote from '@/components/ui/ScaleNote';
import { isClipEpisode } from '@/lib/clipShows';
import { headlineLine } from '@/lib/quotes';
import { getTier } from '@/lib/tiers';
import { getMovies, getMovie, shortTitle } from '@/lib/movies';
import MiniLaughMap from '@/components/movies/MiniLaughMap';
export const dynamic = 'force-static';

export const metadata = {
  title: 'Comedy Rankings: Funniest Episodes, Best Jokes, Show Comparisons',
  description:
    'Data-driven comedy rankings: the funniest sitcom episodes ever, the best jokes scored by AI, and head-to-head show comparisons. All based on our Humor Index methodology.',
  alternates: {
    canonical: `${SITE_URL}/rankings/`,
  },
};

interface RankedEpisode {
  showName: string;
  showSlug: string;
  season: number;
  episode_number: number;
  title: string;
  humor_index: number;
  avg_craft: number;
  avg_impact: number;
  jpm: number;
  total_jokes: number;
}

interface TopJoke {
  text: string;
  characters: string[];
  craft_total: number;
  impact_score: number;
  showName: string;
  episodeTitle: string;
}

interface TopCharacter {
  name: string;
  showName: string;
  showSlug: string;
  actorOrProfile?: string;
  profilePath?: string;
  totalJokes: number;
  war: number;
  quality: number;
  vsCastmates: number | null;
  episodesAppeared: number;
  showTotalEpisodes: number;
}

export default async function RankingsPage() {
  const shows = await getAllShows();
  const movies = await getMovies();
  const leadMovie = movies[0] ? await getMovie(movies[0].slug) : null;
  // Cross-show rankings only cover shows on the current scoring scale.
  const analyzedShows = rankable(shows);
  const searchableJokes = await getSearchableJokeCount();
  const topJpmShows = [...analyzedShows].sort((a, b) => (b.avg_jpm || 0) - (a.avg_jpm || 0)).slice(0, 3);

  // Gather all episodes + find top joke + aggregate characters
  const allEpisodes: RankedEpisode[] = [];
  let topJoke: TopJoke | null = null;
  let topJokeScore = 0;
  let totalJokesScored = 0;

  for (const show of analyzedShows) {
    try {
      const episodes = await getEpisodes(show.slug);
      for (const ep of episodes) {
        if (ep.humor_index > 0 && !isClipEpisode(show.slug, ep.season, ep.episode_number)) {
          allEpisodes.push({
            showName: show.name,
            showSlug: show.slug,
            season: ep.season,
            episode_number: ep.episode_number,
            title: ep.title,
            humor_index: ep.humor_index,
            avg_craft: ep.avg_craft,
            avg_impact: ep.avg_impact,
            jpm: ep.jpm,
            total_jokes: ep.total_jokes,
          });
        }
      }

      // Get episode details for top joke + character aggregation
      for (const ep of episodes) {
        if (ep.humor_index <= 0) continue;
        try {
          const detail = await getEpisodeDetail(show.slug, ep.season, ep.episode_number);
          if (!detail?.jokes) continue;
          for (const joke of detail.jokes) {
            totalJokesScored++;
            const score = (joke.craft_total || 0) + (joke.impact_score || 0);
            if (score > topJokeScore && joke.text) {
              topJokeScore = score;
              topJoke = {
                text: joke.text,
                characters: joke.characters || [],
                craft_total: joke.craft_total,
                impact_score: joke.impact_score,
                showName: show.name,
                episodeTitle: ep.title,
              };
            }

            // (character aggregation moved below — uses canonical characters.json instead of raw joke strings)
          }
        } catch { /* skip episode */ }
      }
    } catch { /* skip show */ }
  }
  void topJoke;  // retained — orphaned by <BestJokeRotator /> swap above

  // Top 3 episodes
  const topEpisodes = allEpisodes
    .sort(byHumorIndexDesc)
    .slice(0, 3);

  // Hero data: the #1 episode's backdrop + its single best joke (for pull quote).
  // We already loaded episode detail above to build the global top joke; do the
  // same for #1 specifically so the hero quote is FROM the headlining episode
  // rather than just the global craft+impact leader.
  const heroEp = topEpisodes[0];
  const heroShow = heroEp ? analyzedShows.find(s => s.slug === heroEp.showSlug) : null;
  // Best line that also works out of context: this is the first joke on the page.
  const heroLine = heroEp ? await headlineLine(heroEp.showSlug, heroEp.season, heroEp.episode_number) : null;

  // Top + bottom characters — pull from canonical characters.json per show (already de-duped + merged)
  const allCharacters: TopCharacter[] = [];
  for (const show of analyzedShows) {
    try {
      const chars = await getCharacters(show.slug);
      for (const c of chars) {
        if (c.total_jokes < 100) continue;
        allCharacters.push({
          name: c.character_full_name || c.name,
          showName: show.name,
          showSlug: show.slug,
          actorOrProfile: (c as any).actor,
          profilePath: (c as any).profile_path,
          totalJokes: c.total_jokes,
          war: c.war ?? 0,
          quality: ((c.avg_craft ?? 0) + (c.avg_impact ?? 0)) / 2,
          vsCastmates: c.vs_castmates_delta ?? null,
          episodesAppeared: c.episodes_appeared ?? 0,
          showTotalEpisodes: show.total_episodes || 0,
        });
      }
    } catch { /* skip show without characters.json */ }
  }
  const topCharacters: TopCharacter[] = [...allCharacters]
    .sort((a, b) => b.war - a.war)
    .slice(0, 3);
  // Least-funny: same-episode head-to-head against the rest of the cast.
  // Negative vsCastmates = rates lower than teammates in episodes they share.
  // This is the cleanest signal (controlled comparison) vs. global quality cuts.
  const bottomCharacters: TopCharacter[] = allCharacters
    .filter(c =>
      c.showTotalEpisodes > 0 &&
      c.episodesAppeared / c.showTotalEpisodes >= 0.3 &&
      c.vsCastmates !== null &&
      c.vsCastmates < 0
    )
    .sort((a, b) => (a.vsCastmates ?? 0) - (b.vsCastmates ?? 0))
    .slice(0, 3);

  // Show matchup data — dynamic top-2 of the current leaderboard.
  // (Was hardcoded AD vs Parks; Parks isn't scored yet, so the card rendered empty.)
  const sortedByHI = [...analyzedShows].sort(byHumorIndexDesc);
  const topShow = sortedByHI[0];
  const runnerUp = sortedByHI[1];
  const topGap = topShow && runnerUp
    ? Math.round((topShow.humor_index - runnerUp.humor_index) * 10) / 10
    : 0;

  // Worst episodes — bottom 3 from the same allEpisodes list, ascending HI.
  const worstEpisodes = [...allEpisodes]
    .sort((a, b) => a.humor_index - b.humor_index)
    .slice(0, 3);

  const PODIUM_COLORS = ['text-brand-gold', 'text-gray-300', 'text-amber-600'];
  const PODIUM_LABELS = ['#1', '#2', '#3'];

  return (
    <div>
      <PageHeader width="max-w-7xl"
        label="Rankings"
        title="Comedy Rankings"
        subtitle={`${allEpisodes.length.toLocaleString()} episodes and ${totalJokesScored.toLocaleString()} jokes from the ${analyzedShows.length} shows on our current scoring model.`}
      />
      <ScaleNote />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-5">

        {/* HERO — magazine-cover treatment for the #1 episode of all time. */}
        {heroEp && (
          <Link
            href={`/shows/${heroEp.showSlug}/${heroEp.season}/${heroEp.episode_number}`}
            className="relative block rounded-2xl overflow-hidden border border-brand-border hover:border-brand-gold/50 transition-colors group min-h-[440px] sm:min-h-[520px]"
          >
            {/* Backdrop image (the host show's TMDB backdrop, dark + zoomed for editorial feel) */}
            {heroShow?.backdrop_path && (
              <div
                className="absolute inset-0 bg-cover bg-center scale-105 group-hover:scale-110 transition-transform duration-700"
                style={{ backgroundImage: `url(https://image.tmdb.org/t/p/original${heroShow.backdrop_path})` }}
              />
            )}
            {/* Triple-stack overlay: solid bottom, dark gradient up, gold tint */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/85 to-[#0A0A0A]/30" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0A]/70 via-transparent to-transparent" />

            <div className="relative z-10 h-full flex flex-col justify-end p-6 sm:p-10">
              <div className="flex items-center gap-3 mb-3">
                <span className="text-[11px] uppercase tracking-[0.3em] text-brand-gold font-medium">#1 Episode of All Time</span>
                <span className="h-px flex-1 bg-gradient-to-r from-brand-gold/40 to-transparent" />
              </div>

              <p className="text-xs sm:text-sm text-brand-text-muted uppercase tracking-widest mb-2">
                {heroEp.showName} · S{heroEp.season}E{heroEp.episode_number}
              </p>

              <h2 className="font-serif text-4xl sm:text-6xl text-white mb-6 max-w-3xl leading-[1.05] group-hover:text-brand-gold transition-colors">
                {heroEp.title}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-6 sm:gap-10 items-end">
                {heroLine && (
            <blockquote className="border-l-2 border-brand-gold/70 pl-4 max-w-2xl">
              <p className="text-sm sm:text-base text-white/85 italic leading-relaxed line-clamp-3">
                &ldquo;{heroLine.text}&rdquo;
              </p>
              <footer className="mt-2 text-[11px] text-brand-text-muted uppercase tracking-widest">
                {heroLine.who || 'Top joke'} &middot; craft {heroLine.craft.toFixed(1)} &middot; impact {heroLine.impact.toFixed(1)}
              </footer>
            </blockquote>
          )}

                <div className="text-right">
                  <p className="font-mono font-bold text-6xl sm:text-7xl leading-none" style={{ color: scoreToColor(heroEp.humor_index) }}>
                    {formatIndex(heroEp.humor_index)}
                  </p>
                  <p className="text-[11px] text-brand-text-muted uppercase tracking-[0.25em] mt-2">Humor Index · {getTier(heroEp.humor_index).label} · {heroEp.total_jokes} jokes</p>
                </div>
              </div>
            </div>
          </Link>
        )}

        {/* Runners-up — #2 and #3 in a sleek 2-column row that feels like editorial sidebars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {topEpisodes.slice(1, 3).map((ep, idx) => {
            const i = idx + 1;
            return (
              <Link
                key={`${ep.showSlug}-${ep.season}-${ep.episode_number}`}
                href={`/shows/${ep.showSlug}/${ep.season}/${ep.episode_number}`}
                className="block bg-brand-card border border-brand-border rounded-xl p-6 hover:border-brand-gold/40 transition-colors group"
              >
                <div className="flex items-center gap-3 mb-3">
                  <span className={`text-[11px] uppercase tracking-[0.3em] font-medium ${PODIUM_COLORS[i]}`}>{PODIUM_LABELS[i]} Episode</span>
                  <span className="h-px flex-1 bg-brand-border" />
                </div>
                <p className="text-xs text-brand-text-muted uppercase tracking-widest mb-1">
                  {ep.showName} · S{ep.season}E{ep.episode_number}
                </p>
                <h3 className="font-serif text-2xl text-brand-text-primary group-hover:text-brand-gold transition-colors mb-4 leading-tight">
                  {ep.title}
                </h3>
                <div className="flex items-end justify-between">
                  <p className="text-xs text-brand-text-muted">{ep.total_jokes} jokes scored</p>
                  <p className="font-mono font-bold text-4xl" style={{ color: scoreToColor(ep.humor_index) }}>
                    {formatIndex(ep.humor_index)}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>

        <Link
          href="/rankings/funniest-episodes"
          className="block text-center text-sm text-brand-text-muted hover:text-brand-gold transition-colors py-2"
        >
          All {allEpisodes.length.toLocaleString()} episodes, ranked →
        </Link>

        {/* SECTION DIVIDER — magazine-y page break */}
        <div className="flex items-center gap-4 pt-4">
          <span className="h-px flex-1 bg-brand-border" />
          <span className="text-[11px] uppercase tracking-[0.3em] text-brand-text-muted">More from the index</span>
          <span className="h-px flex-1 bg-brand-border" />
        </div>

        {/* BEST JOKE EVER — full-width pull-quote treatment, the page's editorial centerpiece */}
        <BestJokeRotator topJokes={topJokes.filter(j => !isAwaitingRescore(j.show_slug))} />

        {/* TWO-COLUMN: People (funniest + below cast) — character portraits make this section sing */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

          {/* Movies: their own board, linked from here so rankings is the one hub */}
          {movies.length > 0 && (
            <Link
              href="/movies"
              className="block bg-brand-card border border-brand-border rounded-xl p-6 sm:p-7 hover:border-brand-gold/40 transition-colors group lg:col-span-2"
            >
              <div className="grid grid-cols-[minmax(0,1fr)] sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-6 items-center">
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-[0.3em] text-brand-gold font-medium mb-1">New · Movies</p>
                  <h2 className="font-serif text-2xl text-brand-text-primary group-hover:text-brand-gold transition-colors">The Funniest Comedy Movies</h2>
                  <ol className="mt-4 space-y-2">
                    {movies.slice(0, 5).map(m => (
                      <li key={m.slug} className="flex items-baseline gap-3 text-sm">
                        <span className="font-mono text-brand-text-muted w-5">{m.rank}</span>
                        <span className="text-brand-text-primary flex-1 min-w-0 truncate">{shortTitle(m.title)} <span className="text-brand-text-muted">({m.year})</span></span>
                        <span className="font-mono text-brand-gold">{formatIndex(m.humor_index)}</span>
                      </li>
                    ))}
                  </ol>
                </div>
                {leadMovie && (
                  <div>
                    <p className="text-xs text-brand-text-muted mb-2">{shortTitle(leadMovie.title)}&rsquo;s Laugh Map: every joke across the runtime</p>
                    <MiniLaughMap bins={leadMovie.laugh_map} className="h-24" />
                  </div>
                )}
              </div>
            </Link>
          )}

          {/* Funniest Characters — portrait stack with WAR as the editorial number */}
          <Link
            href="/rankings/funniest-characters"
            className="block bg-brand-card border border-brand-border rounded-xl p-6 sm:p-7 hover:border-brand-gold/40 transition-colors group"
          >
            <div className="flex items-baseline justify-between mb-5">
              <div>
                <p className="text-[11px] uppercase tracking-[0.3em] text-emerald-400 font-medium mb-1">Characters Ranked</p>
                <h2 className="font-serif text-2xl text-brand-text-primary group-hover:text-brand-gold transition-colors">The Funniest Characters of All Time</h2>
              </div>
            </div>
            <div className="space-y-3">
              {topCharacters.map((char, i) => (
                <div key={`${char.showSlug}-${char.name}`} className="flex items-center gap-4">
                  {char.profilePath ? (
                    <div className="relative w-14 h-14 rounded-full overflow-hidden shrink-0 bg-brand-surface ring-1 ring-brand-border">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={charImageSrc(char.profilePath)} alt={char.actorOrProfile || char.name} className="object-cover w-full h-full" />
                    </div>
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-brand-surface border border-brand-border flex items-center justify-center shrink-0">
                      <span className="text-base text-brand-text-muted">{char.name[0]}</span>
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="flex items-baseline gap-2">
                      <span className={`font-mono text-xs ${PODIUM_COLORS[i]}`}>#{i + 1}</span>
                      <span className="text-base font-medium text-brand-text-primary truncate">{char.name}</span>
                    </p>
                    <p className="text-xs text-brand-text-muted">{char.showName} · {char.totalJokes.toLocaleString()} jokes</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-xl text-brand-gold">{char.war.toFixed(0)}</p>
                    <p className="text-[11px] uppercase tracking-widest text-brand-text-muted">WAR</p>
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-brand-text-muted mt-5 group-hover:text-brand-gold transition-colors">All characters, ranked →</p>
          </Link>

          {/* Below Their Cast — portraits with rose vs-cast numbers */}
          <Link
            href="/rankings/least-funny-characters"
            className="block bg-brand-card border border-brand-border rounded-xl p-6 sm:p-7 hover:border-brand-gold/40 transition-colors group"
          >
            <div className="flex items-baseline justify-between mb-5">
              <div>
                <p className="text-[11px] uppercase tracking-[0.3em] text-rose-400 font-medium mb-1">Below Their Cast</p>
                <h2 className="font-serif text-2xl text-brand-text-primary group-hover:text-brand-gold transition-colors">Who Trails Their Own Ensemble</h2>
              </div>
            </div>
            <div className="space-y-3">
              {bottomCharacters.map((char, i) => (
                <div key={`${char.showSlug}-${char.name}`} className="flex items-center gap-4">
                  {char.profilePath ? (
                    <div className="relative w-14 h-14 rounded-full overflow-hidden shrink-0 bg-brand-surface ring-1 ring-brand-border">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={charImageSrc(char.profilePath)} alt={char.actorOrProfile || char.name} className="object-cover w-full h-full" />
                    </div>
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-brand-surface border border-brand-border flex items-center justify-center shrink-0">
                      <span className="text-base text-brand-text-muted">{char.name[0]}</span>
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="flex items-baseline gap-2">
                      <span className="font-mono text-xs text-rose-400">#{i + 1}</span>
                      <span className="text-base font-medium text-brand-text-primary truncate">{char.name}</span>
                    </p>
                    <p className="text-xs text-brand-text-muted">{char.showName} · vs castmates</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-xl text-rose-400">{char.vsCastmates != null ? char.vsCastmates.toFixed(3) : '—'}</p>
                    <p className="text-[11px] uppercase tracking-widest text-brand-text-muted">delta</p>
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-brand-text-muted mt-5 group-hover:text-brand-gold transition-colors">See the full list →</p>
          </Link>
        </div>

        {/* HEAD-TO-HEAD — full-width split-screen with show backdrops as background strips */}
        {topShow && runnerUp && (
          <Link
            href={`/compare/${topShow.slug}-vs-${runnerUp.slug}`}
            className="block relative rounded-xl overflow-hidden border border-brand-border hover:border-brand-gold/40 transition-colors group min-h-[260px]"
          >
            <div className="absolute inset-0 grid grid-cols-2">
              {topShow.backdrop_path && (
                <div className="bg-cover bg-center" style={{ backgroundImage: `url(https://image.tmdb.org/t/p/original${topShow.backdrop_path})` }} />
              )}
              {runnerUp.backdrop_path && (
                <div className="bg-cover bg-center" style={{ backgroundImage: `url(https://image.tmdb.org/t/p/original${runnerUp.backdrop_path})` }} />
              )}
            </div>
            <div className="absolute inset-0 bg-gradient-to-b from-[#0A0A0A]/40 via-[#0A0A0A]/85 to-[#0A0A0A]" />
            <div className="relative z-10 p-6 sm:p-8 h-full flex flex-col justify-end">
              <p className="text-[11px] uppercase tracking-[0.3em] text-purple-400 font-medium mb-2">Head to Head</p>
              <p className="text-xs text-brand-text-muted uppercase tracking-widest mb-4">Top of the board · {topGap}-pt gap</p>
              <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-4 sm:gap-6">
                <div>
                  <p className="font-serif italic text-xl sm:text-2xl text-white mb-1 group-hover:text-brand-gold transition-colors">{topShow.name}</p>
                  <p className="font-mono font-bold text-5xl sm:text-6xl text-brand-gold leading-none">{formatIndex(topShow.humor_index)}</p>
                </div>
                <span className="font-serif italic text-2xl text-brand-text-muted/70 pb-3">vs</span>
                <div className="text-right">
                  <p className="font-serif italic text-xl sm:text-2xl text-white mb-1 group-hover:text-brand-gold transition-colors">{runnerUp.name}</p>
                  <p className="font-mono font-bold text-5xl sm:text-6xl text-blue-400 leading-none">{formatIndex(runnerUp.humor_index)}</p>
                </div>
              </div>
              <p className="text-xs text-brand-text-muted mt-4 group-hover:text-brand-gold transition-colors">See the full breakdown →</p>
            </div>
          </Link>
        )}

        {/* TWO-COLUMN: Density + Worst — paired as "the extremes" */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

          {/* Joke Density — three-show podium with editorial numbers */}
          <Link
            href="/rankings/jokes-per-minute"
            className="block bg-brand-card border border-brand-border rounded-xl p-6 sm:p-7 hover:border-brand-gold/40 transition-colors group"
          >
            <p className="text-[11px] uppercase tracking-[0.3em] text-amber-400 font-medium mb-1">Joke Density</p>
            <h2 className="font-serif text-2xl text-brand-text-primary group-hover:text-brand-gold transition-colors mb-5">Jokes Per Minute, Ranked</h2>
            <div className="space-y-4">
              {topJpmShows.map((s, i) => (
                <div key={s.slug} className="flex items-end gap-4 pb-3 border-b border-brand-border last:border-b-0 last:pb-0">
                  <span className={`font-mono text-2xl font-bold ${PODIUM_COLORS[i]} w-10`}>#{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-serif italic text-xl text-brand-text-primary truncate">{s.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-3xl text-brand-gold leading-none">{(s.avg_jpm || 0).toFixed(2)}</p>
                    <p className="text-[11px] uppercase tracking-widest text-brand-text-muted mt-1">/min</p>
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-brand-text-muted mt-5 group-hover:text-brand-gold transition-colors">Full density ranking →</p>
          </Link>

          {/* Worst Episodes — same editorial podium but in rose */}
          <Link
            href="/rankings/worst-episodes"
            className="block bg-brand-card border border-brand-border rounded-xl p-6 sm:p-7 hover:border-brand-gold/40 transition-colors group"
          >
            <p className="text-[11px] uppercase tracking-[0.3em] text-rose-400 font-medium mb-1">The Other End</p>
            <h2 className="font-serif text-2xl text-brand-text-primary group-hover:text-brand-gold transition-colors mb-5">The Worst Episodes of All Time</h2>
            <div className="space-y-4">
              {worstEpisodes.map((ep, i) => (
                <div key={`${ep.showSlug}-${ep.season}-${ep.episode_number}`} className="flex items-end gap-4 pb-3 border-b border-brand-border last:border-b-0 last:pb-0">
                  <span className="font-mono text-2xl font-bold text-rose-400 w-10">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-serif italic text-lg text-brand-text-primary truncate leading-tight">{ep.title}</p>
                    <p className="text-[11px] uppercase tracking-widest text-brand-text-muted mt-0.5">{ep.showName} · S{ep.season}E{ep.episode_number}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-3xl text-rose-400 leading-none">{formatIndex(ep.humor_index)}</p>
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-brand-text-muted mt-5 group-hover:text-brand-gold transition-colors">See the bottom 50 →</p>
          </Link>
        </div>

        {/* Consistency: which shows never have an off week */}
        <Link href="/rankings/no-bad-episodes"
          className="block bg-brand-card border border-brand-border rounded-xl p-6 sm:p-7 hover:border-brand-gold/40 transition-colors group">
          <p className="text-[11px] uppercase tracking-[0.3em] text-brand-gold font-medium mb-1">New list</p>
          <h2 className="font-serif text-2xl text-brand-text-primary group-hover:text-brand-gold transition-colors mb-2">Sitcoms with no bad episodes</h2>
          <p className="text-sm text-brand-text-secondary max-w-2xl">Every show ranked by how few weak episodes it has, with one square for every episode it made.</p>
          <p className="text-xs text-brand-text-muted mt-4 group-hover:text-brand-gold transition-colors">See the list →</p>
        </Link>

        {/* Index vs IMDb: the biggest disagreements */}
        <Link href="/rankings/index-vs-imdb"
          className="block bg-brand-card border border-brand-border rounded-xl p-6 sm:p-7 hover:border-brand-gold/40 transition-colors group">
          <p className="text-[11px] uppercase tracking-[0.3em] text-brand-gold font-medium mb-1">Jokes vs fans</p>
          <h2 className="font-serif text-2xl text-brand-text-primary group-hover:text-brand-gold transition-colors mb-2">Where the Index and IMDb disagree</h2>
          <p className="text-sm text-brand-text-secondary max-w-2xl">The episodes fans rate highest that the jokes don&rsquo;t support, and the underrated ones the jokes say you should rewatch.</p>
          <p className="text-xs text-brand-text-muted mt-4 group-hover:text-brand-gold transition-colors">See both lists →</p>
        </Link>

        {/* The ensemble draft */}
        <Link href="/draft"
          className="block bg-brand-card border border-brand-border rounded-xl p-6 sm:p-7 hover:border-brand-gold/40 transition-colors group">
          <p className="text-[11px] uppercase tracking-[0.3em] text-brand-gold font-medium mb-1">Play</p>
          <h2 className="font-serif text-2xl text-brand-text-primary group-hover:text-brand-gold transition-colors mb-2">The ensemble draft</h2>
          <p className="text-sm text-brand-text-secondary max-w-2xl">Snake-draft a five-person sitcom cast against the Index or up to three friends, by career or per-season Comedy WAR. One character per show. Highest total wins.</p>
          <p className="text-xs text-brand-text-muted mt-4 group-hover:text-brand-gold transition-colors">Start drafting →</p>
        </Link>

        {/* Best seasons */}
        <Link href="/rankings/best-seasons"
          className="block bg-brand-card border border-brand-border rounded-xl p-6 sm:p-7 hover:border-brand-gold/40 transition-colors group">
          <p className="text-[11px] uppercase tracking-[0.3em] text-brand-gold font-medium mb-1">New list</p>
          <h2 className="font-serif text-2xl text-brand-text-primary group-hover:text-brand-gold transition-colors mb-2">The best seasons, across every show</h2>
          <p className="text-sm text-brand-text-secondary max-w-2xl">Every season of every ranked show on one list, so early Office against late Office is a lookup, not an argument.</p>
          <p className="text-xs text-brand-text-muted mt-4 group-hover:text-brand-gold transition-colors">See the list →</p>
        </Link>

        {/* Most rewatchable */}
        <Link href="/rankings/most-rewatchable"
          className="block bg-brand-card border border-brand-border rounded-xl p-6 sm:p-7 hover:border-brand-gold/40 transition-colors group">
          <p className="text-[11px] uppercase tracking-[0.3em] text-brand-gold font-medium mb-1">New list</p>
          <h2 className="font-serif text-2xl text-brand-text-primary group-hover:text-brand-gold transition-colors mb-2">The most rewatchable episodes</h2>
          <p className="text-sm text-brand-text-secondary max-w-2xl">Episodes ranked by how many lines earn the Rewatch star: the jokes that pay off more the second time through.</p>
          <p className="text-xs text-brand-text-muted mt-4 group-hover:text-brand-gold transition-colors">See the list →</p>
        </Link>

        {/* Running gags, with a stat line each */}
        <Link href="/rankings/running-gags"
          className="block bg-brand-card border border-brand-border rounded-xl p-6 sm:p-7 hover:border-brand-gold/40 transition-colors group">
          <p className="text-[11px] uppercase tracking-[0.3em] text-brand-gold font-medium mb-1">New stat</p>
          <h2 className="font-serif text-2xl text-brand-text-primary group-hover:text-brand-gold transition-colors mb-2">The running gags, scored</h2>
          <p className="text-sm text-brand-text-secondary max-w-2xl">Dwight&rsquo;s beet farm, Troy McClure, Bert Macklin: every recurring bit with a stat line and Laughs Above Replacement, how much it added over the show&rsquo;s ordinary joke.</p>
          <p className="text-xs text-brand-text-muted mt-4 group-hover:text-brand-gold transition-colors">See the leaderboard →</p>
        </Link>

        {/* HOLIDAYS + QUOTES — seasonal lists and one quotes page per show */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-brand-card border border-brand-border rounded-xl p-6 sm:p-7">
            <p className="text-[11px] uppercase tracking-[0.3em] text-emerald-400 font-medium mb-1">Holiday Episodes</p>
            <h2 className="font-serif text-2xl text-brand-text-primary mb-5">The Best Holiday Episodes, Ranked</h2>
            <div className="space-y-3">
              <Link href="/rankings/best-christmas-episodes" className="flex items-center justify-between gap-4 pb-3 border-b border-brand-border group">
                <span className="font-serif italic text-xl text-brand-text-primary group-hover:text-brand-gold transition-colors">Christmas</span>
                <span className="text-xs text-brand-text-muted group-hover:text-brand-gold transition-colors">50+ episodes →</span>
              </Link>
              <Link href="/rankings/best-thanksgiving-episodes" className="flex items-center justify-between gap-4 group">
                <span className="font-serif italic text-xl text-brand-text-primary group-hover:text-brand-gold transition-colors">Thanksgiving</span>
                <span className="text-xs text-brand-text-muted group-hover:text-brand-gold transition-colors">All ten Friends ones, and more →</span>
              </Link>
              <Link href="/rankings/best-valentines-episodes" className="flex items-center justify-between gap-4 group">
                <span className="font-serif italic text-xl text-brand-text-primary group-hover:text-brand-gold transition-colors">Valentine&rsquo;s Day</span>
                <span className="text-xs text-brand-text-muted group-hover:text-brand-gold transition-colors">24 episodes, 10 shows →</span>
              </Link>
            </div>
          </div>

          <div className="bg-brand-card border border-brand-border rounded-xl p-6 sm:p-7">
            <p className="text-[11px] uppercase tracking-[0.3em] text-sky-400 font-medium mb-1">Quotes</p>
            <h2 className="font-serif text-2xl text-brand-text-primary mb-5">The Funniest Quotes from Every Show</h2>
            <div className="flex flex-wrap gap-2">
              {shows
                .filter(s => s.humor_index > 0)
                .sort((a, b) => a.name.localeCompare(b.name))
                .map(s => (
                  <Link
                    key={s.slug}
                    href={`/shows/${s.slug}/best-jokes`}
                    className="text-xs px-3 py-1.5 rounded-full bg-brand-surface border border-brand-border text-brand-text-secondary hover:border-brand-gold/50 hover:text-brand-gold transition-colors"
                  >
                    {s.name}
                  </Link>
                ))}
            </div>
          </div>
        </div>

        {/* SEARCH — full-width minimal closer */}
        <Link
          href="/search"
          className="block bg-brand-card border border-brand-border rounded-xl p-8 hover:border-brand-gold/40 transition-colors group text-center"
        >
          <p className="text-[11px] uppercase tracking-[0.3em] text-amber-400 font-medium mb-3">Search</p>
          <p className="font-mono font-bold text-5xl sm:text-6xl text-brand-gold mb-2 leading-none">{searchableJokes.toLocaleString()}</p>
          <p className="font-serif italic text-xl text-brand-text-primary mb-2">jokes, searchable, indexed and ranked</p>
          <p className="text-xs text-brand-text-muted group-hover:text-brand-gold transition-colors">Find any joke, character, or moment →</p>
        </Link>

      </div>
    </div>
  );
}
