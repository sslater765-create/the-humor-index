import type { Metadata } from 'next';
import Link from 'next/link';
import { getComedyDnaQuiz, getComedyDnaFingerprints, getAllShows } from '@/lib/data';
import { getMovies } from '@/lib/movies';
import { getDnaClips } from '@/lib/dnaClips';
import { MOVIE_CLIPS, SHOW_CLIPS } from '@/lib/clips';
import WatchClip from '@/components/ui/WatchClip';
import { archetypeExemplars, emblemSVG, EMBLEMS } from '@/lib/comedyDna';
import ComedyDnaQuiz from '@/components/comedy-dna/ComedyDnaQuiz';
import { SITE_URL } from '@/lib/site';

// Manual exemplar overrides (archetype slug -> show) where the auto-pick reads off.
const EXEMPLAR_OVERRIDE: Record<string, { slug: string; name: string }> = {
  wordsmith: { slug: 'seinfeld', name: 'Seinfeld' },
};

const OG_IMAGE =
  '/api/og?title=' + encodeURIComponent("What's Your Comedy DNA?") +
  '&subtitle=' + encodeURIComponent('Pick which joke is funnier. Find your comedy type');

export const metadata: Metadata = {
  title: "What's Your Comedy DNA?",
  description:
    "Pick which joke is funnier, ten times. Get your comedy type, the shows and films that match your taste, and the jokes and episodes to start with.",
  alternates: { canonical: `${SITE_URL}/comedy-dna/` },
  openGraph: {
    title: "What's Your Comedy DNA?",
    description:
      "A 'which joke is funnier' game that names your comedy type and the shows and films built for it.",
    url: `${SITE_URL}/comedy-dna/`,
    type: 'website',
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: "What's Your Comedy DNA?" }],
  },
  twitter: {
    card: 'summary_large_image',
    title: "What's Your Comedy DNA?",
    description: 'Pick which joke is funnier. Get your comedy type and the shows and films built for your taste.',
    images: [OG_IMAGE],
  },
};

export default async function ComedyDnaPage() {
  const [quiz, fingerprints, shows, movies] = await Promise.all([
    getComedyDnaQuiz(),
    getComedyDnaFingerprints(),
    getAllShows(),
    getMovies(),
  ]);
  const backdropBySlug: Record<string, string> = Object.fromEntries(
    shows.filter(s => s.backdrop_path).map(s => [s.slug, s.backdrop_path as string])
  );
  // Poster thumbnails for the results lists (shows and films).
  const posters: Record<string, string> = {};
  for (const s of shows) if (s.poster_path) posters[s.slug] = s.poster_path;
  for (const m of movies) {
    if (m.poster_path) posters[m.slug] = m.poster_path;
    if (m.backdrop_path) backdropBySlug[m.slug] = m.backdrop_path;
  }
  // Our TikToks: the jokes that have one (and the TikTok'd jokes outside the
  // curated pool, which join the game), and one clip per title for the results.
  const { clips, extras } = await getDnaClips(fingerprints);
  const titleClips = { ...SHOW_CLIPS, ...MOVIE_CLIPS };
  // Each type's example is a sitcom, the same rule the six type pages use.
  const exemplars = archetypeExemplars(fingerprints.filter(f => !f.href)).map(e =>
    EXEMPLAR_OVERRIDE[e.arche.slug] ? { ...e, ...EXEMPLAR_OVERRIDE[e.arche.slug] } : e
  );

  return (
    <main className="mx-auto max-w-3xl px-4 pt-6 pb-10 sm:pt-10 md:pb-14">
      <ComedyDnaQuiz quiz={quiz} fingerprints={fingerprints} posters={posters} backdrops={backdropBySlug} clips={clips} extras={extras} titleClips={titleClips} />

      {/* Static, crawlable: the six types, each linking to its own page and to
          the sitcom that fits it best. */}
      <section className="mt-16 border-t border-brand-border pt-10">
        <h2 className="font-serif italic text-2xl sm:text-3xl text-brand-text-primary">The six comedy types</h2>
        <p className="text-brand-text-secondary max-w-2xl mt-2 mb-6">
          Your picks place you in one of six types, by the kinds of joke you choose most often. Each is shown with the sitcom whose own jokes fit it best.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {exemplars.map(({ arche, slug, name }) => {
            const hero = slug ? backdropBySlug[slug] : undefined;
            const c = EMBLEMS[arche.emblem].c;
            return (
              <div key={arche.name} className="rounded-xl border border-brand-border bg-brand-card overflow-hidden flex flex-col">
                {hero && slug && SHOW_CLIPS[slug] ? (
                  <WatchClip variant="tile" clip={SHOW_CLIPS[slug]} name={name ?? ''} image={hero} spot="dna-types" className="!aspect-[16/7]" />
                ) : hero ? (
                  <div className="relative aspect-[16/7] w-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`https://image.tmdb.org/t/p/w780${hero}`} alt={name ?? ''} loading="lazy" className="absolute inset-0 w-full h-full object-cover object-[center_30%] opacity-80" />
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-brand-card" />
                  </div>
                ) : null}
                <div className="p-5 flex gap-4">
                  <span
                    className="shrink-0 inline-flex items-center justify-center rounded-full border-2 bg-brand-surface"
                    style={{ borderColor: c, width: 48, height: 48 }}
                    aria-hidden
                    dangerouslySetInnerHTML={{ __html: emblemSVG(arche.emblem, 30) }}
                  />
                  <div>
                    <h3 className="text-lg font-medium text-brand-text-primary">
                      <Link href={`/comedy-dna/${arche.slug}/`} className="hover:underline underline-offset-2">{arche.name}</Link>
                    </h3>
                    <p className="text-sm text-brand-text-primary mb-1.5">{arche.tag}</p>
                    <p className="text-sm text-brand-text-secondary mb-2">{arche.blurb}</p>
                    {slug && (
                      <p className="text-sm text-brand-text-muted">
                        Best fit:{' '}
                        <Link href={`/shows/${slug}/`} className="text-brand-text-primary underline underline-offset-2 hover:text-brand-gold">{name}</Link>
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-8 text-sm text-brand-text-muted max-w-2xl">
          Every joke in the game was scored three times for craft and impact.{' '}
          <Link href="/methodology/" className="text-brand-text-secondary underline underline-offset-2 hover:text-brand-text-primary">How the scoring works</Link>
        </p>
      </section>
    </main>
  );
}
