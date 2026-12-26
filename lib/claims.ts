/** Place on a board; equal published scores share it, as on the leaderboard. */
export function boardRank<T extends { humor_index: number }>(board: T[], me: T): number {
  return 1 + board.filter(x => x.humor_index > me.humor_index).length;
}

export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
