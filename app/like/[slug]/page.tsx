import { possessive } from '@/lib/text';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import PageHeader from '@/components/layout/PageHeader';
import BreadcrumbJsonLd from '@/components/seo/BreadcrumbJsonLd';
import RankedRail from '@/components/ads/RankedRail';
import { getLikeCatalog, getLikePage, pickReason, kindNoun, type LikePick, type LikeItem } from '@/lib/likeThis';
import { formatIndex } from '@/lib/scoring';
import { estimateText } from '@/lib/scale';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';

export async function generateStaticParams() {
  return (await getLikeCatalog()).map(i => ({ slug: i.slug }));
}

function scoreText(i: LikeItem): string {
  return i.legacy ? estimateText(i.humor_index) : formatIndex(i.humor_index);
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const page = await getLikePage(params.slug);
  if (!page) return {};
  const { me, same } = page;
  const noun = kindNoun(me.kind);
  const names = same.slice(0, 3).map(p => p.item.name).join(', ');
  const title = `${noun} Like ${me.name}: ${same.length} Picks Matched by Joke Data`;
  const description = `If you like ${me.name}, watch ${names}. Matched on the mix of jokes in every scored ${me.kind === 'tv' ? 'episode' : 'scene'}, with each pick's Humor Index so you know which is funniest.`;
  const ogImg = `/api/og?title=${encodeURIComponent(`${noun} like ${me.name}`)}&subtitle=${encodeURIComponent(`Matched by joke data: ${names}`)}`;
  const url = `${SITE_URL}/like/${me.slug}/`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, images: [ogImg] },
    twitter: { card: 'summary_large_image', title, description, images: [ogImg] },
  };
}

