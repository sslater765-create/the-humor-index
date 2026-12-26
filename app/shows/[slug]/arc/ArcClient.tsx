import Link from 'next/link';
import { ShowScore, SeasonScore, EpisodeScore } from '@/lib/types';
import { formatIndex, scoreToColor, byHumorIndexDesc } from '@/lib/scoring';
import { type SeasonAnswers } from '@/lib/seasonRank';

interface Props {
  show: ShowScore;
  seasons: SeasonScore[];
  episodes: EpisodeScore[];
  answers: SeasonAnswers;
  slug: string;
}

export default function ArcClient({ show, seasons, episodes, answers, slug }: Props) {
  const isBest = (n: number) => answers.best.some(s => s.season === n);
  const short = (xs: SeasonScore[]) => xs.map(s => `S${s.season}`).join(', ');
  const best = answers.best[0], worst = answers.worst[0];

  const maxIndex = Math.max(...seasons.map(s => s.humor_index));
  const minIndex = Math.min(...seasons.map(s => s.humor_index));
  const range = maxIndex - minIndex || 1;

  return (
    <div className="space-y-8">
      {/* Key stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-brand-card border border-brand-border rounded-xl p-4 text-center">
          <p className="text-xs uppercase tracking-widest text-brand-text-muted mb-1">Best</p>
          <p className="font-mono text-2xl text-brand-gold font-medium">{short(answers.best)}</p>
          <p className="font-mono text-sm text-brand-text-secondary">{formatIndex(best.humor_index)}</p>
        </div>
        <div className="bg-brand-card border border-brand-border rounded-xl p-4 text-center">
          <p className="text-xs uppercase tracking-widest text-brand-text-muted mb-1">Overall</p>
          <p className="font-mono text-2xl text-brand-text-primary font-medium">{formatIndex(show.humor_index)}</p>
          <p className="text-xs text-brand-text-muted">{seasons.length} {seasons.length === 1 ? 'season' : 'seasons'} scored</p>
        </div>
        <div className="bg-brand-card border border-brand-border rounded-xl p-4 text-center">
          <p className="text-xs uppercase tracking-widest text-brand-text-muted mb-1">Weakest</p>
          <p className="font-mono text-2xl text-brand-text-muted font-medium">{short(answers.worst)}</p>
          <p className="font-mono text-sm text-brand-text-secondary">{formatIndex(worst.humor_index)}</p>
        </div>
      </div>

      {/* Visual arc — bar chart */}
      <div className="bg-brand-card border border-brand-border rounded-xl p-6">
        <p className="text-xs uppercase tracking-widest text-brand-text-muted mb-6">Humor Index by Season <span className="normal-case tracking-normal">(bars start just below the weakest season)</span></p>
        <div className={`flex items-end h-48 ${seasons.length > 12 ? 'gap-0.5 sm:gap-1' : 'gap-2'}`}>
          {seasons.map(s => {
            const height = ((s.humor_index - minIndex + range * 0.1) / (range * 1.2)) * 100;
            const isPeak = isBest(s.season);
            return (
              <div key={s.season} className="h-full flex-1 min-w-0 flex flex-col items-center gap-1">
                <span className={`font-mono text-xs text-brand-text-muted ${seasons.length > 9 ? 'hidden lg:block' : ''}`}>
                  {seasons.length > 12 ? Math.round(s.humor_index) : formatIndex(s.humor_index)}
                </span>
                {/* The bar's percentage needs a parent with a set height, or it collapses to nothing. */}
                <div className="w-full flex-1 min-h-0 flex items-end">
                <div
                  className="w-full rounded-t-md transition-[height] duration-300 ease-out"
                  style={{
                    height: `${Math.max(height, 5)}%`,
                    backgroundColor: isPeak ? '#E8B931' : scoreToColor(s.humor_index),
                    opacity: isPeak ? 1 : 0.7,
                  }}
                />
                </div>
                <span className={`text-xs ${isPeak ? 'text-brand-gold font-medium' : 'text-brand-text-muted'} ${seasons.length > 17 && !isPeak && s.season % 5 !== 0 ? 'invisible sm:visible' : ''}`}>
                  {seasons.length > 9 ? s.season : `S${s.season}`}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Season-by-season breakdown */}
      <div>
        <p className="text-xs uppercase tracking-widest text-brand-text-muted mb-4">Best to worst</p>
        <div className="space-y-3">
          {answers.ranked.map(s => {
            const seasonEps = episodes
              .filter(e => e.season === s.season)
              .sort(byHumorIndexDesc);
            const bestEp = seasonEps[0];
            const worstEp = seasonEps[seasonEps.length - 1];

            return (
              <div key={s.season} className="bg-brand-card border border-brand-border rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm w-6 text-right text-brand-text-muted">{s.rank}</span>
                    <span className={`font-mono text-sm font-medium ${isBest(s.season) ? 'text-brand-gold' : 'text-brand-text-primary'}`}>
                      Season {s.season}
                    </span>
                    {isBest(s.season) && (
                      <span className="text-xs bg-brand-gold/10 text-brand-gold border border-brand-gold/30 rounded-full px-2 py-0.5">
                        Best
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-lg font-medium" style={{ color: scoreToColor(s.humor_index) }}>
                    {formatIndex(s.humor_index)}
                  </span>
                </div>
                <div className="flex gap-4 text-xs text-brand-text-muted mb-2">
                  <span>JPM {s.avg_jpm.toFixed(1)}</span>
                  <span>Craft {s.avg_craft.toFixed(1)}</span>
                  <span>Impact {s.avg_impact.toFixed(1)}</span>
                  <span>{s.total_jokes} jokes</span>
                </div>
                {bestEp && (
                  <div className="text-xs text-brand-text-muted">
                    Best: <Link href={`/shows/${slug}/${s.season}/${bestEp.episode_number}`} className="text-brand-text-secondary hover:text-brand-gold transition-colors">{bestEp.title}</Link>
                    <span className="font-mono text-brand-gold ml-1">({formatIndex(bestEp.humor_index)})</span>
                    {worstEp && bestEp !== worstEp && (
                      <>
                        {' · '}Worst: <Link href={`/shows/${slug}/${s.season}/${worstEp.episode_number}`} className="text-brand-text-secondary hover:text-brand-gold transition-colors">{worstEp.title}</Link>
                        <span className="font-mono ml-1">({formatIndex(worstEp.humor_index)})</span>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
