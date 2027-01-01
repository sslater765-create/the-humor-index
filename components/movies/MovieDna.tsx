import { possessive } from '@/lib/text';
import { JOKE_TYPE_LABELS } from '@/lib/scoring';
import type { MovieStats } from '@/lib/movieStats';

export const typeLabel = (t: string) => JOKE_TYPE_LABELS[t as keyof typeof JOKE_TYPE_LABELS] ?? t.replace(/_/g, ' ');

/** A film's joke mix as bars, with a tick where the average movie sits. */
export default function MovieDna({ stats }: { stats: MovieStats }) {
  const { dna, signature: sig, name } = stats;
  // The signature type is the point of the chart, so it always gets a row.
  const rows = dna.slice(0, 8);
  if (sig && !rows.some(r => r.type === sig.type)) rows[rows.length - 1] = sig;
  const max = Math.max(...rows.flatMap(r => [r.share, r.board]), 0.01);
  return (
    <section>
      <h2 className="text-xl sm:text-2xl font-semibold text-brand-text-primary">{possessive(name)} Comedy DNA</h2>
      <p className="text-sm text-brand-text-secondary mt-1 mb-4">
        {sig
          ? <>What sets it apart is <strong className="text-brand-text-primary">{typeLabel(sig.type)}</strong>: {(sig.share * 100).toFixed(0)}% of its jokes, {sig.lift.toFixed(1)}x the average movie.</>
          : <>Its mix of joke types sits close to the average movie we&rsquo;ve scored.</>}
      </p>
      <div className="rounded-xl border border-brand-border bg-brand-card p-4 sm:p-5">
        <ul className="space-y-3">
          {rows.map(r => {
            const hot = sig?.type === r.type;
            return (
              <li key={r.type} className="grid grid-cols-[9.5rem_1fr_2.25rem] sm:grid-cols-[12rem_1fr_3rem] items-center gap-3">
                <span className={`text-xs sm:text-sm ${hot ? 'text-brand-gold font-medium' : 'text-brand-text-secondary'}`}>{typeLabel(r.type)}</span>
                <span className="relative block h-3 rounded-full bg-brand-surface">
                  <span className={`absolute inset-y-0 left-0 rounded-full ${hot ? 'bg-brand-gold' : 'bg-brand-gold/40'}`} style={{ width: `${(r.share / max) * 100}%` }} />
                  <span className="absolute -inset-y-1 w-0.5 bg-brand-text-primary" style={{ left: `calc(${(r.board / max) * 100}% - 1px)` }} title={`Average movie: ${(r.board * 100).toFixed(1)}%`} />
                </span>
                <span className="font-mono text-xs sm:text-sm text-brand-text-primary text-right">{(r.share * 100).toFixed(0)}%<span className="sr-only"> (average movie {(r.board * 100).toFixed(0)}%)</span></span>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-xs text-brand-text-muted">Share of jokes by main type. The white tick is the average across every movie joke we&rsquo;ve scored.</p>
      </div>
    </section>
  );
}
