import PageHeader from '@/components/layout/PageHeader';
import BreadcrumbJsonLd from '@/components/seo/BreadcrumbJsonLd';
import { SITE_URL } from '@/lib/site';
import { getAllShows } from '@/lib/data';
import { rankable } from '@/lib/scale';
import fs from 'fs';
import path from 'path';
import GagBracket, { type BracketGag } from '@/components/rankings/GagBracket';
import InlineNewsletterCTA from '@/components/ui/InlineNewsletterCTA';
import Link from 'next/link';

export const dynamic = 'force-static';

export const metadata = {
  title: 'The Running Gag Bracket: The Best Running Gag in TV Comedy',
  description: 'Sixteen running gags seeded by Laughs Above Replacement, four rounds of reader votes, one champion. See how the 2026 bracket played out.',
  alternates: { canonical: `${SITE_URL}/rankings/running-gags/bracket/` },
};

export default async function BracketPage() {
  const ranked = new Set(rankable(await getAllShows()).map((s) => s.slug));
  // The tournament ran November 21 to December 20, 2026. Its field and seeds are
  // frozen in this file, so later changes to the running-gag data can't reseed a
  // bracket people have already voted in.
  const file = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public', 'data', 'gag-bracket-2026.json'), 'utf-8')) as {
    field: Omit<BracketGag, 'legacy' | 'seed'>[];
  };
  const best: BracketGag[] = file.field.map((g, i) => ({ ...g, legacy: !ranked.has(g.slug), seed: i + 1 }));

  return (
    <div>
      <BreadcrumbJsonLd crumbs={[{ name: 'Rankings', path: '/rankings' }, { name: 'Running gags', path: '/rankings/running-gags' }, { name: 'Bracket', path: '/rankings/running-gags/bracket' }]} />
      <PageHeader width="max-w-5xl"
        label="Running gags"
        title="The running gag bracket"
        subtitle={`Sixteen shows, one gag each: the one fans would name. Seeded by Laughs Above Replacement, played one round a week from November 21 to December 20, 2026. Readers’ votes decided who advanced.`}
      />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <GagBracket gags={best} />
        <InlineNewsletterCTA source="bracket" heading="Get the next bracket by email" sub="New rankings, new shows and the next vote, every Monday. Free, no spam." />
        <p className="text-sm text-brand-text-muted">
          More: <Link href="/rankings/best-jokes/" className="text-brand-gold hover:underline">the 100 funniest lines on the Index</Link> ·{' '}
          <Link href="/rankings/most-rewatchable/" className="text-brand-gold hover:underline">the most rewatchable episodes</Link> ·{' '}
          <Link href="/draft/" className="text-brand-gold hover:underline">draft a sitcom ensemble</Link>
        </p>
        <p className="mt-10 text-xs text-brand-text-muted">Seeds from the running-gag data of November 2026. The field is an editor’s pick, one gag per show; the seeds are the stat’s. Voting closed December 20. A tied matchup goes to the higher seed.</p>
      </div>
    </div>
  );
}
