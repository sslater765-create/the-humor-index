import Link from 'next/link';
import { VALENTINES, getHolidayEpisodes } from '@/lib/holidays';
import HolidayRanking from '@/components/rankings/HolidayRanking';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';

const title = 'The Best Valentine\u2019s Day Sitcom Episodes, Ranked by Every Joke';
const description =
  'The funniest Valentine\u2019s Day episodes from The Office, 30 Rock, Parks and Recreation, Friends, Community, Always Sunny and more, ranked by the Humor Index.';

export const metadata = {
  title,
  description,
  alternates: { canonical: `${SITE_URL}/rankings/best-valentines-episodes/` },
  openGraph: {
    title,
    description,
    images: [`/api/og?title=${encodeURIComponent('Best Valentine\u2019s Day Sitcom Episodes')}&score=${encodeURIComponent('Ranked')}&subtitle=${encodeURIComponent('Every joke scored')}`],
  },
};

export default async function BestValentinesEpisodesPage() {
  const episodes = await getHolidayEpisodes(VALENTINES);
  const counts = new Map<string, { name: string; slug: string; n: number }>();
  for (const e of episodes.filter(x => !x.awaitingRescore)) {
    const c = counts.get(e.showSlug) ?? { name: e.showName, slug: e.showSlug, n: 0 };
    c.n += 1;
    counts.set(e.showSlug, c);
  }
  const most = Array.from(counts.values()).sort((a, b) => b.n - a.n);
  const leaders = most.filter(c => c.n === most[0]?.n);

  return (
    <HolidayRanking
      holiday="Valentine&rsquo;s Day"
      path="/rankings/best-valentines-episodes"
      episodes={episodes}
      sibling={{ label: 'best Christmas episodes', href: '/rankings/best-christmas-episodes' }}
      intro={
        <p>
          We scored every joke in {episodes.length} episodes set on or built around Valentine&rsquo;s Day, Galentine&rsquo;s Day included.{' '}
          {leaders.map((c, i) => (
            <span key={c.slug}>
              {i > 0 && (i === leaders.length - 1 ? ' and ' : ', ')}
              <Link href={`/shows/${c.slug}`} className="text-brand-gold hover:underline">{c.name}</Link>
            </span>
          ))}{' '}
          {leaders.length > 1 ? 'have the most' : 'has the most'} on the ranked list, {leaders[0]?.n}{leaders.length > 1 ? ' each' : ''}. Under each
          episode is its funniest joke and where it stands against the rest of its own series.
        </p>
      }
    />
  );
}
