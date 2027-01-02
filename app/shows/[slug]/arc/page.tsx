import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getShow, getSeasons, getEpisodes } from '@/lib/data';
import { SHOW_SLUGS } from '@/lib/constants';
import PageHeader from '@/components/layout/PageHeader';
import BreadcrumbJsonLd from '@/components/seo/BreadcrumbJsonLd';
import ArcClient from './ArcClient';
import { SITE_URL } from '@/lib/site';
import { formatIndex } from '@/lib/scoring';
import { isAwaitingRescore } from '@/lib/scale';
import { rankSeasons, bestSeasonText, getsGoodText, seasonNames } from '@/lib/seasonRank';

export const dynamic = 'force-static';

export async function generateStaticParams() {
  return SHOW_SLUGS.map(slug => ({ slug }));
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const show = await getShow(params.slug);
  if (!show) return {};
  const alternates = { canonical: `${SITE_URL}/shows/${params.slug}/arc/` };
  let answers: ReturnType<typeof rankSeasons> = null;
  try { answers = rankSeasons(await getSeasons(params.slug)); } catch { /* not scored yet */ }
  if (!answers || answers.ranked.length < 2) {
    return {
      title: `${show.name} by Season: Every Joke Scored`,
      description: `${show.name}, season by season on the Humor Index, with the best and worst episode of each.`,
      alternates,
    };
  }
  // State the answer in the result itself: the ranked order, best first.
  const order = answers.ranked.slice(0, 5).map(s => `S${s.season} (${formatIndex(s.humor_index)})`).join(', ');
  const title = `${show.name} Seasons Ranked: ${seasonNames(answers.best)} ${answers.best.length > 1 ? 'Tie for Best' : 'Is the Best'}`;
  const description = `${answers.ranked.length > 5 ? 'Top five' : 'Best to worst'}: ${order}. ${answers.ranked.length === 2 ? 'Both' : `All ${answers.ranked.length}`} seasons of ${show.name} ranked by scoring every joke, with the best and worst episode of each.`;
  const images = [`/api/og?title=${encodeURIComponent(title)}&subtitle=${encodeURIComponent('The Humor Index')}`];
  return { title, description, alternates, openGraph: { title, description, images }, twitter: { card: 'summary_large_image', title, description, images } };
}

export default async function ArcPage({ params }: { params: { slug: string } }) {
  const show = await getShow(params.slug);
  if (!show) notFound();

  let seasons: Awaited<ReturnType<typeof getSeasons>> = [];
  let episodes: Awaited<ReturnType<typeof getEpisodes>> = [];
  try {
    seasons = await getSeasons(params.slug);
    episodes = await getEpisodes(params.slug);
  } catch {
    // No data yet for this show
  }
  const answers = rankSeasons(seasons);
  const multi = !!answers && answers.ranked.length > 1;
  const worstText = answers
    ? `${seasonNames(answers.worst)} ${answers.worst.length > 1 ? 'score' : 'scores'} lowest, at ${formatIndex(answers.worst[0].humor_index)}.`
    : '';

  const jsonLd = answers && multi
    ? [
        {
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: `${show.name} Seasons, Ranked`,
          numberOfItems: answers.ranked.length,
          itemListElement: answers.ranked.map((s, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            item: {
              '@type': 'TVSeason',
              name: `${show.name} Season ${s.season}`,
              seasonNumber: s.season,
              partOfSeries: { '@type': 'TVSeries', name: show.name },
            },
          })),
        },
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: [
            { q: `What is the best season of ${show.name}?`, a: bestSeasonText(show.name, answers) },
            { q: `What is the worst season of ${show.name}?`, a: worstText },
            { q: `When does ${show.name} get good?`, a: getsGoodText(show.name, answers) },
          ].map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })),
        },
      ]
    : null;

  return (
    <div>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
      <BreadcrumbJsonLd
        crumbs={[
          { name: 'Home', path: '/' },
          { name: 'TV Shows', path: '/shows' },
          { name: show.name, path: `/shows/${params.slug}` },
          { name: 'Seasons Ranked', path: `/shows/${params.slug}/arc` },
        ]}
      />
      <PageHeader width="max-w-4xl"
        label={multi ? 'Seasons Ranked' : 'By Season'}
        title={multi ? `${show.name} Seasons, Ranked` : `${show.name} by Season`}
        subtitle={answers && multi ? `${bestSeasonText(show.name, answers)} ${worstText}` : `${show.name} on the Humor Index, season by season.`}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-brand-text-muted mb-6">
          <Link href="/shows" className="hover:text-brand-text-secondary transition-colors">TV</Link>
          <span>/</span>
          <Link href={`/shows/${params.slug}`} className="hover:text-brand-text-secondary transition-colors">{show.name}</Link>
          <span>/</span>
          <span className="text-brand-text-secondary">{multi ? 'Seasons Ranked' : 'By Season'}</span>
        </div>

        {isAwaitingRescore(params.slug) && (
          <p className="text-xs text-brand-text-muted border border-brand-border rounded-md px-4 py-3 mb-6">
            {show.name} is scored on our earlier model and will be rescored on the current one. The order of
            its seasons is comparable within the show; the numbers are not comparable with rescored shows.{' '}
            <Link href="/methodology" className="text-brand-gold hover:underline">How we score →</Link>
          </p>
        )}

        {answers ? (
          <>
            <ArcClient slug={params.slug} show={show} seasons={seasons} episodes={episodes} answers={answers} />
            {multi && (
              <section className="mt-12 border-t border-brand-border pt-8 max-w-2xl">
                <h2 className="text-lg font-medium text-brand-text-primary mb-2">When does {show.name} get good?</h2>
                <p className="text-sm text-brand-text-secondary leading-relaxed">{getsGoodText(show.name, answers)}</p>
                {params.slug === 'the-office' && (
                  <p className="mt-3 text-sm text-brand-text-secondary leading-relaxed">
                    For the seasons without Michael Scott, see{' '}
                    <Link href="/blog/the-office-after-michael" className="text-brand-gold hover:underline">The Office after Michael</Link>.
                  </p>
                )}
              </section>
            )}
            <p className="mt-8 text-sm text-brand-text-secondary">
              More {show.name}:{' '}
              <Link href={`/shows/${params.slug}/episodes-ranked`} className="text-brand-gold hover:underline">every episode ranked</Link>,{' '}
              <Link href={`/shows/${params.slug}/best-jokes`} className="text-brand-gold hover:underline">the funniest quotes</Link>{' '}
              and <Link href="/rankings/best-seasons" className="text-brand-gold hover:underline">the best seasons of any sitcom</Link>.
            </p>
          </>
        ) : (
          <div className="text-center py-16">
            <p className="text-brand-text-muted">Season data not yet available for {show.name}.</p>
            <p className="text-xs text-brand-text-muted mt-2">Check back once more episodes are analyzed.</p>
          </div>
        )}
      </div>
    </div>
  );
}
