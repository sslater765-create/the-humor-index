import { clip } from '@/lib/text';
import WhereToWatch from '@/components/WhereToWatch';
import LogButton from '@/components/log/LogButton';
import CrossoverStrip from '@/components/movies/CrossoverStrip';
import RunningGagsPanel from '@/components/shows/RunningGagsPanel';
import FanFavoritesPanel from '@/components/shows/FanFavoritesPanel';
import { runningGagsFor } from '@/lib/runningGags';
import { crossoversForShow } from '@/lib/crossover';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { getLikePage } from '@/lib/likeThis';
import { getShow, getSeasons, getEpisodes, getCharacters, getAllShows, getComedyDna, getShowDnaJokes, getJokeRoulette } from '@/lib/data';
import JokeRoulette from '@/components/home/JokeRoulette';
import ShowDnaPanel from '@/components/comedy-dna/ShowDnaPanel';
import AdSlot from '@/components/ads/AdSlot';
import { formatIndex, byHumorIndexDesc } from '@/lib/scoring';
import { ALL_SHOW_SLUGS } from '@/lib/constants';
import ScoreCard from '@/components/ui/ScoreCard';
import ScoreGauge from '@/components/ui/ScoreGauge';
import { getShowQuotes } from '@/lib/quotes';
import FormatBadge from '@/components/ui/FormatBadge';
import ShowAlert from '@/components/ui/ShowAlert';
import { showVerdictTitle } from '@/lib/verdictTitle';
import { rankable, isAwaitingRescore, estimateText } from '@/lib/scale';
import ShowPageClient from './ShowPageClient';
import { SITE_URL } from '@/lib/site';
import { withIntervals } from '@/lib/siteStats';
import { boardTiers, tierName } from '@/lib/boardTiers';
import { tvSeriesJsonLd, breadcrumbJsonLd } from '@/lib/seo';

export const dynamic = 'force-static';

