// The running-gag bracket, run as a weekly tournament. The field is picked by
// an editor (one gag per show, the one fans would name), seeded by LAR. Each
// round is open for one week; the crowd's vote decides who advances, with the
// higher seed winning a tie. The 2026 field and seeds live in
// public/data/gag-bracket-2026.json.

export const ROUND_NAMES = ['Round of 16', 'Quarterfinals', 'Semifinals', 'Final'];

/**
 * Round r closes at ROUND_CLOSES[r]. Round 1 is open from launch; each later
 * round opens when the one before closes. Sunday 8 PM Eastern (01:00 UTC Monday).
 */
export const ROUND_CLOSES = [
  '2026-11-30T01:00:00Z',
  '2026-12-07T01:00:00Z',
  '2026-12-14T01:00:00Z',
  '2026-12-21T01:00:00Z',
];

/** The round open for voting at time t: 0..3, or 4 once the final has closed. */
export function openRound(t: number = Date.now()): number {
  const i = ROUND_CLOSES.findIndex((c) => t < Date.parse(c));
  return i === -1 ? 4 : i;
}

export const BRACKET_ID = /^[a-z0-9-]{2,60}:\d{1,3}$/;
