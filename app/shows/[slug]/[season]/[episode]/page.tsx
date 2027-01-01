import Link from 'next/link';
import { characterHref } from '@/lib/characterPages';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { getShow, getEpisodes, getEpisodeDetail, getSimilarEpisodes } from '@/lib/data';
import AdSlot from '@/components/ads/AdSlot';
import RankedRail from '@/components/ads/RankedRail';
import { formatIndex, parseStandoutIds, byHumorIndexDesc } from '@/lib/scoring';
import { getTier } from '@/lib/tiers';
import { isAwaitingRescore } from '@/lib/scale';
import { isClipEpisode, withoutClips } from '@/lib/clipShows';
import { SHOW_SLUGS } from '@/lib/constants';
import ScoreCard from '@/components/ui/ScoreCard';
import ScoreGauge from '@/components/ui/ScoreGauge';
import JokeRow from '@/components/ui/JokeRow';
import { loopFor } from '@/lib/jokeLoops';
import { jokeClips } from '@/lib/jokeClips';
import SocialShare from '@/components/ui/SocialShare';
import StreamingLinks from '@/components/ui/StreamingLinks';
import StickyEpisodeBar from '@/components/ui/StickyEpisodeBar';
import EpisodeDeepViewTracker from '@/components/analytics/EpisodeDeepViewTracker';
import { SITE_URL } from '@/lib/site';
import { getRankedEpisodeScores, topShare } from '@/lib/siteStats';
import { personSlug } from '@/lib/people';
import MiniLaughMap from '@/components/movies/MiniLaughMap';
import LogButton from '@/components/log/LogButton';
import { fanFavoritesForEpisode, normJokeText } from '@/components/shows/FanFavoritesPanel';

export const dynamic = 'force-static';

