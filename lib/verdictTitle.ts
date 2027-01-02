import { rankable, isAwaitingRescore } from './scale';
import { byHumorIndexDesc } from './scoring';
import { ordinal } from './claims';
import type { ShowScore } from './types';

/** Search title for a show page. Gives the verdict, because people search "is X funny". */
export function showVerdictTitle(show: ShowScore, all: ShowScore[]): string {
  const board = [...rankable(all)].sort(byHumorIndexDesc);
  const i = board.findIndex(s => s.slug === show.slug);
  // Shows scored on the earlier model have no rank yet.
  if (i < 0 || isAwaitingRescore(show.slug)) return `Is ${show.name} Funny? We Scored ${show.total_jokes_analyzed.toLocaleString('en-US')} Jokes`;
  return `Is ${show.name} Funny? It Ranks ${ordinal(i + 1)} of ${board.length} Comedies`;
}
