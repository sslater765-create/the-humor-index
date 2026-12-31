import Link from 'next/link';
import { getAllShows, getEpisodes, getEpisodeDetail } from '@/lib/data';
import Header from '@/components/disagree/Header';
import FaceOff, { type FaceOffSide } from '@/components/disagree/FaceOff';
import GapList, { GapKey, type GapItem } from '@/components/disagree/GapList';
import ShowAgreement, { type AgreementShow } from '@/components/disagree/ShowAgreement';
import { headlineLine } from '@/lib/quotes';
import { isClipEpisode } from '@/lib/clipShows';
import { TMDB_IMG } from '@/lib/movies';
import BreadcrumbJsonLd from '@/components/seo/BreadcrumbJsonLd';
import { SITE_URL } from '@/lib/site';
import { rankable } from '@/lib/scale';
import { formatIndex } from '@/lib/scoring';

export const dynamic = 'force-static';

export const metadata = {
  title: 'Where the Jokes and the Fans Disagree: Humor Index vs IMDb',
  description:
    'The episodes fans rate highest that our joke-by-joke scoring ranks low, and the reverse. Each episode is compared within its own show, so a show’s overall popularity doesn’t decide it.',
  alternates: { canonical: `${SITE_URL}/rankings/index-vs-imdb/` },
};

interface Row {
  show: string; slug: string; season: number; ep: number; title: string;
  hi: number; imdb: number; hiPct: number; imdbPct: number; gap: number;
}

/** Percentile rank of v within xs (0 = lowest, 100 = highest). */
function pct(v: number, xs: number[]): number {
  const below = xs.filter(x => x < v).length;
  const equal = xs.filter(x => x === v).length;
  return Math.round(((below + equal / 2) / xs.length) * 100);
}

/** Pearson r. On percentiles this is a rank correlation, so one outlier can't carry it. */
function pearson(a: [number, number][]): number {
  const n = a.length || 1;
  const mx = a.reduce((t, p) => t + p[0], 0) / n, my = a.reduce((t, p) => t + p[1], 0) / n;
  const cov = a.reduce((t, p) => t + (p[0] - mx) * (p[1] - my), 0);
  const sx = Math.sqrt(a.reduce((t, p) => t + (p[0] - mx) ** 2, 0)), sy = Math.sqrt(a.reduce((t, p) => t + (p[1] - my) ** 2, 0));
  return sx && sy ? cov / (sx * sy) : 0;
}

const placeIn = (p: number) => (p >= 50 ? `top ${Math.max(1, 100 - p)}%` : `bottom ${Math.max(1, p)}%`);

