import Link from 'next/link';
import { getMovies, shortTitle } from '@/lib/movies';
import PageHeader from '@/components/layout/PageHeader';
import SocialShare from '@/components/ui/SocialShare';
import BreadcrumbJsonLd from '@/components/seo/BreadcrumbJsonLd';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';

function ordinal(n: number) {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

async function rankedByJpm() {
  return (await getMovies())
    .filter(m => (m.avg_jpm || 0) > 0)
    .sort((a, b) => b.avg_jpm - a.avg_jpm);
}

// Every number below is computed from the live film data, so the copy and the
// search snippet stay right as films are added.
export async function generateMetadata() {
  const films = await rankedByJpm();
  const first = films[0];
  const last = films[films.length - 1];
  const description = `Which comedy movie has the most jokes per minute? We scored every joke in ${films.length} comedy films. ${first ? `${shortTitle(first.title)} leads at ${first.avg_jpm.toFixed(2)} a minute` : ''}${last && last !== first ? `; ${shortTitle(last.title)} is the slowest at ${last.avg_jpm.toFixed(2)}` : ''}. See the full ranking.`;
  return {
    title: 'Jokes Per Minute: Comedy Movies Ranked by Joke Density',
    description,
    openGraph: {
      title: 'Jokes Per Minute: Comedy Movies Ranked by Joke Density',
      description: `We counted every joke in ${films.length} comedy movies. Here is the jokes-per-minute ranking.`,
      images: ['/og-image.png'],
    },
    alternates: { canonical: `${SITE_URL}/movies/jokes-per-minute/` },
  };
}

export default async function MovieJokesPerMinutePage() {
  const films = await rankedByJpm();
  const n = films.length;
  const fastest = films[0];
  const slowest = films[n - 1];
  const mostJokes = [...films].sort((a, b) => b.total_jokes - a.total_jokes)[0];
  const maxJpm = fastest?.avg_jpm || 1;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Comedy Movies Ranked by Jokes Per Minute',
      description: 'Comedy films ranked by average jokes per minute, measured by scoring every joke.',
      itemListElement: films.map((m, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: `${shortTitle(m.title)} (${m.year}): ${m.avg_jpm.toFixed(2)} jokes per minute`,
        url: `${SITE_URL}/movies/${m.slug}`,
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Which comedy movie has the most jokes per minute?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: `Of the ${n} comedy films we've scored, ${shortTitle(fastest.title)} (${fastest.year}) has the highest joke density at ${fastest.avg_jpm.toFixed(2)} jokes per minute. ${shortTitle(slowest.title)} (${slowest.year}) is the slowest at ${slowest.avg_jpm.toFixed(2)}, and still ranks ${ordinal(slowest.rank)} overall.`,
          },
        },
        {
          '@type': 'Question',
          name: 'Which comedy movie has the most jokes?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: `${shortTitle(mostJokes.title)} has the most scored jokes of any film on the Humor Index: ${mostJokes.total_jokes} in ${Math.round(mostJokes.runtime_minutes)} minutes.`,
          },
        },
        {
          '@type': 'Question',
          name: 'How is jokes per minute measured for movies?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Each film is split into reels of about 22 minutes and every reel is scored like a sitcom episode: every distinct joke is detected and graded by three independent runs. Jokes per minute is the total count divided by the running time.',
          },
        },
      ],
    },
  ];

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <BreadcrumbJsonLd
        crumbs={[
          { name: 'Home', path: '/' },
          { name: 'Movies', path: '/movies' },
          { name: 'Jokes Per Minute', path: '/movies/jokes-per-minute' },
        ]}
      />
      <PageHeader
        width="max-w-4xl"
        label="Movies"
        title="Comedy Movies Ranked by Jokes Per Minute"
        subtitle={`Which comedy packs the most jokes into every minute? We scored every joke in ${n} films and measured the density.`}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-6">
          <SocialShare
            title="Comedy Movies Ranked by Jokes Per Minute"
            text={`We counted every joke in ${n} comedy movies. Here's the jokes-per-minute ranking.`}
            url="/movies/jokes-per-minute"
          />
        </div>

        <p className="text-sm text-brand-text-secondary mb-8 leading-relaxed max-w-2xl">
          Jokes per minute is the simplest measure of comedy density: how many distinct jokes a film
          lands in each minute of its running time. {shortTitle(fastest.title)} is the fastest at{' '}
          <strong className="text-brand-text-primary">{fastest.avg_jpm.toFixed(2)} jokes a minute</strong>.
          Speed isn&rsquo;t the same as quality: the{' '}
          <Link href="/movies" className="text-brand-gold hover:underline">movie board</Link> also weighs
          craft and impact, and the slowest film here, {shortTitle(slowest.title)}, ranks {ordinal(slowest.rank)} of {n}.
        </p>

        <div className="space-y-2">
          {films.map((m, i) => (
            <div key={m.slug} className="flex items-center gap-4 p-4 bg-brand-card border border-brand-border rounded-xl hover:border-brand-gold/40 transition-colors">
              <span className={`font-mono text-sm w-8 text-right ${i < 3 ? 'text-brand-gold font-medium' : 'text-brand-text-muted'}`}>{i + 1}</span>
              <div className="flex-1 min-w-0">
                <Link href={`/movies/${m.slug}`} className="text-brand-text-primary font-medium hover:text-brand-gold transition-colors">
                  {shortTitle(m.title)}
                </Link>{' '}
                <span className="text-brand-text-muted text-sm">({m.year})</span>
                <div className="text-xs text-brand-text-muted mt-0.5">
                  {m.total_jokes} jokes in {Math.round(m.runtime_minutes)} min
                  {' · '}
                  {ordinal(m.rank)} of {n} on the Humor Index
                  {' · '}
                  <Link href={`/movies/${m.slug}/quotes`} className="text-brand-text-secondary hover:text-brand-gold transition-colors">funniest quotes</Link>
                </div>
                <div className="relative h-1.5 mt-2 bg-brand-surface rounded-full overflow-hidden max-w-md">
                  <div className="absolute h-full rounded-full bg-brand-gold/70" style={{ width: `${(m.avg_jpm / maxJpm) * 100}%` }} />
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="font-mono text-lg text-brand-gold font-medium">{m.avg_jpm.toFixed(2)}</span>
                <div className="text-[11px] text-brand-text-muted uppercase tracking-widest">jokes / min</div>
              </div>
            </div>
          ))}
        </div>

        <section className="mt-12 border-t border-brand-border pt-8 space-y-4 max-w-2xl">
          <div>
            <h2 className="text-lg font-medium text-brand-text-primary mb-2">Fast isn&rsquo;t funny</h2>
            <p className="text-sm text-brand-text-secondary leading-relaxed">
              {shortTitle(fastest.title)} tells the most jokes a minute and ranks {ordinal(fastest.rank)} of {n} overall.{' '}
              {shortTitle(slowest.title)} tells the fewest, {slowest.avg_jpm.toFixed(2)} a minute, and ranks{' '}
              {ordinal(slowest.rank)}. A sight gag or a long setup can land harder than three quick lines, and the{' '}
              <Link href="/methodology" className="text-brand-gold hover:underline">Humor Index</Link> scores each joke for
              craft and impact as well as counting it.
            </p>
          </div>
          <div>
            <h2 className="text-lg font-medium text-brand-text-primary mb-2">Movies vs. sitcoms</h2>
            <p className="text-sm text-brand-text-secondary leading-relaxed">
              Films run sparser than TV comedies because they spend whole scenes on plot. That&rsquo;s why movies
              are ranked separately. For the sitcom version, see{' '}
              <Link href="/rankings/jokes-per-minute" className="text-brand-gold hover:underline">sitcoms ranked by jokes per minute</Link>.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