function PickCard({ me, p, n }: { me: LikeItem; p: LikePick; n: number }) {
  const i = p.item;
  const sameBoard = i.kind === me.kind && !i.legacy && !me.legacy;
  const delta = sameBoard ? i.humor_index - me.humor_index : null;
  return (
    <li className="bg-brand-card border border-brand-border rounded-xl overflow-hidden hover:border-brand-gold/40 transition-colors">
      <div className="sm:flex">
        {i.image && (
          <Link href={i.href} className="relative block h-36 sm:h-auto sm:w-56 shrink-0">
            <Image src={i.image} alt={i.name} fill sizes="(min-width: 640px) 224px, 100vw" className="object-cover opacity-85" />
          </Link>
        )}
        <div className="p-4 sm:p-5 flex-1 min-w-0">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-widest text-brand-text-muted mb-1">
                <span className="font-mono text-brand-gold">{n}</span> · {p.match}% match
              </p>
              <h3 className="text-lg font-medium text-brand-text-primary">
                <Link href={i.href} className="hover:text-brand-gold transition-colors">{i.name}</Link>
              </h3>
              {i.meta && <p className="text-xs text-brand-text-muted mt-0.5">{i.meta}</p>}
            </div>
            <div className="text-right shrink-0">
              <span className="font-mono text-xl text-brand-gold font-medium">{scoreText(i)}</span>
              <div className="text-[11px] text-brand-text-muted uppercase tracking-widest">Humor Index</div>
            </div>
          </div>
          <p className="mt-3 text-sm text-brand-text-secondary leading-relaxed">{pickReason(me, p)}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-brand-text-muted">
            {i.tier && <span className="text-brand-text-secondary">{i.tier}</span>}
            {delta !== null && Math.abs(delta) >= 0.1 && (
              <span>{delta > 0 ? '+' : ''}{delta.toFixed(1)} vs {me.name}</span>
            )}
            {i.legacy && <span>earlier scoring model, unranked</span>}
            <Link href={i.quotesHref} className="text-brand-gold hover:underline">Funniest quotes</Link>
            {i.kind === 'tv' && me.kind === 'tv' && (
              <Link href={`/compare/${[me.slug, i.slug].sort().join('-vs-')}/`} className="hover:text-brand-gold transition-colors">Is it funnier?</Link>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}

export default async function LikePage({ params }: { params: { slug: string } }) {
  const page = await getLikePage(params.slug);
  if (!page) notFound();
  const { me, signature, same, cross } = page;
  const noun = kindNoun(me.kind);
  const otherNoun = kindNoun(me.kind === 'tv' ? 'movie' : 'tv');
  const top = same[0];
  const funniest = [...same].filter(p => !p.item.legacy).sort((a, b) => b.item.humor_index - a.item.humor_index)[0];
  const sigText = signature.length
    ? signature.length === 1 ? signature[0] : `${signature.slice(0, -1).join(', ')} and ${signature[signature.length - 1]}`
    : '';

  const itemListLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${noun} like ${me.name}`,
    numberOfItems: same.length,
    itemListElement: same.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: p.item.name,
      url: `${SITE_URL}${p.item.href}`,
    })),
  };

  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `What ${noun.toLowerCase()} are like ${me.name}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `By joke mix, the ${noun.toLowerCase()} most like ${me.name} are ${same.map(p => p.item.name).join(', ')}. ${top ? `${top.item.name} is the closest match: ${pickReason(me, top)}` : ''}`,
        },
      },
      ...(funniest ? [{
        '@type': 'Question',
        name: `What is the funniest ${noun.toLowerCase().slice(0, -1)} like ${me.name}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `${funniest.item.name}, with a Humor Index of ${formatIndex(funniest.item.humor_index)} out of 100, the highest of the ${noun.toLowerCase()} that match ${me.name}'s joke mix.`,
        },
      }] : []),
      ...(cross.length ? [{
        '@type': 'Question',
        name: `What ${otherNoun.toLowerCase()} should ${me.name} fans watch?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `${cross.map(p => p.item.name).join(', ')}: the ${otherNoun.toLowerCase()} whose jokes are built most like ${possessive(me.name)}.`,
        },
      }] : []),
    ],
  };

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <BreadcrumbJsonLd
        crumbs={[
          { name: 'Home', path: '/' },
          { name: 'Watch Next', path: '/like' },
          { name: `${noun} Like ${me.name}`, path: `/like/${me.slug}` },
        ]}
      />
      <PageHeader width="max-w-6xl"
        label="Watch next"
        title={`${noun} Like ${me.name}`}
        subtitle={`The ${same.length} ${noun.toLowerCase()} whose jokes work most like ${possessive(me.name)}, matched on ${me.jokes.toLocaleString()} scored jokes and ranked by fit.`}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-14">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-brand-text-muted mb-6">
            <Link href="/like" className="hover:text-brand-text-secondary transition-colors">Watch next</Link>
            <span>/</span>
            <Link href={me.href} className="hover:text-brand-text-secondary transition-colors">{me.name}</Link>
          </div>

          {top && (
            <section className="mb-8 p-5 sm:p-6 bg-brand-card border border-brand-gold/30 rounded-xl">
              <p className="text-[11px] uppercase tracking-widest text-brand-gold mb-3">If you like {me.name}, start here</p>
              <p className="text-xl text-brand-text-primary leading-snug">
                <Link href={top.item.href} className="hover:text-brand-gold transition-colors">{top.item.name}</Link>
                <span className="text-brand-text-muted"> · {top.match}% match · Humor Index {scoreText(top.item)}</span>
              </p>
              <p className="mt-2 text-sm text-brand-text-secondary">{pickReason(me, top)}</p>
              {funniest && funniest.item.slug !== top.item.slug && (
                <p className="mt-3 text-sm text-brand-text-secondary">
                  Want the funniest of the bunch? That&rsquo;s{' '}
                  <Link href={funniest.item.href} className="text-brand-gold hover:underline">{funniest.item.name}</Link>{' '}
                  at {formatIndex(funniest.item.humor_index)}.
                </p>
              )}
            </section>
          )}

          <p className="text-sm text-brand-text-secondary leading-relaxed mb-8 max-w-2xl">
            Most &ldquo;{noun.toLowerCase()} like&rdquo; lists go by genre, network or who&rsquo;s in it. These go by the jokes.
            We tagged every joke in{' '}
            <Link href={me.href} className="text-brand-gold hover:underline">{me.name}</Link>{' '}
            by type{sigText && <>, and it leans harder than most on <span className="text-brand-text-primary">{sigText}</span></>}.
            The {noun.toLowerCase()} below have the closest mix{me.kind === 'tv' ? ', with a nudge for sharing its format' : ''}.
            Each one&rsquo;s Humor Index tells you how well those jokes land.
          </p>

          <ol className="space-y-4">
            {same.map((p, i) => <PickCard key={p.item.slug} me={me} p={p} n={i + 1} />)}
          </ol>

          {cross.length > 0 && (
            <section className="mt-12">
              <h2 className="text-lg font-medium text-brand-text-primary mb-1">{otherNoun} for {me.name} fans</h2>
              <p className="text-sm text-brand-text-muted mb-4">
                {otherNoun} with jokes built the same way. {me.kind === 'tv' ? 'Movies are' : 'TV shows are'} ranked on their own board, so compare scores within each list.
              </p>
              <ol className="space-y-4">
                {cross.map((p, i) => <PickCard key={p.item.slug} me={me} p={p} n={i + 1} />)}
              </ol>
            </section>
          )}

          <section className="mt-12 p-5 bg-brand-surface border border-brand-border rounded-xl">
            <p className="text-sm text-brand-text-primary font-medium mb-1">Want matches for your own taste?</p>
            <p className="text-sm text-brand-text-secondary">
              Pick the funnier joke in a few head-to-heads and{' '}
              <Link href="/comedy-dna" className="text-brand-gold hover:underline">Comedy DNA</Link>{' '}
              maps what you laugh at to every show and movie we&rsquo;ve scored.
            </p>
          </section>

          <div className="mt-10 border-t border-brand-border pt-6 text-sm text-brand-text-muted leading-relaxed">
            More on {me.name}:{' '}
            <Link href={me.href} className="text-brand-gold hover:underline">the full breakdown</Link> and{' '}
            <Link href={me.quotesHref} className="text-brand-gold hover:underline">its funniest quotes</Link>.
            Browse <Link href="/like" className="text-brand-gold hover:underline">what to watch next</Link> for every show and movie,
            or see <Link href="/methodology" className="text-brand-gold hover:underline">how jokes are scored</Link>.
          </div>
        </div>
        <RankedRail exclude={me.kind === 'tv' ? me.slug : undefined} />
      </div>
    </div>
  );
}