export async function generateStaticParams() {
  const params: { slug: string; season: string; episode: string }[] = [];
  for (const slug of SHOW_SLUGS) {
    try {
      const episodes = await getEpisodes(slug);
      for (const ep of episodes) {
        params.push({
          slug,
          season: String(ep.season),
          episode: String(ep.episode_number),
        });
      }
    } catch {
      // No episode data for this show yet
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string; season: string; episode: string };
}) {
  const show = await getShow(params.slug);
  const detail = await getEpisodeDetail(
    params.slug,
    parseInt(params.season),
    parseInt(params.episode)
  );
  if (!detail || !show) return {};
  const showName = show.name;
  const tier = getTier(detail.humor_index, isAwaitingRescore(params.slug) ? 'legacy' : 'current');

  // Pick top joke for the OG quote (highest craft+impact, with text + speaker)
  const topJoke = [...(detail.jokes ?? [])]
    .filter(j => j.text && j.text.length > 10 && j.text.length < 160)
    .sort((a, b) => ((b.craft_total ?? 0) + (b.impact_score ?? 0)) - ((a.craft_total ?? 0) + (a.impact_score ?? 0)))[0];

  const ogParams = new URLSearchParams({
    show: showName,
    title: detail.title,
    season: String(detail.season),
    episode: String(detail.episode_number),
    score: formatIndex(detail.humor_index),
    tier: tier.label,
    craft: detail.avg_craft.toFixed(1),
    impact: detail.avg_impact.toFixed(1),
    jokes: String(detail.total_jokes),
  });
  if (topJoke?.text) ogParams.set('quote', topJoke.text);
  if (topJoke?.characters?.[0]) ogParams.set('speaker', topJoke.characters[0]);

  const epLabel = `S${detail.season}E${String(detail.episode_number).padStart(2, '0')}`;
  const scoreNum = formatIndex(detail.humor_index);
  return {
    // Leads with "quotes": that's what people search for an episode ("30 rock reaganing quotes").
    title: `${showName} "${detail.title}" Quotes, Every Joke Ranked (${epLabel})`,
    description: topJoke?.text
      ? `"${topJoke.text.slice(0, 110)}${topJoke.text.length > 110 ? '…' : ''}" The best quotes from ${showName} ${epLabel}, all ${detail.total_jokes} jokes ranked. Humor Index ${scoreNum}.`
      : `The best quotes from ${showName} "${detail.title}" ${epLabel}, all ${detail.total_jokes} jokes ranked by craft and impact. Humor Index ${scoreNum} (${tier.label}).`,
    openGraph: {
      title: `${showName} "${detail.title}": ${tier.label} (${formatIndex(detail.humor_index)})`,
      description: `${detail.total_jokes} jokes scored. Craft ${detail.avg_craft.toFixed(1)} · Impact ${detail.avg_impact.toFixed(1)} · JPM ${detail.jpm}.`,
      images: [`/api/og/episode?${ogParams.toString()}`],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${showName} "${detail.title}": ${tier.label}`,
      description: `Humor Index ${formatIndex(detail.humor_index)}. ${detail.total_jokes} jokes scored.`,
      images: [`/api/og/episode?${ogParams.toString()}`],
    },
    alternates: {
      canonical: `${SITE_URL}/shows/${params.slug}/${params.season}/${params.episode}/`,
    },
  };
}

function insightHolds(d: { slug: string; total_jokes: number }): boolean {
  const text = (d as { insight?: string }).insight;
  if (!text || !isAwaitingRescore(d.slug)) return false;
  const n = text.match(/(\d+) (?:total )?jokes/);
  return !n || Math.abs(Number(n[1]) - d.total_jokes) <= 3;
}

export default async function EpisodePage({
  params,
}: {
  params: { slug: string; season: string; episode: string };
}) {
  const seasonNum = parseInt(params.season);
  const episodeNum = parseInt(params.episode);

  const [show, episodes, detail] = await Promise.all([
    getShow(params.slug),
    getEpisodes(params.slug),
    getEpisodeDetail(params.slug, seasonNum, episodeNum),
  ]);
  const allEpScores = await getRankedEpisodeScores();

  if (!show || !detail) notFound();

  const isClip = isClipEpisode(params.slug, seasonNum, episodeNum);
  const allEpisodes = withoutClips(params.slug, episodes).sort(byHumorIndexDesc);
  const rank = allEpisodes.findIndex(e => e.season === seasonNum && e.episode_number === episodeNum) + 1;

  // Find next/prev episodes in season order
  // In airing order across the whole run, so S4E1 links back to the S3 finale.
  const seasonEpisodes = [...episodes]
    .sort((a, b) => a.season - b.season || a.episode_number - b.episode_number);
  const currentIdx = seasonEpisodes.findIndex(e => e.season === seasonNum && e.episode_number === episodeNum);
  const prevEp = currentIdx > 0 ? seasonEpisodes[currentIdx - 1] : null;
  const nextEp = currentIdx < seasonEpisodes.length - 1 ? seasonEpisodes[currentIdx + 1] : null;

  // standout_joke_ids is a JSON-encoded string in the data and jokes are keyed
  // by `index`, not `id`. Matching on j.id ran .includes() against a string and
  // never matched, so the standout section never rendered on any episode.
  const standoutIds = new Set(parseStandoutIds(detail.standout_joke_ids));
  // Top 5 by craft + impact; "standout moments" lists only standouts not already in it.
  const topJokeList = [...detail.jokes]
    .sort((a, b) => ((b.craft_total || 0) + (b.impact_score || 0)) - ((a.craft_total || 0) + (a.impact_score || 0)))
    .slice(0, 5);
  // Cartoon loops: the best-scored telling of a line gets it, once per page.
  const loops = new Map<number, number>();
  for (const j of [...detail.jokes].sort((a, b) => (b.craft_total + b.impact_score) - (a.craft_total + a.impact_score))) {
    const id = loopFor(params.slug, detail.season, detail.episode_number, j.text || '');
    if (id && !Array.from(loops.values()).includes(id)) loops.set(j.index, id);
  }
  const clips = jokeClips(params.slug, detail.jokes.map(j => ({ key: j.index, text: j.text || '', score: j.craft_total + j.impact_score, s: detail.season, e: detail.episode_number })));
  const topJokeIdx = new Set(topJokeList.map(j => j.index));
  // Fan-favorite lines (the ones everyone quotes) are pinned on the episode
  // where they rank best, so they never hide inside the collapsed full list.
  const favByText = fanFavoritesForEpisode(params.slug, seasonNum, episodeNum);
  const fanFavJokes = favByText.size
    ? detail.jokes
        .filter(j => !topJokeIdx.has(j.index) && favByText.has(normJokeText(j.text || '')))
        .map(j => ({ joke: j, fav: favByText.get(normJokeText(j.text || ''))! }))
    : [];
  const fanFavIdx = new Set(fanFavJokes.map(f => f.joke.index));
  const standoutJokes = detail.jokes.filter(j => standoutIds.has(j.index) && !topJokeIdx.has(j.index) && !fanFavIdx.has(j.index));
  const similar = await getSimilarEpisodes(params.slug, seasonNum, episodeNum, 4);
  const regularJokes = detail.jokes.filter(j => !standoutIds.has(j.index));

  // Unique, data-driven comedy summary for each episode (SEO + thin-content fix).
  const epTier = getTier(detail.humor_index, isAwaitingRescore(params.slug) ? 'legacy' : 'current');
  const charCounts = new Map<string, number>();
  for (const j of detail.jokes) {
    for (const c of (j.characters ?? [])) charCounts.set(c, (charCounts.get(c) ?? 0) + 1);
  }
  const topChar = Array.from(charCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  // Top 5 episodes for "more from this show"
  const topEpisodes = allEpisodes
    .filter(e => !(e.season === seasonNum && e.episode_number === episodeNum))
    .slice(0, 5);

  const epOgParams = new URLSearchParams({
    show: show.name,
    title: detail.title,
    season: String(detail.season),
    episode: String(detail.episode_number),
    score: formatIndex(detail.humor_index),
  });
  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'TVEpisode',
    name: detail.title,
    url: `${SITE_URL}/shows/${params.slug}/${params.season}/${params.episode}/`,
    episodeNumber: detail.episode_number,
    seasonNumber: detail.season,
    partOfSeries: {
      '@type': 'TVSeries',
      name: show.name,
      url: `${SITE_URL}/shows/${params.slug}/`,
    },
    image: `${SITE_URL}/api/og/episode?${epOgParams.toString()}`,
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: detail.humor_index,
      bestRating: 100,
      worstRating: 0,
      ratingCount: detail.total_jokes,
    },
  };
  if (detail.tmdb_overview) jsonLd.description = detail.tmdb_overview;
  if (detail.air_date) jsonLd.datePublished = detail.air_date;

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Shows', item: `${SITE_URL}/shows/` },
            { '@type': 'ListItem', position: 2, name: show.name, item: `${SITE_URL}/shows/${params.slug}/` },
            { '@type': 'ListItem', position: 3, name: `S${seasonNum}E${String(episodeNum).padStart(2, '0')}: ${detail.title}`, item: `${SITE_URL}/shows/${params.slug}/${params.season}/${params.episode}/` },
          ],
        }) }}
      />
      <EpisodeDeepViewTracker
        show={params.slug}
        season={seasonNum}
        episode={episodeNum}
      />
      <StickyEpisodeBar
        title={detail.title}
        season={seasonNum}
        episode={episodeNum}
        humorIndex={detail.humor_index}
      />

      {/* Hero backdrop */}
      <div className="relative w-full h-[260px] sm:h-[380px] overflow-hidden">
        {detail.still_path || show.backdrop_path ? (
          <Image
            src={detail.still_path ? `https://image.tmdb.org/t/p/original${detail.still_path}` : `https://image.tmdb.org/t/p/w1280${show.backdrop_path}`}
            alt={detail.still_path ? `${show.name}, "${detail.title}"` : `${show.name} backdrop`}
            sizes="100vw"
            fill
            className="object-cover object-center"
            priority
          />
        ) : (
          <div className="absolute inset-0 bg-brand-surface" />
        )}
        <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgb(15,15,15) 15%, rgba(15,15,15,0.7) 40%, rgba(15,15,15,0.1) 65%, transparent 100%)' }} />

        <div className="absolute bottom-0 left-0 right-0 max-w-6xl mx-auto px-4 sm:px-6 pb-5">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-1 text-xs text-brand-text-muted mb-3" aria-label="Breadcrumb">
            <Link href="/shows" className="hover:text-brand-text-secondary transition-colors">TV</Link>
            <span>/</span>
            <Link href={`/shows/${params.slug}`} className="hover:text-brand-text-secondary transition-colors truncate max-w-[120px]">
              {show.name}
            </Link>
            <span>/</span>
            <span className="text-brand-text-secondary truncate max-w-[200px]">
              S{detail.season}E{String(detail.episode_number).padStart(2, '0')}
            </span>
          </nav>

          <p className="text-xs uppercase tracking-widest text-brand-text-muted mb-1">
            Season {detail.season}, Episode {detail.episode_number}
            {detail.air_date && ` · ${detail.air_date}`}
          </p>
          <h1 className="font-serif italic text-3xl sm:text-5xl text-brand-text-primary leading-tight">{detail.title}</h1>
          {rank > 0 && (
            <p className="text-sm text-brand-text-muted mt-1">
              Ranked{' '}
              <span className="font-mono text-brand-gold">#{rank}</span>{' '}
              out of {allEpisodes.length} episodes in {show.name}
            </p>
          )}
          {isClip && <p className="text-sm text-brand-text-muted mt-1">Clip show, not ranked</p>}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-8 lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-14">
      <div className="min-w-0">
        {/* Episode description */}
        {detail.tmdb_overview && (
          <p className="text-sm text-brand-text-secondary leading-relaxed mb-3">
            {detail.tmdb_overview}
          </p>
        )}

        {/* AI insight one-liner. Written against the earlier model's numbers, so it
            only runs on shows still on that model, and only if its joke count holds. */}
        {insightHolds(detail) && (
          <p className="text-sm italic text-brand-gold/90 leading-relaxed mb-4 border-l-2 border-brand-gold/40 pl-3">
            {(detail as any).insight}
          </p>
        )}

        {/* Crew: director + writers */}
        {((detail as any).director?.length > 0 || (detail as any).writers?.length > 0) && (
          <p className="text-xs text-brand-text-muted mb-3">
            {(detail as any).director?.length > 0 && (
              <>
                Directed by {Array.from(new Set<string>((detail as any).director)).map((n: string, i: number) => <span key={n}>{i > 0 && ', '}{isAwaitingRescore(params.slug) ? <span className="text-brand-text-secondary">{n}</span> : <Link href={`/people/${personSlug(n)}/`} className="text-brand-text-secondary hover:text-brand-gold">{n}</Link>}</span>)}
              </>
            )}
            {(detail as any).director?.length > 0 && (detail as any).writers?.length > 0 && ' · '}
            {(detail as any).writers?.length > 0 && (
              <>
                Written by {Array.from(new Set<string>((detail as any).writers)).slice(0, 3).map((n: string, i: number) => <span key={n}>{i > 0 && ', '}{isAwaitingRescore(params.slug) ? <span className="text-brand-text-secondary">{n}</span> : <Link href={`/people/${personSlug(n)}/`} className="text-brand-text-secondary hover:text-brand-gold">{n}</Link>}</span>)}
              </>
            )}
          </p>
        )}

        {/* Guest stars */}
        {(detail as any).guest_stars?.length > 0 && (
          <div className="flex flex-wrap items-center gap-1 mb-4 text-xs text-brand-text-muted">
            <span>Featuring</span>
            {(detail as any).guest_stars.slice(0, 6).map((g: any, i: number) => (
              <span key={i}>
                {characterHref(params.slug, g.character?.split(' ')[0] || g.name) ? (
                  <Link
                    href={characterHref(params.slug, g.character?.split(' ')[0] || g.name)!}
                    className="text-brand-text-secondary hover:text-brand-gold transition-colors"
                  >
                    {g.name}
                  </Link>
                ) : (
                  <span className="text-brand-text-secondary">{g.name}</span>
                )}
                {i < Math.min((detail as any).guest_stars.length, 6) - 1 && ','}
              </span>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <LogButton item={{
            kind: 'episode',
            ref: `${params.slug}/${seasonNum}/${episodeNum}`,
            title: detail.title,
            subtitle: `${show.name} · S${seasonNum}E${String(episodeNum).padStart(2, '0')}`,
            href: `/shows/${params.slug}/${seasonNum}/${episodeNum}/`,
            hi: isAwaitingRescore(params.slug) ? null : detail.humor_index,
          }} />
          <StreamingLinks
            showSlug={params.slug}
            episodeLabel={`S${seasonNum}E${String(episodeNum).padStart(2, '0')}`}
          />
          <SocialShare
            title={`${show.name} "${detail.title}": Humor Index: ${formatIndex(detail.humor_index)}`}
            text={`"${detail.title}" scored ${formatIndex(detail.humor_index)} on The Humor Index. ${detail.total_jokes} jokes analyzed.`}
            url={`/shows/${params.slug}/${params.season}/${params.episode}`}
          />
        </div>

      {/* Score cards */}
      <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6 mb-8 sm:mb-10">
        <div className="flex flex-col items-center">
          <ScoreGauge score={detail.humor_index} size={110} label="Humor Index" />
          <div className="flex flex-col items-center mt-2 gap-0.5">
            {detail.ci_95_low != null && detail.ci_95_high != null && (
              <p className="text-[11px] text-brand-text-muted font-mono">
                95% CI: {detail.ci_95_low.toFixed(1)}–{detail.ci_95_high.toFixed(1)}
              </p>
            )}
            {detail.percentile_in_show != null && (
              <p className="text-[11px] text-brand-text-muted">
                <span className="text-brand-gold">p{Math.round(detail.percentile_in_show)}</span> in {show.name}
              </p>
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-3 flex-1 w-full">
          <ScoreCard label="WAR" value={(detail as any).war ?? 0} sub="Wins Above Replacement" />
          <ScoreCard label="JPM" value={detail.jpm} sub={`${detail.total_jokes} jokes`} />
          <ScoreCard label="Craft" value={detail.avg_craft} />
          <ScoreCard label="Impact" value={detail.avg_impact} />
          {detail.imdb_rating ? (
            <ScoreCard label="IMDb" value={detail.imdb_rating} sub={`${(detail.imdb_votes ?? 0).toLocaleString()} votes`} />
          ) : (
            <ScoreCard label="Total Jokes" value={detail.total_jokes} />
          )}
        </div>
      </div>

      {/* Data-driven comedy summary — unique per episode */}
      <p className="text-sm text-brand-text-secondary leading-relaxed mb-8">
        {rank > 0 ? (
          <>&ldquo;{detail.title}&rdquo; ranks <span className="text-brand-text-primary">#{rank} of {allEpisodes.length}</span> {show.name} episodes on the Humor Index, scoring <span className="text-brand-gold font-mono">{formatIndex(detail.humor_index)}</span> ({epTier.label}). </>
        ) : (
          <>&ldquo;{detail.title}&rdquo; scores <span className="text-brand-gold font-mono">{formatIndex(detail.humor_index)}</span> on the Humor Index ({epTier.label}). </>
        )}
        {isClip && <>It isn&rsquo;t ranked, because it replays jokes from earlier episodes. </>}
        {!isClip && !isAwaitingRescore(params.slug) && allEpScores.length > 0 && (
          <>That puts it in the <span className="text-brand-text-primary">{topShare(detail.humor_index, allEpScores)}</span> of all {allEpScores.length.toLocaleString()} episodes we rank. </>
        )}
        The episode packs <span className="text-brand-text-primary">{detail.total_jokes} scored jokes</span> at {detail.jpm.toFixed(1)} per minute, averaging {detail.avg_craft.toFixed(1)} on craft and {detail.avg_impact.toFixed(1)} on impact{topChar ? <>, with <span className="text-brand-text-primary">{topChar}</span> landing the most laughs</> : ''}. Every joke is ranked below with its individual craft and impact scores.
      </p>


      {/* Laugh Map: the episode's jokes in running order, in ten equal slices.
          TV transcripts don't carry reliable timestamps, so this is order, not minutes. */}
      {detail.jokes?.length >= 20 && (() => {
        const js = detail.jokes;
        const N = 10, per = js.length / N;
        const bins = Array.from({ length: N }, (_, b) => {
          const slice = js.slice(Math.round(b * per), Math.round((b + 1) * per));
          return { start: b, end: b + 1, count: slice.length, total: slice.reduce((t, j) => t + (j.impact_score || 0), 0), best: null };
        });
        const peak = bins.reduce((a, b, i) => (b.total > bins[a].total ? i : a), 0);
        const where = peak < 3 ? 'the opening' : peak > 6 ? 'the final stretch' : 'the middle';
        return (
          <section className="mb-10 rounded-xl border border-brand-border bg-brand-card p-4 sm:p-5">
            <div className="flex items-baseline justify-between gap-3 mb-3">
              <p className="text-sm text-brand-text-primary">The Laugh Map</p>
              <p className="text-xs text-brand-gold">Hits hardest in {where}</p>
            </div>
            <MiniLaughMap bins={bins} className="h-16" />
            <div className="flex justify-between text-[11px] text-brand-text-muted mt-1.5">
              <span>Cold open</span><span>Final scene</span>
            </div>
            <p className="text-[11px] text-brand-text-muted mt-2">Each bar is a tenth of the episode&rsquo;s jokes in running order; taller and brighter means harder-landing jokes.</p>
          </section>
        );
      })()}

      {/* Top Jokes — best jokes first */}
      {(() => {
        const topJokes = topJokeList;
        return topJokes.length > 0 ? (
          <section className="mb-10">
            <p className="text-xs uppercase tracking-widest text-brand-gold mb-3">
              Top Jokes
            </p>
            <div className="space-y-3">
              {topJokes.map(joke => {
                const fav = favByText.get(normJokeText(joke.text || ''));
                return (
                  <div key={joke.index}>
                    {fav && (
                      <p className="mb-1 text-xs text-brand-text-muted">
                        <span className="text-brand-gold">Fan favorite:</span> <span className="text-brand-text-secondary">{fav.label}</span>
                        {fav.rank ? <> · #{fav.rank.toLocaleString()} of {fav.of.toLocaleString()} {show.name} jokes</> : null}
                      </p>
                    )}
                    <JokeRow joke={joke} isStandout showSlug={params.slug} loop={loops.get(joke.index)} clip={clips.get(joke.index)} showName={show.name} />
                  </div>
                );
              })}
            </div>
          </section>
        ) : null;
      })()}

      {fanFavJokes.length > 0 && (
        <section className="mb-10">
          <p className="text-xs uppercase tracking-widest text-brand-gold mb-3">
            Fan Favorites
          </p>
          <div className="space-y-3">
            {fanFavJokes.map(({ joke, fav }) => (
              <div key={joke.index}>
                <p className="mb-1 text-xs text-brand-text-muted">
                  <span className="text-brand-text-secondary">{fav.label}</span>
                  {fav.rank ? <> · #{fav.rank.toLocaleString()} of {fav.of.toLocaleString()} {show.name} jokes</> : null}
                </p>
                <JokeRow joke={joke} isStandout showSlug={params.slug} loop={loops.get(joke.index)} clip={clips.get(joke.index)} showName={show.name} />
              </div>
            ))}
          </div>
        </section>
      )}

      <AdSlot placement="in-article" className="mb-10" />

      {/* Standout moments */}
      {standoutJokes.length > 0 && (
        <section className="mb-10">
          <p className="text-xs uppercase tracking-widest text-brand-text-muted mb-3">
            Standout Moments
          </p>
          <div className="space-y-3">
            {standoutJokes.map(joke => (
              <JokeRow key={joke.index} joke={joke} isStandout showSlug={params.slug} loop={loops.get(joke.index)} clip={clips.get(joke.index)} showName={show.name} />
            ))}
          </div>
        </section>
      )}

      {/* All jokes — collapsed behind <details> to avoid 80+ row DOM dump */}
      <section>
        <details className="group">
          <summary className="list-none cursor-pointer flex items-center justify-between mb-3 select-none">
            <p className="text-xs uppercase tracking-widest text-brand-text-muted">
              All {detail.jokes.length} jokes
            </p>
            <span className="text-xs text-brand-gold group-open:hidden">Show all ↓</span>
            <span className="text-xs text-brand-gold hidden group-open:inline">Hide ↑</span>
          </summary>
          <div className="space-y-2">
            {regularJokes.map(joke => (
              <JokeRow key={joke.index} joke={joke} showSlug={params.slug} loop={loops.get(joke.index)} clip={clips.get(joke.index)} showName={show.name} />
            ))}
          </div>
        </details>
      </section>

      {/* Weakest section — surfaced as "the part you fast-forward" */}
      {detail.weakest_section && (
        <div className="mt-8 bg-brand-surface border border-brand-border rounded-xl p-5">
          <div className="flex items-start gap-3">
            <span className="text-2xl leading-none select-none" aria-hidden>⏩</span>
            <div className="flex-1">
              <p className="text-xs uppercase tracking-widest text-brand-text-muted mb-1">The part you fast-forward</p>
              <p className="text-sm text-brand-text-secondary leading-relaxed">
                Our scorer flagged <span className="font-mono text-brand-text-primary">{detail.weakest_section}</span>{' '}
                as the stretch with the fewest or weakest comedic moments. Everything else lands harder.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* No inline newsletter box here: the sticky bar and the footer already ask. */}

      {/* Next / Previous episode navigation */}
      <div className="mt-10 grid grid-cols-2 gap-3 border-t border-brand-border pt-6">
        {prevEp ? (
          <Link
            href={`/shows/${params.slug}/${prevEp.season}/${prevEp.episode_number}`}
            className="group flex min-w-0 flex-col p-3 rounded-xl hover:bg-brand-surface transition-colors"
          >
            <span className="text-xs text-brand-text-muted group-hover:text-brand-gold transition-colors">← Previous</span>
            <span className="text-sm text-brand-text-secondary group-hover:text-brand-text-primary transition-colors line-clamp-2">
              S{prevEp.season}E{String(prevEp.episode_number).padStart(2, '0')}: {prevEp.title}
            </span>
          </Link>
        ) : <div />}
        {nextEp ? (
          <Link
            href={`/shows/${params.slug}/${nextEp.season}/${nextEp.episode_number}`}
            className="group flex min-w-0 flex-col items-end text-right p-3 rounded-xl hover:bg-brand-surface transition-colors"
          >
            <span className="text-xs text-brand-text-muted group-hover:text-brand-gold transition-colors">Next →</span>
            <span className="text-sm text-brand-text-secondary group-hover:text-brand-text-primary transition-colors line-clamp-2">
              S{nextEp.season}E{String(nextEp.episode_number).padStart(2, '0')}: {nextEp.title}
            </span>
          </Link>
        ) : <div />}
      </div>

      {/* More like this: other shows' episodes with the closest joke mix */}
      {similar.length > 0 && (
        <section className="mt-10 border-t border-brand-border pt-6">
          <p className="text-xs uppercase tracking-widest text-brand-gold mb-1">If you liked this episode</p>
          <p className="text-sm text-brand-text-secondary mb-4">Episodes from other shows with the closest mix of joke types.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {similar.map(ep => (
              <Link key={`${ep.slug}-${ep.season}-${ep.episode}`} href={`/shows/${ep.slug}/${ep.season}/${ep.episode}`}
                className="group relative flex items-end h-28 rounded-xl overflow-hidden border border-brand-border hover:border-brand-gold/50 transition-colors">
                {ep.backdrop_path && (
                  <Image src={`https://image.tmdb.org/t/p/w780${ep.backdrop_path}`} alt="" fill sizes="(min-width: 640px) 380px, 100vw" className="object-cover opacity-60 group-hover:opacity-80 group-hover:scale-105 transition-ui duration-300" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-brand-dark via-brand-dark/60 to-transparent" />
                <div className="relative p-3 w-full flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-widest text-brand-text-muted">{ep.show} · S{ep.season}E{String(ep.episode).padStart(2, '0')}</p>
                    <p className="text-sm text-brand-text-primary font-medium truncate group-hover:text-brand-gold transition-colors">{ep.title}</p>
                  </div>
                  <span className="font-mono text-lg text-brand-gold shrink-0">{formatIndex(ep.humor_index)}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Top episodes from this show */}
      {topEpisodes.length > 0 && (
        <section className="mt-10 border-t border-brand-border pt-6">
          <p className="text-xs uppercase tracking-widest text-brand-text-muted mb-3">
            Top {show.name} episodes
          </p>
          <div className="space-y-2">
            {topEpisodes.map((ep, i) => (
              <Link
                key={`${ep.season}-${ep.episode_number}`}
                href={`/shows/${params.slug}/${ep.season}/${ep.episode_number}`}
                className="flex items-center justify-between p-3 rounded-lg hover:bg-brand-surface transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-brand-text-muted w-5">{i + 1}</span>
                  <div>
                    <span className="text-sm text-brand-text-primary group-hover:text-brand-gold transition-colors">
                      {ep.title}
                    </span>
                    <span className="text-xs text-brand-text-muted ml-2">
                      S{ep.season}E{String(ep.episode_number).padStart(2, '0')}
                    </span>
                  </div>
                </div>
                <span className="font-mono text-sm text-brand-gold">{formatIndex(ep.humor_index)}</span>
              </Link>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href={`/shows/${params.slug}`}
              className="inline-flex items-center gap-1.5 text-xs text-brand-gold hover:text-brand-gold-bright border border-brand-gold/30 hover:border-brand-gold rounded-lg px-3 py-2 transition-colors"
            >
              See every {show.name} episode ranked →
            </Link>
            <Link
              href="/compare"
              className="inline-flex items-center gap-1.5 text-xs text-brand-text-secondary hover:text-brand-gold border border-brand-border hover:border-brand-gold/40 rounded-lg px-3 py-2 transition-colors"
            >
              Compare {show.name} to other shows →
            </Link>
          </div>
        </section>
      )}
      </div>
      <RankedRail exclude={params.slug} />
      </div>
    </div>
  );
}