export default async function IndexVsImdbPage() {
  const shows = rankable(await getAllShows());
  const rows: Row[] = [];
  const agreement: AgreementShow[] = [];
  for (const s of shows) {
    const eps = (await getEpisodes(s.slug)).filter(e => e.humor_index > 0 && e.imdb_rating);
    if (eps.length < 10) continue; // too few episodes for a within-show comparison
    const his = eps.map(e => e.humor_index), ims = eps.map(e => e.imdb_rating as number);
    const mine = eps.map((e): Row => {
      const hiPct = pct(e.humor_index, his), imdbPct = pct(e.imdb_rating as number, ims);
      return { show: s.name, slug: s.slug, season: e.season, ep: e.episode_number, title: e.title,
        hi: e.humor_index, imdb: e.imdb_rating as number, hiPct, imdbPct, gap: imdbPct - hiPct };
    });
    rows.push(...mine);
    agreement.push({ slug: s.slug, name: s.name, n: mine.length, r: pearson(mine.map(x => [x.hiPct, x.imdbPct])),
      dots: mine.map(x => `M${x.imdbPct} ${100 - x.hiPct}h0`).join('') });
  }
  agreement.sort((a, b) => b.r - a.r);
  const overall = pearson(rows.map(x => [x.hiPct, x.imdbPct]));
  const n = rows.length;
  const listed = rows.filter(x => !isClipEpisode(x.slug, x.season, x.ep)).sort((a, b) => b.gap - a.gap);
  const fansLove = listed.slice(0, 12), jokesWin = [...listed].reverse().slice(0, 12);

  const stills = new Map<string, string | null>();
  const id = (r: Row) => `${r.slug}/${r.season}/${r.ep}`;
  for (const r of [...fansLove, ...jokesWin]) stills.set(id(r), (await getEpisodeDetail(r.slug, r.season, r.ep))?.still_path ?? null);
  const pic = (r: Row, size: string) => { const p = stills.get(id(r)); return p ? `${TMDB_IMG}/${size}${p}` : null; };

  const item = (r: Row): GapItem => ({
    key: id(r), href: `/shows/${id(r)}/`, title: r.title, sub: `${r.show} · S${r.season}E${r.ep}`, image: pic(r, 'w300'),
    index: r.hiPct, imdb: r.imdbPct, indexText: `${formatIndex(r.hi)}, ${placeIn(r.hiPct)}`, imdbText: `${r.imdb.toFixed(1)}, ${placeIn(r.imdbPct)}`,
    gap: String(Math.abs(r.gap)),
  });
  const side = async (r: Row, heading: string): Promise<FaceOffSide> => ({
    href: `/shows/${id(r)}/`, heading, title: r.title, sub: `${r.show} · S${r.season}E${r.ep}`, image: pic(r, 'w780'),
    index: placeIn(r.hiPct), imdb: placeIn(r.imdbPct), quote: (await headlineLine(r.slug, r.season, r.ep))?.text,
  });
  // Name only shows with enough episodes for the number to mean something.
  const long = agreement.filter(a => a.n >= 50);
  const best = long[0], worst = long[long.length - 1];

  return (
    <div>
      <BreadcrumbJsonLd crumbs={[{ name: 'Rankings', path: '/rankings' }, { name: 'Index vs IMDb', path: '/rankings/index-vs-imdb' }]} />
      <Header on="tv" title="Where the jokes and the fans disagree">
        IMDb voters rate the whole episode. We only score the jokes. Here are the biggest arguments across {n.toLocaleString()} sitcom episodes, each one measured against the rest of its own show.
      </Header>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-14 sm:space-y-20">
        <FaceOff sides={[await side(jokesWin[0], 'Funniest next to its rating'), await side(fansLove[0], 'Best loved next to its jokes')]} />

        <section>
          <GapKey low="the bottom of its show" high="the top" />
          <div className="mt-6 grid gap-12 lg:grid-cols-2">
            <div>
              <h2 className="font-serif italic text-2xl sm:text-3xl text-brand-text-primary mb-1">The jokes love it, fans don&rsquo;t</h2>
              <p className="text-sm text-brand-text-secondary mb-4">The underrated ones, if you trust the jokes.</p>
              <GapList items={jokesWin.map(item)} unit="points" wide />
            </div>
            <div>
              <h2 className="font-serif italic text-2xl sm:text-3xl text-brand-text-primary mb-1">Fans love it, the jokes don&rsquo;t</h2>
              <p className="text-sm text-brand-text-secondary mb-4">Often big story episodes, where the plot matters more than the joke count.</p>
              <GapList items={fansLove.map(item)} unit="points" wide />
            </div>
          </div>
        </section>

        <section>
          <h2 className="font-serif italic text-2xl sm:text-4xl text-brand-text-primary">Which fans agree with the jokes</h2>
          <p className="mt-2 mb-8 max-w-2xl text-sm sm:text-base text-brand-text-secondary">
            Overall the link is faint (r = <span className="font-mono">{overall.toFixed(2)}</span>), and it depends on the show. Among shows with 50 or more episodes, {best.name} fans come closest to the Index and {worst.name} fans are furthest from it. Pick a show to see its episodes.
          </p>
          <ShowAgreement shows={agreement} initial={best.slug} />
        </section>

        <p className="text-xs text-brand-text-muted leading-relaxed max-w-3xl">
          Places are percentiles within each show, so a middling episode of a beloved show can still top the fans&rsquo; list, and the gap is in percentile points.
          Shows with fewer than 10 rated episodes are left out, and r is shaky for the short ones. Clip shows are left off the two lists.
          IMDb ratings are from IMDb. <Link href="/methodology" className="text-brand-gold hover:underline">How we score</Link>.
        </p>
      </div>
    </div>
  );
}
