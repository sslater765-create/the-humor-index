import { withoutClips } from '@/lib/clipShows';
import Link from 'next/link';
import { getAllShows, getEpisodes } from '@/lib/data';
import PageHeader from '@/components/layout/PageHeader';
import SocialShare from '@/components/ui/SocialShare';
import EpisodesClient, { type RankedEpisode } from './EpisodesClient';
import BreadcrumbJsonLd from '@/components/seo/BreadcrumbJsonLd';
import { SITE_URL } from '@/lib/site';
import { rankable } from '@/lib/scale';
import ScaleNote from '@/components/ui/ScaleNote';
import { byHumorIndexDesc } from '@/lib/scoring';

export const dynamic = 'force-static';

export const metadata = {
  title: 'The 50 Funniest Sitcom Episodes of All Time, Ranked by Data',
  description:
    'Every episode of the shows on our current model, ranked by the Humor Index: each joke scored by AI for craft and impact. See which episodes scored highest on craft, impact, and joke density.',
  openGraph: {
    title: 'The 50 Funniest Sitcom Episodes, Ranked by AI Analysis',
    description: 'Every joke scored. Every episode ranked. The definitive list.',
    images: ['/og-image.png'],
  },
  alternates: {
    canonical: `${SITE_URL}/rankings/funniest-episodes/`,
  },
};

export default async function FunniestEpisodesPage() {
  const shows = rankable(await getAllShows());

  const allEpisodes: RankedEpisode[] = [];
  for (const show of shows) {
    try {
      const episodes = withoutClips(show.slug, await getEpisodes(show.slug));
      for (const ep of episodes) {
        if (ep.humor_index <= 0) continue;
        allEpisodes.push({
          showName: show.name,
          showSlug: show.slug,
          showFormat: show.format,
          season: ep.season,
          episode_number: ep.episode_number,
          title: ep.title,
          humor_index: ep.humor_index,
          jpm: ep.jpm,
          avg_craft: ep.avg_craft,
          avg_impact: ep.avg_impact,
          total_jokes: ep.total_jokes,
          imdb_rating: ep.imdb_rating,
          percentile_in_show: ep.percentile_in_show,
          ci_95_low: ep.ci_95_low,
          ci_95_high: ep.ci_95_high,
        });
      }
    } catch {
      // Show doesn't have episode data yet
    }
  }

  const ranked = [...allEpisodes].sort(byHumorIndexDesc).slice(0, 50);

  // Client pool = global top 50 + every show's top 10, deduped. The dropdown
  // derives its options from this pool, so every scored show is selectable —
  // picking a show surfaces its own best episodes even when none crack the
  // global top 50 (e.g. Larry Sanders, whose best episode ranks ~#108).
  const seen = new Set(ranked.map(e => `${e.showSlug}-${e.season}-${e.episode_number}`));
  const pool = [...ranked];
  const byShow = new Map<string, RankedEpisode[]>();
  for (const ep of allEpisodes) {
    const arr = byShow.get(ep.showSlug) ?? [];
    arr.push(ep);
    byShow.set(ep.showSlug, arr);
  }
  for (const arr of Array.from(byShow.values())) {
    arr.sort(byHumorIndexDesc);
    for (const ep of arr.slice(0, 10)) {
      const key = `${ep.showSlug}-${ep.season}-${ep.episode_number}`;
      if (!seen.has(key)) {
        seen.add(key);
        pool.push(ep);
      }
    }
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Funniest Sitcom Episodes of All Time',
    description: 'Data-driven ranking of the funniest sitcom episodes.',
    numberOfItems: ranked.length,
    itemListElement: ranked.map((ep, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'TVEpisode',
        name: ep.title,
        episodeNumber: ep.episode_number,
        partOfSeason: { '@type': 'TVSeason', seasonNumber: ep.season },
        partOfSeries: { '@type': 'TVSeries', name: ep.showName },
      },
    })),
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <BreadcrumbJsonLd
        crumbs={[
          { name: 'Home', path: '/' },
          { name: 'Rankings', path: '/rankings' },
          { name: 'Funniest Episodes', path: '/rankings/funniest-episodes' },
        ]}
      />
      <PageHeader width="max-w-4xl"
        label="Rankings"
        title="The Funniest Sitcom Episodes of All Time"
        subtitle="Every joke scored by AI, every episode ranked. Scores within about a point of each other are effectively tied."
      />
      <ScaleNote narrow />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <Link
          href="/rankings/best-christmas-episodes"
          className="flex items-center justify-between gap-4 mb-6 p-4 bg-brand-card border border-brand-gold/30 rounded-xl hover:border-brand-gold/60 transition-colors group"
        >
          <span className="text-sm text-brand-text-secondary">
            <span className="text-brand-gold font-medium">New:</span> the best Christmas sitcom episodes, ranked joke by joke
          </span>
          <span className="text-xs text-brand-text-muted group-hover:text-brand-gold transition-colors shrink-0">See the list →</span>
        </Link>
        <div className="mb-6">
          <SocialShare
            title="The 50 Funniest Sitcom Episodes, Ranked by Data"
            text="We analyzed thousands of jokes to rank the funniest sitcom episodes ever. #1 might surprise you."
            url="/rankings/funniest-episodes"
          />
        </div>

        <p className="text-sm text-brand-text-secondary mb-8 leading-relaxed max-w-2xl">
          We fed every line of dialogue through our AI comedy analyst, which scored each joke on
          craft (originality, structure, character integration) and impact (audience reaction).
          The Humor Index combines joke density, craft quality, peak moments, and memorability
          into a single score. Here are the episodes that came out on top.
        </p>

        <EpisodesClient episodes={pool} />

        <div className="mt-12 border-t border-brand-border pt-8">
          <p className="text-xs uppercase tracking-widest text-brand-text-muted mb-3">Methodology</p>
          <p className="text-sm text-brand-text-secondary leading-relaxed max-w-2xl">
            Episodes are ranked by the Humor Index, which weights peak joke density (15%),
            effective craft score (40%), raw impact (35%), weighted jokes-per-minute (10%),
            plus a memorability bonus for highly quotable moments.{' '}
            <Link href="/methodology" className="text-brand-gold hover:underline">
              Full methodology →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
