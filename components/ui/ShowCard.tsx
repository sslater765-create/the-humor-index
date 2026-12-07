import Link from 'next/link';
import { estimateText } from '@/lib/scale';
import Image from 'next/image';
import { ShowScore } from '@/lib/types';
import { formatIndex } from '@/lib/scoring';
import { getTier } from '@/lib/tiers';
import FormatBadge from './FormatBadge';
import RankBadge from './RankBadge';
import MatchPill from '@/components/comedy-dna/MatchPill';

interface Props {
  show: ShowScore;
  /** Scored on the earlier model: no rank, no headline number, no tier. */
  pending?: boolean;
  /** Board tier ("Pantheon"), so cards use the same words as the leaderboard. */
  tierLabel?: string;
}

function ScoreBlock({ show, pending, shadow, tierLabel }: { show: ShowScore; pending: boolean; shadow: boolean; tierLabel?: string }) {
  if (pending) {
    return (
      <>
        <p className="font-mono text-lg text-brand-text-secondary leading-none">~{estimateText(show.humor_index)}</p>
        <p className="text-[11px] uppercase tracking-widest text-brand-text-muted mt-1">Estimated · unranked</p>
      </>
    );
  }
  return (
    <>
      <p className={`font-serif italic text-4xl text-brand-gold leading-none ${shadow ? 'drop-shadow-md' : ''}`}>
        {formatIndex(show.humor_index)}
      </p>
      <p className="text-[11px] uppercase tracking-widest text-brand-text-muted mt-1">
        Humor Index · {tierLabel ?? getTier(show.humor_index).label}
      </p>
      <MatchPill slug={show.slug} variant={shadow ? 'overlay' : 'pill'} className="mt-1.5" />
    </>
  );
}

export default function ShowCard({ show, pending = false, tierLabel }: Props) {
  const onAir = !!show.aired && parseInt(show.aired.split('\u2013')[1] || '9999') >= 2025;
  return (
    <div className="relative bg-brand-card border border-brand-border rounded-2xl overflow-hidden hover:border-brand-gold/40 transition-colors group">
      <Link href={`/shows/${show.slug}`} className="block">
        {show.backdrop_path && (
          <div className="relative h-40 w-full">
            <Image
              src={`https://image.tmdb.org/t/p/w780${show.backdrop_path}`}
              alt={show.name}
              fill
              className={`object-cover transition-opacity ${pending ? 'opacity-30 grayscale group-hover:opacity-45' : 'opacity-55 group-hover:opacity-70'}`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-card via-brand-card/40 to-transparent" />
            <div className="absolute top-3 left-3">
              {!pending && show.rank && <RankBadge rank={show.rank} />}
            </div>
            <div className="absolute bottom-3 right-4 text-right">
              <ScoreBlock show={show} pending={pending} shadow tierLabel={tierLabel} />
            </div>
          </div>
        )}
        <div className="p-5 pb-3">
          {!show.backdrop_path && (
            <div className="flex items-start justify-between mb-4">
              {!pending && show.rank && <RankBadge rank={show.rank} />}
              <div className="text-right">
                <ScoreBlock show={show} pending={pending} shadow={false} tierLabel={tierLabel} />
              </div>
            </div>
          )}
          <h2 className="font-serif text-2xl text-brand-text-primary group-hover:text-brand-gold transition-colors leading-tight mb-2 line-clamp-2 min-h-[3.75rem]">
            {show.name}
          </h2>
          <p className="text-xs text-brand-text-muted mb-4 line-clamp-2 leading-relaxed">{show.description}</p>
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <FormatBadge format={show.format} />
            {show.network && (
              <span className="text-[11px] uppercase tracking-widest text-brand-text-muted">{show.network}</span>
            )}
            {show.aired && (
              <span className="text-[11px] uppercase tracking-widest text-brand-text-muted">{show.aired}</span>
            )}
            {show.aired && (
              onAir
                ? <span className="text-[11px] uppercase tracking-widest bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-full px-2 py-0.5">On Air</span>
                : <span className="text-[11px] uppercase tracking-widest bg-brand-surface text-brand-text-muted border border-brand-border rounded-full px-2 py-0.5">Ended</span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2 pt-4 border-t border-brand-border">
            <div>
              <p className="text-[11px] uppercase tracking-widest text-brand-text-muted mb-1">JPM</p>
              <p className="font-serif italic text-xl text-brand-text-primary leading-none">{show.avg_jpm.toFixed(1)}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-widest text-brand-text-muted mb-1">Craft</p>
              <p className="font-serif italic text-xl text-brand-text-primary leading-none">{show.avg_craft.toFixed(1)}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-widest text-brand-text-muted mb-1">Impact</p>
              <p className="font-serif italic text-xl text-brand-text-primary leading-none">{show.avg_impact.toFixed(1)}</p>
            </div>
          </div>
        </div>
      </Link>
      <div className="px-5 pb-4">
        <Link
          href={`/compare?show=${show.slug}`}
          className="flex items-center justify-center gap-1.5 w-full text-[11px] uppercase tracking-widest text-brand-text-muted hover:text-brand-gold border border-brand-border hover:border-brand-gold/40 rounded-full py-2 transition-colors"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="20" x2="18" y2="10" />
            <line x1="12" y1="20" x2="12" y2="4" />
            <line x1="6" y1="20" x2="6" y2="14" />
          </svg>
          Compare
        </Link>
      </div>
    </div>
  );
}
