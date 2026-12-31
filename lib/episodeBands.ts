/**
 * The colour bands for episode scores, shared by the show-page grid and the
 * no-bad-episodes list. Red is the one alarm colour, for the bottom band only.
 */
export const WEAK_EPISODE = 85;
export const INDEX_CUTS = [WEAK_EPISODE, 90, 95, 98];
export const LEGACY_CUTS = [70, 75, 80, 85];
export const GOLD_RAMP: [string, string][] = [['#7E2A2A', '#FFE3E0'], ['#5E4517', '#F5E6C0'], ['#9A6D17', '#FFFFFF'], ['#E8B931', '#14100A'], ['#FFE9A8', '#14100A']];
export const bandIndex = (v: number, cuts: number[]) => cuts.filter(c => v >= c).length;