export async function generateStaticParams() {
  // Pre-render every show page, including queued "coming soon" teasers.
  return ALL_SHOW_SLUGS.map(slug => ({ slug }));
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const show = await getShow(params.slug);
  if (!show) return {};
  const canonical = `${SITE_URL}/shows/${params.slug}/`;

  // Queued / not-yet-scored shows get a "coming soon" treatment (no 0.0/100).
  if (!show.humor_index || show.humor_index <= 0) {
    const title = `${show.name}: Coming Soon | Humor Index Queue`;
    const description = `${show.name}${show.aired ? ` (${show.aired})` : ''} is queued for scoring on The Humor Index${show.total_episodes ? `: ${show.total_episodes} episodes` : ''}. ${show.description ?? ''}`.trim();
    const ogImg = `/api/og?title=${encodeURIComponent(show.name)}&score=${encodeURIComponent('Soon')}&subtitle=${encodeURIComponent('Queued for scoring')}`;
    return {
      title,
      description,
      openGraph: { title: `${show.name}: Coming Soon`, description, images: [ogImg] },
      twitter: { card: 'summary_large_image', title: `${show.name}: Coming Soon`, description, images: [ogImg] },
      // Nothing scored yet: a teaser page is thin content. Index it once it has data.
      robots: { index: false, follow: true },
      alternates: { canonical },
    };
  }

  const verdict = showVerdictTitle(show, await getAllShows());
  const ogImg = `/api/og?title=${encodeURIComponent(show.name)}&score=${formatIndex(show.humor_index)}&subtitle=${encodeURIComponent(`${show.total_jokes_analyzed.toLocaleString()} jokes analyzed`)}`;
  return {
    title: verdict,
    description: clip(`We scored ${show.total_jokes_analyzed.toLocaleString()} jokes across ${show.total_seasons} seasons, ${show.avg_jpm.toFixed(1)} a minute. Humor Index: ${formatIndex(show.humor_index)} out of 100. ${show.description}`),
    openGraph: {
      title: `${show.name}: Humor Index ${formatIndex(show.humor_index)}`,
      description: `${show.total_jokes_analyzed.toLocaleString()} jokes analyzed across ${show.total_seasons} seasons. See the data.`,
      images: [ogImg],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${show.name}: Humor Index ${formatIndex(show.humor_index)}`,
      description: `${show.total_jokes_analyzed.toLocaleString()} jokes analyzed across ${show.total_seasons} seasons.`,
      images: [ogImg],
    },
    alternates: {
      canonical,
    },
  };
}

export default async function ShowPage({ params }: { params: { slug: string } }) {
  const show = await getShow(params.slug);
  if (!show) notFound();

  // Queued / not-yet-scored shows: render a teaser instead of the full dashboard.
  // Crucially this returns before loading season/episode data dirs that don't
  // exist for queued shows (which previously threw an unhandled 500).
  if (!show.humor_index || show.humor_index <= 0) {
    return (
      <div>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          '@context': 'https://schema.org', '@type': 'TVSeries', name: show.name,
          url: `${SITE_URL}/shows/${params.slug}/`, description: show.description,
          image: show.backdrop_path ? `https://image.tmdb.org/t/p/w1280${show.backdrop_path}` : undefined,
          numberOfSeasons: show.total_seasons, numberOfEpisodes: show.total_episodes,
        }) }} />
        <div className="relative w-full aspect-[16/9] min-h-[300px] max-h-[60vh] overflow-hidden">
          {show.backdrop_path ? (
            <Image src={`https://image.tmdb.org/t/p/original${show.backdrop_path}`} alt={`${show.name} backdrop`} fill className="object-cover object-[50%_45%]" priority sizes="100vw" />
          ) : <div className="absolute inset-0 bg-brand-surface" />}
          <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgb(15,15,15) 8%, rgba(15,15,15,0.75) 28%, rgba(15,15,15,0.25) 50%, transparent 70%)' }} />
          <div className="absolute bottom-0 left-0 right-0">
            <div className="max-w-3xl mx-auto px-6 sm:px-6 pb-6 sm:pb-8">
              <span className="inline-block text-[11px] uppercase tracking-widest text-brand-gold border border-brand-gold/40 rounded-full px-3 py-1 mb-3">Coming soon · queued for scoring</span>
              <h1 className="font-serif italic text-4xl sm:text-6xl text-brand-text-primary">{show.name}</h1>
            </div>
          </div>
        </div>
        <div className="max-w-3xl mx-auto px-6 py-10">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-brand-text-muted mb-6">
            <FormatBadge format={show.format} />
            {show.network && <span>{show.network}</span>}
            {show.aired && <span>· {show.aired}</span>}
            {show.total_episodes ? <span>· {show.total_episodes} episodes</span> : null}
            {show.avg_imdb_rating ? <span>· IMDb {show.avg_imdb_rating}</span> : null}
          </div>
          {show.description && <p className="text-brand-text-secondary leading-relaxed mb-8">{show.description}</p>}
          <p className="text-brand-text-secondary leading-relaxed mb-8">
            {show.name} is in the queue: transcripts collected, waiting on its three AI scoring passes. Once scored, the full Humor Index, every-episode breakdown, and character rankings land here.
          </p>
          <ShowAlert source="queued-show" title={show.name} heading={`Want to know how ${show.name} scores?`} sub="We’ll email you once, when it’s done. No newsletter." />
          <p className="mt-8 text-sm text-brand-text-muted">
            Want it scored sooner? <Link href="/request/" className="text-brand-gold hover:underline">Request it</Link> · <Link href="/shows/" className="text-brand-gold hover:underline">browse scored shows</Link>
          </p>
        </div>
      </div>
    );
  }

  const [seasons, episodes, realCharacters, recommendations, allShows, comedyDna, dnaJokes] = await Promise.all([
    getSeasons(params.slug),
    getEpisodes(params.slug),
    getCharacters(params.slug),
    getLikePage(params.slug).then(p => (p?.same ?? []).slice(0, 3).map(x => ({ slug: x.item.slug, name: x.item.name, score: x.match }))),
    getAllShows(),
    getComedyDna(params.slug),
    getShowDnaJokes(params.slug),
  ]);
  const crossovers = await crossoversForShow(params.slug);
  // The show's three best lines, shown near the top: the jokes are the product.
  const topQuotes = await getShowQuotes(params.slug, 3, 1).then(q => q.quotes).catch(() => []);

  // Map real character data to CharacterStats format for charts. We deliberately
  // omit `jpm` here — per-character JPM isn't computed by the pipeline, and the
  // previous stand-in (avg_impact masquerading as JPM) was a footgun. The type
  // marks `jpm` optional; consumers handle its absence.
  const characters = realCharacters.slice(0, 15).map(c => ({
    name: c.name,
    total_jokes: c.total_jokes,
    avg_craft: c.avg_craft,
    avg_impact: c.avg_impact,
    screen_time_minutes: Math.round(Math.sqrt(c.total_jokes) * 5),
    dominant_types: c.dominant_types,
  }));

  // AEO: top-level rank for the answer-first "quick answer" block (scored shows only).
  // Rank only among shows on the current scoring scale; a show still awaiting
  // its rescore gets no rank (findIndex returns -1, so showRank is 0).
  const scoredRankList = rankable(allShows).sort(byHumorIndexDesc);
  const showRank = scoredRankList.findIndex(s => s.slug === show.slug) + 1;
  const pendingRescore = isAwaitingRescore(show.slug);
  const scoredShowCount = scoredRankList.length;
  const roulette = await getJokeRoulette();
  const board = await withIntervals(scoredRankList);
  const { tierOf } = boardTiers(board);
  const tierNo = tierOf.get(show.slug) ?? 0;
  const tieMates = tierNo ? board.filter(s => tierOf.get(s.slug) === tierNo && s.slug !== show.slug).map(s => s.name) : [];
  const me = board.find(s => s.slug === show.slug);
  const shortRun = (me?.scored_episodes ?? 99) < 22;
  const boardTop = scoredRankList[0]?.humor_index ?? 0;
  const boardBottom = scoredRankList[scoredRankList.length - 1]?.humor_index ?? 0;

  const jsonLd = [
    // ratingCount = scored-episode count (the aggregate's sample), not joke count.
    tvSeriesJsonLd(show, episodes.length),
    breadcrumbJsonLd([
      { name: 'TV Shows', path: '/shows' },
      { name: show.name, path: `/shows/${params.slug}` },
    ]),
  ];

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Hero section with backdrop */}
      <div className="relative w-full aspect-[16/9] min-h-[300px] max-h-[46vh] overflow-hidden">
        {show.backdrop_path ? (
          <Image
            src={`https://image.tmdb.org/t/p/original${show.backdrop_path}`}
            alt={`${show.name} backdrop`}
            fill
            className="object-cover object-[50%_45%]"
            priority
            sizes="100vw"
          />
        ) : (
          <div className="absolute inset-0 bg-brand-surface" />
        )}
        {/* Gradient overlay — keeps text readable, lets image breathe */}
        <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgb(15,15,15) 8%, rgba(15,15,15,0.75) 22%, rgba(15,15,15,0.2) 38%, transparent 55%)' }} />
        {/* Phones: the title block covers most of the photo, so darken more of it */}
        <div className="absolute inset-0 sm:hidden" style={{ background: 'linear-gradient(to top, rgba(15,15,15,0.95) 30%, rgba(15,15,15,0.6) 60%, transparent 85%)' }} />

        {/* Content overlay */}
        <div className="absolute bottom-0 left-0 right-0 max-w-7xl mx-auto px-4 sm:px-6 pb-6">
          <nav className="flex items-center gap-1 text-xs text-brand-text-muted mb-3" aria-label="Breadcrumb">
            <Link href="/shows" className="hover:text-brand-text-secondary transition-colors">TV</Link>
            <span>/</span>
            <span className="text-brand-text-secondary truncate max-w-[200px]">{show.name}</span>
          </nav>
          <p className="text-xs uppercase tracking-widest text-brand-gold mb-2">Show Analysis</p>
          <h1 className={`font-medium text-brand-text-primary mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 ${
            show.name.length > 22
              ? 'text-2xl sm:text-3xl md:text-4xl'
              : show.name.length > 14
                ? 'text-3xl sm:text-4xl'
                : 'text-3xl sm:text-4xl md:text-5xl'
          }`}>
            <span>{show.name}</span>
            {show.humor_index > 0 && (
              <span className="text-brand-gold font-mono text-xl sm:text-2xl md:text-3xl">
                {formatIndex(show.humor_index)}
              </span>
            )}
          </h1>
          {showRank > 0 && (
            <p className="mb-2 font-mono text-sm text-brand-text-primary">
              #{showRank} of {scoredShowCount}
              {tierNo > 0 && <> · <Link href="/#leaderboard" className="text-brand-gold hover:underline">{tierName(tierNo)}</Link></>}
              {shortRun && me?.scored_episodes ? <span className="text-brand-text-muted"> · short run, {me.scored_episodes} episodes</span> : null}
            </p>
          )}
          {pendingRescore && show.humor_index > 0 && (
            <p className="mb-2 text-sm text-brand-text-secondary">Scored on our earlier model, so unranked. Estimated on the current model: {estimateText(show.humor_index)}.</p>
          )}
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <FormatBadge format={show.format} />
            <LogButton
              className="!py-1"
              item={{ kind: 'show', ref: params.slug, title: show.name, subtitle: show.network ?? undefined, href: `/shows/${params.slug}/`, hi: isAwaitingRescore(params.slug) ? null : show.humor_index }}
            />
            {show.network && (
              <span className="text-xs bg-brand-surface/80 border border-brand-border rounded-full px-2.5 py-0.5 text-brand-text-secondary">
                {show.network}
              </span>
            )}
            {show.aired && (
              <span className="text-xs text-brand-text-muted">{show.aired}</span>
            )}
            {show.genres?.map(g => (
              <span key={g} className="text-xs text-brand-text-muted bg-brand-surface/60 rounded px-1.5 py-0.5">
                {g}
              </span>
            ))}
          </div>
          {show.created_by && show.created_by.length > 0 && (
            <p className="text-xs text-brand-text-muted mb-1">
              Created by <span className="text-brand-text-secondary">{show.created_by.join(', ')}</span>
            </p>
          )}
          {show.stars && show.stars.length > 0 && (
            <p className="text-xs text-brand-text-muted">
              Starring <span className="text-brand-text-secondary">{show.stars.join(', ')}</span>
            </p>
          )}
        </div>
      </div>

      {/* The three best lines, before anything else asks for attention */}
      {topQuotes.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-2">
          <div className="flex items-baseline justify-between gap-4 mb-3">
            <h2 className="font-serif text-2xl text-brand-text-primary">The best of {show.name}</h2>
            <Link href={`/shows/${show.slug}/best-jokes/`} className="text-xs text-brand-gold hover:underline shrink-0">Top 50 →</Link>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {topQuotes.map(q => (
              <Link key={`${q.season}-${q.episode}-${q.rank}`} href={`/shows/${show.slug}/${q.season}/${q.episode}/`}
                className="group rounded-xl border border-brand-border bg-brand-card p-4 hover:border-brand-gold/40 transition-colors flex flex-col">
                <p className="text-[15px] text-brand-text-primary leading-relaxed line-clamp-4">&ldquo;{q.text}&rdquo;</p>
                <p className="mt-auto pt-3 text-xs text-brand-text-muted">
                  {q.characters[0] ? <span className="text-brand-text-secondary">{q.characters[0]}</span> : null}
                  {q.characters[0] ? ' · ' : ''}S{q.season}E{q.episode} {q.episodeTitle}
                  <span className="float-right font-mono text-brand-gold">{q.score.toFixed(1)}</span>
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Score cards */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="flex flex-col items-center">
            <ScoreGauge score={show.humor_index} size={130} label="Humor Index" />
            {show.ci_95_low != null && show.ci_95_high != null && (
              <p className="text-[11px] text-brand-text-muted mt-2 font-mono">
                95% CI: {show.ci_95_low.toFixed(1)}–{show.ci_95_high.toFixed(1)}
              </p>
            )}
          </div>
          <div className="relative flex-1 w-full">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <ScoreCard label="JPM" value={show.avg_jpm} sub="Jokes per minute" />
              <ScoreCard label="Craft" value={show.avg_craft} sub="Avg craft score" />
              <ScoreCard label="Impact" value={show.avg_impact} sub="Avg impact score" />
              {show.avg_imdb_rating && (
                <ScoreCard label="IMDb" value={show.avg_imdb_rating} sub="Avg episode rating" />
              )}
              <div className={show.avg_imdb_rating ? 'col-span-2 sm:col-span-1' : ''}>
                <ScoreCard
                  label="Jokes Analyzed"
                  value={show.total_jokes_analyzed.toLocaleString()}
                  sub={`${episodes.length} episodes`}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Answer-first quick answer — verbatim-liftable for AI answer engines (scored shows only) */}
        {show.humor_index > 0 && (
          <p className="mt-6 text-sm sm:text-base text-brand-text-secondary leading-relaxed bg-brand-surface/60 border border-brand-border rounded-lg p-4">
            <span className="text-brand-text-primary font-medium">Where {show.name} ranks.</span>{' '}
            {showRank > 0 ? (
              <>
                #{showRank} of the {scoredShowCount} shows on our current scoring model
                {tierNo > 0 ? `, in ${tierName(tierNo)}${tieMates.length ? ` with ${tieMates.join(', ')}: a statistical tie` : ''}` : ''}.
                {' '}Its Humor Index is {formatIndex(show.humor_index)}, from an AI analysis of {show.total_jokes_analyzed.toLocaleString()} jokes across {episodes.filter(e => e.humor_index > 0).length || show.total_episodes} episodes.
                {' '}Every ranked show scores between {formatIndex(boardBottom)} and {formatIndex(boardTop)}, so read the number by its rank, not as a grade out of 100.
                {shortRun && <>{' '}With only {me?.scored_episodes} episodes it’s a short run: see where it lands on the <Link href="/?sort=best22#leaderboard" className="text-brand-gold hover:underline">Best 22</Link> view.</>}
              </>
            ) : (
              <>
                {show.name} scores {formatIndex(show.humor_index)} from an AI analysis of {show.total_jokes_analyzed.toLocaleString()} jokes, on our earlier scoring model, so it is left unranked.
                {pendingRescore ? ` Shows moved to the current model gained 7 to 17 points, which would put ${show.name} at roughly ${estimateText(show.humor_index)}: an estimate, not a score. We are not rescoring older shows for now; new shows come first.` : ''}
              </>
            )}
            {' '}It averages {show.avg_jpm.toFixed(1)} jokes per minute, with a craft score of {show.avg_craft.toFixed(1)} and an impact score of {show.avg_impact.toFixed(1)}.
          </p>
        )}
      </div>

      {/* One more: a line at a time from this show, the cheapest next pageview there is. */}
      {(() => {
        const pool = roulette.filter(j => j.slug === show.slug);
        return pool.length >= 5 ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-8">
            <JokeRoulette pool={pool} firstLabel={`A great line from ${show.name}`} />
          </div>
        ) : null;
      })()}

      {/* Comedy DNA: this show's match for the visitor, or a one-tap face-off to get one */}
      {dnaJokes.show.length >= 3 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-6">
          <ShowDnaPanel slug={show.slug} name={show.name} showJokes={dnaJokes.show} otherJokes={dnaJokes.others} />
        </div>
      )}



      <ShowPageClient
        show={show}
        seasons={seasons}
        episodes={episodes}
        characters={characters}
        // Only the fields and rows the cast strip uses: the full file is ~70 KB per
        // show and was being serialized into every show page.
        characterProfiles={[...realCharacters].sort((a, b) => b.total_jokes - a.total_jokes).slice(0, 40).map(c => ({
          name: c.name, total_jokes: c.total_jokes, actor: c.actor, profile_path: c.profile_path, character_full_name: c.character_full_name,
          avg_craft: c.avg_craft, avg_impact: c.avg_impact, episodes_appeared: c.episodes_appeared, dominant_types: [],
        }))}
        comedyDna={comedyDna}
      />

      <RunningGagsPanel slug={params.slug} name={show.name} gags={runningGagsFor(params.slug)} />

      <FanFavoritesPanel slug={params.slug} name={show.name} />

      {/* Where to watch — affiliate (Phase 1) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <WhereToWatch show={show.name} />
      </div>

      {crossovers.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-10 mb-4">
          <CrossoverStrip items={crossovers} side="show" title="On the big screen"
            subtitle={`${show.name} cast in the comedy movies we've scored`} />
        </div>
      )}

      {/* Screen-reader / crawler-only full episode score table. The visible
          per-episode arc is a <canvas> (invisible to answer engines), so we
          mirror the underlying numbers here in real HTML. */}
      {episodes.length > 0 && (
        // sr-only goes on a wrapper: a <table> ignores the 1px clamp and widened phones to 504px.
        <div className="sr-only"><table>
          <caption>{show.name}: Humor Index for every scored episode</caption>
          <thead><tr><th>Season</th><th>Episode</th><th>Title</th><th>Humor Index</th></tr></thead>
          <tbody>
            {episodes.map(e => (
              <tr key={`${e.season}-${e.episode_number}`}>
                <td>{e.season}</td><td>{e.episode_number}</td><td>{e.title}</td><td>{formatIndex(e.humor_index)}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}

      {/* Intent sections — server-rendered for SEO: "funniest [show] episodes" + "is [show] worth watching" */}
      {(() => {
        const scored = episodes.filter(e => e.humor_index > 0);
        if (scored.length === 0) return null;
        const rankedEps = [...scored].sort(byHumorIndexDesc);
        const topEpisodes = rankedEps.slice(0, 5);
        // The top five are already on the page (Overview tab); this list carries on from #6.
        const nextEpisodes = rankedEps.slice(5, 15);
        const scoredShows = rankable(allShows).sort(byHumorIndexDesc);
        const rank = scoredShows.findIndex(s => s.slug === show.slug) + 1;
        const total = scoredShows.length;
        const best = topEpisodes[0];
        const faqLd = {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: `Is ${show.name} funny?`,
              acceptedAnswer: {
                '@type': 'Answer',
                text: `${show.name} earns a Humor Index of ${formatIndex(show.humor_index)}${rank > 0 ? `, ranking #${rank} of the ${total} shows on our current scoring model` : ''}. We scored every joke across ${scored.length} episodes; it averages ${show.avg_jpm.toFixed(1)} jokes per minute with a craft score of ${show.avg_craft.toFixed(1)} and impact of ${show.avg_impact.toFixed(1)}.`,
              },
            },
            ...(best ? [{
              '@type': 'Question',
              name: `What is the funniest ${show.name} episode?`,
              acceptedAnswer: {
                '@type': 'Answer',
                text: `"${best.title}" (S${best.season}E${String(best.episode_number).padStart(2, '0')}) is the funniest ${show.name} episode by Humor Index, scoring ${formatIndex(best.humor_index)} with ${best.total_jokes} scored jokes.`,
              },
            }] : []),
            {
              '@type': 'Question',
              name: `How many jokes per minute does ${show.name} have?`,
              acceptedAnswer: {
                '@type': 'Answer',
                text: `${show.name} averages ${show.avg_jpm.toFixed(1)} distinct scored jokes per minute across ${scored.length} analyzed episodes.`,
              },
            },
          ],
        };
        return (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 border-t border-brand-border">
            <AdSlot placement="in-feed" className="mb-10 max-w-3xl" />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
            <h2 className="text-xl font-medium text-brand-text-primary mb-2">
              The Funniest {show.name.replace(/^The /, '')} Episodes
            </h2>
            <p className="text-sm text-brand-text-secondary mb-5 max-w-2xl leading-relaxed">
              Of the {scored.length} {show.name} episode{scored.length !== 1 ? 's' : ''} we scored,
              {topEpisodes[0] ? <> &ldquo;{topEpisodes[0].title}&rdquo; rates highest.</> : null}{' '}
              {nextEpisodes.length > 0 ? 'The top five are above; here are the next ten.' : ''} Tap any
              episode for the full joke-by-joke breakdown.
            </p>
            <div className="space-y-2 mb-4">
              {(nextEpisodes.length > 0 ? nextEpisodes : topEpisodes).map((ep, i) => (
                <Link
                  key={`${ep.season}-${ep.episode_number}`}
                  href={`/shows/${show.slug}/${ep.season}/${ep.episode_number}`}
                  className="flex items-center gap-4 p-4 bg-brand-card border border-brand-border rounded-xl hover:border-brand-gold/40 transition-colors group"
                >
                  <span className="font-mono text-sm w-6 text-right text-brand-text-muted">
                    {i + 1 + (nextEpisodes.length > 0 ? 5 : 0)}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-brand-text-primary group-hover:text-brand-gold transition-colors truncate">
                      {ep.title}
                    </p>
                    <p className="text-xs text-brand-text-muted mt-0.5">
                      S{ep.season}E{String(ep.episode_number).padStart(2, '0')} · {ep.total_jokes} jokes
                    </p>
                  </div>
                  <span className="font-mono text-lg text-brand-gold shrink-0">{formatIndex(ep.humor_index)}</span>
                </Link>
              ))}
            </div>
            <div className="mb-8 flex flex-wrap gap-x-6 gap-y-2">
              <Link
                href={`/shows/${params.slug}/episodes-ranked`}
                className="text-sm text-brand-gold hover:underline"
              >
                See all {scored.length} {show.name} episodes ranked →
              </Link>
              <Link
                href={`/shows/${params.slug}/best-jokes`}
                className="text-sm text-brand-gold hover:underline"
              >
                The 50 funniest {show.name} quotes →
              </Link>
              {show.total_seasons > 1 && (
                <Link
                  href={`/shows/${params.slug}/arc`}
                  className="text-sm text-brand-gold hover:underline"
                >
                  {show.name} seasons ranked, best to worst →
                </Link>
              )}
            </div>

            <Link
              href={`/shows/${params.slug}/explore`}
              className="block mb-12 bg-brand-card border border-brand-border rounded-2xl p-5 hover:border-brand-gold/40 transition-colors group"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs uppercase tracking-widest text-brand-text-muted">Humor Index Explorer</span>
                  <p className="text-base font-medium text-brand-text-primary group-hover:text-brand-gold transition-colors mt-0.5">
                    Build your own cut of {show.name}
                  </p>
                  <p className="text-sm text-brand-text-secondary mt-1 max-w-xl">
                    Pick any seasons or episodes and see how funny that slice scores: compare eras, isolate a hot streak, or drop a weak season.
                  </p>
                </div>
                <span className="text-brand-gold text-sm shrink-0">Explore →</span>
              </div>
            </Link>


          </section>
        );
      })()}

      {/* Head-to-head matchups — internal links for SEO + discovery */}
      {(() => {
        const otherScored = allShows.filter(s => s.slug !== show.slug && s.humor_index > 0);
        if (otherScored.length === 0) return null;
        // Two best peers: closest score + the #1 show overall
        const byScoreDistance = [...otherScored].sort(
          (a, b) => Math.abs(a.humor_index - show.humor_index) - Math.abs(b.humor_index - show.humor_index)
        );
        const topRanked = [...otherScored].sort(byHumorIndexDesc)[0];
        const closestPeer = byScoreDistance[0];
        const peers = closestPeer.slug === topRanked.slug
          ? [closestPeer, byScoreDistance[1]].filter(Boolean)
          : [closestPeer, topRanked];
        const matchups = peers.map(peer => {
          const [a, b] = [show.slug, peer.slug].sort();
          return { peer, slug: `${a}-vs-${b}` };
        });
        return (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 border-t border-brand-border">
            <p className="text-xs uppercase tracking-widest text-brand-text-muted mb-2">Head-to-Head</p>
            <p className="text-lg font-medium text-brand-text-primary mb-5">
              How {show.name} stacks up
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {matchups.map(({ peer, slug }) => (
                <Link
                  key={slug}
                  href={`/compare/${slug}`}
                  className="flex items-center justify-between p-4 rounded-xl bg-brand-surface border border-brand-border hover:border-brand-gold/40 transition-colors group"
                >
                  <div>
                    <p className="text-sm text-brand-text-primary group-hover:text-brand-gold transition-colors">
                      {show.name} vs {peer.name}
                    </p>
                    <p className="text-xs text-brand-text-muted mt-0.5">
                      {formatIndex(show.humor_index)} · {formatIndex(peer.humor_index)}
                    </p>
                  </div>
                  <span className="text-brand-gold opacity-0 group-hover:opacity-100 transition-opacity">→</span>
                </Link>
              ))}
            </div>
            <Link
              href="/compare"
              className="inline-block mt-4 text-xs text-brand-text-muted hover:text-brand-gold transition-colors"
            >
              See all matchups →
            </Link>
          </section>
        );
      })()}

      {/* If you liked this show */}
      {recommendations.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 border-t border-brand-border">
          <p className="text-xs uppercase tracking-widest text-brand-gold mb-2">If You Liked {show.name}</p>
          <p className="text-lg font-medium text-brand-text-primary mb-6">The closest joke mix to {show.name}</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {recommendations.map(rec => {
              const recShow = allShows.find(s => s.slug === rec.slug);
              if (!recShow) return null;
              return (
                <Link
                  key={rec.slug}
                  href={`/shows/${rec.slug}`}
                  className="group block"
                >
                  <div className="relative bg-brand-card border border-brand-border rounded-xl overflow-hidden hover:border-brand-gold/40 transition-colors">
                    {recShow.backdrop_path && (
                      <div className="relative h-32 w-full">
                        <Image
                          src={`https://image.tmdb.org/t/p/w1280${recShow.backdrop_path}`}
                          alt={recShow.name}
                          fill
                          sizes="(min-width: 1024px) 400px, 100vw"
                          className="object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-brand-card via-transparent to-transparent" />
                      </div>
                    )}
                    <div className="p-4">
                      <h3 className="text-base font-medium text-brand-text-primary group-hover:text-brand-gold transition-colors mb-1">
                        {recShow.name}
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-brand-text-muted mb-2">
                        {recShow.network && <span>{recShow.network}</span>}
                        {recShow.aired && <span>{recShow.aired}</span>}
                        <FormatBadge format={recShow.format} />
                      </div>
                      {recShow.humor_index > 0 ? (
                        <p className="font-mono text-sm text-brand-gold">
                          Humor Index: {formatIndex(recShow.humor_index)}
                        </p>
                      ) : recShow.avg_imdb_rating ? (
                        <p className="text-xs text-brand-text-muted">
                          <span className="bg-[#F5C518] text-black font-bold text-[11px] px-1.5 py-0.5 rounded mr-1">IMDb</span>
                          {recShow.avg_imdb_rating.toFixed(1)} avg
                        </p>
                      ) : null}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
          <Link
            href={`/like/${show.slug}/`}
            className="inline-block mt-4 text-sm text-brand-gold hover:underline"
          >
            More shows like {show.name}, plus movies for its fans →
          </Link>
        </section>
      )}
    </div>
  );
}
