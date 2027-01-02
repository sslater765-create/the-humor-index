import Link from 'next/link';
import { getAllShows, getEpisodes } from '@/lib/data';
import { rankable } from '@/lib/scale';
import { withoutClips } from '@/lib/clipShows';
import { formatIndex } from '@/lib/scoring';
import { GOLD_RAMP, INDEX_CUTS, WEAK_EPISODE, bandIndex } from '@/lib/episodeBands';
import PageHeader from '@/components/layout/PageHeader';
import BreadcrumbJsonLd from '@/components/seo/BreadcrumbJsonLd';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';

async function load() {
  const rows = [];
  for (const s of rankable(await getAllShows())) {
    const eps = withoutClips(s.slug, await getEpisodes(s.slug)).filter(e => e.humor_index > 0)
      .sort((a, b) => a.season - b.season || a.episode_number - b.episode_number);
    if (!eps.length) continue;
    const worst = eps.reduce((a, b) => (b.humor_index < a.humor_index ? b : a));
    rows.push({ show: s, eps, worst, weak: eps.filter(e => e.humor_index < WEAK_EPISODE).length });
  }
  // Fewest weak episodes first, as a share of the run; ties go to the higher floor.
  rows.sort((a, b) => a.weak / a.eps.length - b.weak / b.eps.length || b.worst.humor_index - a.worst.humor_index);
  return rows;
}

/**
 * One square per episode, 26 to a row. Drawn as five paths (one per band)
 * instead of a span per episode: 1,800 spans made this page 470 KB.
 */
function Squares({ scores }: { scores: number[] }) {
  const COLS = 26, paths = GOLD_RAMP.map(() => '');
  scores.forEach((v, i) => { paths[bandIndex(v, INDEX_CUTS)] += `M${(i % COLS) * 10} ${Math.floor(i / COLS) * 10}h8v8h-8z`; });
  const rows = Math.ceil(scores.length / COLS);
  return (
    <svg viewBox={`0 0 ${COLS * 10 - 2} ${rows * 10 - 2}`} className="mt-3 ml-9 block w-[calc(100%-2.25rem)] max-w-[420px]" aria-hidden="true">
      {paths.map((d, i) => d && <path key={i} d={d} fill={GOLD_RAMP[i][0]} />)}
    </svg>
  );
}

const count = (n: number) => ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][n] ?? String(n);

export async function generateMetadata() {
  const rows = await load();
  const clean = rows.filter(r => r.weak === 0);
  return {
    title: 'Sitcoms With No Bad Episodes: Every Show Ranked by Its Weakest',
    description: `${count(clean.length)} of ${rows.length} sitcoms never drop below ${WEAK_EPISODE} on the Humor Index: ${clean.map(r => r.show.name).join(', ')}. Every episode of every show, scored joke by joke.`,
    alternates: { canonical: `${SITE_URL}/rankings/no-bad-episodes/` },
  };
}

export default async function NoBadEpisodesPage() {
  const rows = await load();
  const clean = rows.filter(r => r.weak === 0);
  const most = [...rows].sort((a, b) => b.weak - a.weak)[0];
  const itemList = {
    '@context': 'https://schema.org', '@type': 'ItemList', name: 'Sitcoms ranked by how few weak episodes they have',
    itemListElement: rows.map((r, i) => ({ '@type': 'ListItem', position: i + 1, name: r.show.name, url: `${SITE_URL}/shows/${r.show.slug}/` })),
  };
  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList) }} />
      <BreadcrumbJsonLd crumbs={[{ name: 'Rankings', path: '/rankings' }, { name: 'No bad episodes', path: '/rankings/no-bad-episodes' }]} />
      <PageHeader width="max-w-4xl" label="Rankings" title="Sitcoms with no bad episodes"
        subtitle={`${count(clean.length)} of the ${rows.length} shows we rank never drop below ${WEAK_EPISODE}: ${clean.map(r => r.show.name).join(', ')}. ${most.show.name} has the most weak episodes, ${most.weak} of ${most.eps.length}.`} />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-brand-text-secondary mb-6">
          {GOLD_RAMP.map(([bg], i) => (
            <li key={bg} className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-[3px]" style={{ backgroundColor: bg }} />{i === 0 ? `under ${WEAK_EPISODE}` : `${INDEX_CUTS[i - 1]}+`}</li>
          ))}
          <li className="text-brand-text-muted">One square per episode, in the order they aired.</li>
        </ul>
        <ol className="divide-y divide-brand-border border-y border-brand-border">
          {rows.map((r, i) => (
            <li key={r.show.slug} className="py-5">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-sm text-brand-text-muted w-6 shrink-0">{i + 1}</span>
                <h2 className="flex-1 min-w-0 text-lg text-brand-text-primary">
                  <Link href={`/shows/${r.show.slug}`} className="hover:text-brand-gold">{r.show.name}</Link>
                </h2>
                <p className="text-right shrink-0">
                  <span className={`block font-mono text-xl leading-none ${r.weak ? 'text-brand-text-primary' : 'text-brand-gold'}`}>{Math.round((100 * r.weak) / r.eps.length)}%</span>
                  <span className="block mt-1 text-xs text-brand-text-muted">{r.weak} of {r.eps.length} under {WEAK_EPISODE}</span>
                </p>
              </div>
              <Squares scores={r.eps.map(e => e.humor_index)} />
              <p className="mt-3 ml-9 text-sm text-brand-text-secondary">
                Weakest:{' '}
                <Link href={`/shows/${r.show.slug}/${r.worst.season}/${r.worst.episode_number}`} className="text-brand-text-primary hover:text-brand-gold">&ldquo;{r.worst.title}&rdquo;</Link>{' '}
                <span className="font-mono text-brand-gold">{formatIndex(r.worst.humor_index)}</span>
                <span className="text-brand-text-muted"> · </span>
                <Link href={`/shows/${r.show.slug}/episodes-ranked`} className="hover:text-brand-gold">all episodes ranked →</Link>
              </p>
            </li>
          ))}
        </ol>
        <p className="mt-8 text-xs text-brand-text-muted leading-relaxed max-w-3xl">
          Every joke in every episode is scored for craft and impact, and the episode&rsquo;s Humor Index also counts how many jokes it fits in.
          {' '}{WEAK_EPISODE} is the bottom band on every show page. Clip shows are left out, and so are the three shows still waiting for a rescore.
          {' '}See the <Link href="/rankings/funniest-episodes" className="text-brand-gold hover:underline">funniest episodes</Link>, the{' '}
          <Link href="/rankings/worst-episodes" className="text-brand-gold hover:underline">lowest scoring</Link>, or{' '}
          <Link href="/methodology" className="text-brand-gold hover:underline">how we score</Link>.
        </p>
      </div>
    </div>
  );
}
