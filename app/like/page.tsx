import Link from 'next/link';
import PageHeader from '@/components/layout/PageHeader';
import BreadcrumbJsonLd from '@/components/seo/BreadcrumbJsonLd';
import { getLikeCatalog, getLikePage, type LikeItem } from '@/lib/likeThis';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';

const title = 'What to Watch Next: Shows and Movies Like Your Favorites';
const description = 'Pick a comedy you love and get the shows and movies whose jokes work the same way, matched on every scored joke and ranked with the Humor Index.';

export const metadata = {
  title,
  description,
  alternates: { canonical: `${SITE_URL}/like/` },
  openGraph: { title, description, url: `${SITE_URL}/like/`, images: [`/api/og?title=${encodeURIComponent(title)}&subtitle=${encodeURIComponent('The Humor Index')}`] },
  twitter: { card: 'summary_large_image', title, description },
};

async function Group({ heading, items }: { heading: string; items: LikeItem[] }) {
  const rows = await Promise.all(items.map(async i => ({ i, page: await getLikePage(i.slug) })));
  return (
    <section className="mb-12">
      <h2 className="text-lg font-medium text-brand-text-primary mb-4">{heading}</h2>
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {rows.map(({ i, page }) => (
          <li key={i.slug}>
            <Link
              href={`/like/${i.slug}/`}
              className="block h-full p-4 bg-brand-card border border-brand-border rounded-xl hover:border-brand-gold/40 transition-colors"
            >
              <p className="text-sm text-brand-text-primary font-medium">
                {i.kind === 'tv' ? 'Shows' : 'Movies'} like {i.name}
              </p>
              {page && page.same.length > 0 && (
                <p className="mt-1 text-xs text-brand-text-muted leading-relaxed">
                  {page.same.slice(0, 3).map(p => p.item.name).join(', ')}
                </p>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function LikeIndexPage() {
  const all = await getLikeCatalog();
  const byName = (a: LikeItem, b: LikeItem) => a.name.localeCompare(b.name);
  const tv = all.filter(i => i.kind === 'tv').sort(byName);
  const movies = all.filter(i => i.kind === 'movie').sort(byName);
  return (
    <div>
      <BreadcrumbJsonLd crumbs={[{ name: 'Home', path: '/' }, { name: 'Watch Next', path: '/like' }]} />
      <PageHeader width="max-w-6xl"
        label="Watch next"
        title="Shows and Movies Like the Ones You Love"
        subtitle={`Pick a favorite. We match it to the ${all.length - 1} other comedies we've scored by how their jokes work, then show which match is funniest.`}
      />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <p className="text-sm text-brand-text-secondary leading-relaxed mb-10 max-w-2xl">
          Every joke on the site is tagged by type: character comedy, cringe, wordplay, slapstick, deadpan and more.
          Two comedies match when they lean on the same kinds of jokes. For a match built on your own taste instead of one title, try{' '}
          <Link href="/comedy-dna" className="text-brand-gold hover:underline">Comedy DNA</Link>.
        </p>
        <Group heading="TV shows" items={tv} />
        <Group heading="Movies" items={movies} />
      </div>
    </div>
  );
}
