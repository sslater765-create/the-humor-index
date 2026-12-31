import type { ShowScore } from '@/lib/types';
import { shortTitle, type MovieSummary } from '@/lib/movies';
import { rankable } from '@/lib/scale';
import { formatIndex } from '@/lib/scoring';
import { boardRank, ordinal } from '@/lib/claims';
import { MOVIE_CLIPS, SHOW_CLIPS, type Clip } from '@/lib/clips';
import WatchClip from '@/components/ui/WatchClip';
import ClaimLink from './ClaimLink';

/**
 * The claims TikTok viewers saw, next to the data behind them. TikTok sends no
 * link and no referrer (people search the site's name), so the homepage is
 * where they land. The claims are the best-performing videos, picked by hand;
 * every number is computed from the live boards, and a claim that stops being
 * true drops off instead of going stale.
 */
interface Claim { id: string; tag: string; text: string; proof: string; href: string; cta: string; name: string; clip?: Clip; image?: string | null }

/** Best-known shows first: the claim names the most famous one it now beats. */
const FAMOUS = ['seinfeld', 'the-office', 'friends'];

function rescored(shows: ShowScore[], slug: string, was: number): Claim | null {
  const me = shows.find(s => s.slug === slug);
  if (!me) return null;
  const now = boardRank(shows, me);
  const beats = FAMOUS.map(f => shows.find(s => s.slug === f)).find(f => f && f.slug !== slug && f.humor_index < me.humor_index);
  if (now >= was || !beats) return null;
  return {
    id: `rescore-${slug}`,
    tag: 'Rescored',
    text: `${me.name} was ${ordinal(was)}. Now it\u2019s ${ordinal(now)}, ahead of ${beats.name}.`,
    proof: `${formatIndex(me.humor_index)} to ${formatIndex(beats.humor_index)}, after rescoring all ${me.total_jokes_analyzed.toLocaleString()} jokes.`,
    href: `/shows/${slug}/best-jokes/`,
    cta: 'See its best jokes',
    name: me.name, clip: SHOW_CLIPS[slug], image: me.backdrop_path,
  };
}

function underdog(shows: ShowScore[], slug: string, famous: string): Claim | null {
  const a = shows.find(s => s.slug === slug), b = shows.find(s => s.slug === famous);
  if (!a || !b || a.humor_index <= b.humor_index) return null;
  return {
    id: `versus-${slug}`,
    tag: 'Head to head',
    text: `${a.name} made ${a.total_episodes} episodes. It outscores ${b.name}.`,
    proof: `${formatIndex(a.humor_index)} to ${formatIndex(b.humor_index)}. ${b.name} made ${b.total_episodes}.`,
    href: `/shows/${slug}/episodes-ranked/`,
    cta: 'See its episodes ranked',
    name: a.name, clip: SHOW_CLIPS[slug], image: a.backdrop_path,
  };
}

function slowButFunny(movies: MovieSummary[], slug: string): Claim | null {
  const m = movies.find(x => x.slug === slug);
  if (!m) return null;
  const slower = movies.filter(x => x.avg_jpm < m.avg_jpm).length;
  if (slower > movies.length / 4 || m.rank > movies.length / 4) return null;
  return {
    id: `slow-${slug}`,
    tag: 'Movies',
    text: `${shortTitle(m.title)} has one of the slowest joke paces of ${movies.length} comedies. It still ranks ${ordinal(m.rank)}.`,
    proof: `${m.avg_jpm.toFixed(2)} jokes a minute, ${formatIndex(m.humor_index)} on the Index.`,
    href: `/movies/${slug}/quotes/`,
    cta: 'See its best lines',
    name: shortTitle(m.title), clip: MOVIE_CLIPS[slug], image: m.backdrop_path,
  };
}

export default function TikTokClaims({ shows, movies }: { shows: ShowScore[]; movies: MovieSummary[] }) {
  const board = rankable(shows);
  const claims = [
    slowButFunny(movies, 'young-frankenstein'),
    rescored(board, 'arrested-development', 8),
    rescored(board, 'community', 18),
    underdog(board, 'flight-of-the-conchords', 'the-office'),
  ].filter((c): c is Claim => c !== null);
  if (claims.length < 2) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12">
      <h2 className="font-serif text-2xl sm:text-3xl text-brand-text-primary leading-tight">Came from TikTok? Here&rsquo;s the data.</h2>
      <p className="mt-2 mb-5 text-sm text-brand-text-secondary max-w-2xl">
        The score isn&rsquo;t a joke count. How many jokes is 25% of it, how well they&rsquo;re built is 40%, and how hard they land is 35%.
      </p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {claims.map(c => (
          <div key={c.id} className="flex flex-col overflow-hidden rounded-xl border border-brand-border bg-brand-card hover:border-brand-gold/40 transition-colors">
            {c.clip && <WatchClip clip={c.clip} name={c.name} image={c.image} spot="home-claims" variant="tile" />}
            <ClaimLink id={c.id} href={c.href} className="group flex flex-1 flex-col p-5">
              <span className="text-[11px] uppercase tracking-[0.2em] text-brand-gold">{c.tag}</span>
              <span className="mt-2 text-base text-brand-text-primary leading-snug">{c.text}</span>
              <span className="mt-2 text-sm text-brand-text-secondary">{c.proof}</span>
              <span className="mt-auto pt-4 text-sm text-brand-gold group-hover:underline">{c.cta} →</span>
            </ClaimLink>
          </div>
        ))}
      </div>
    </section>
  );
}
