import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { MOVIE_CLIPS, SHOW_CLIPS } from '../clips';

const read = (f: string) => JSON.parse(readFileSync(`public/data/${f}`, 'utf8')) as { slug: string; humor_index: number; avg_jpm: number }[];
const films = read('movies/index.json');
const shows = read('shows.json');
const hi = (list: typeof films, slug: string) => list.find(x => x.slug === slug)!.humor_index;

describe('TikTok clips', () => {
  it('use real titles, once each', () => {
    for (const s of Object.keys(MOVIE_CLIPS)) expect(films.some(f => f.slug === s), s).toBe(true);
    for (const s of Object.keys(SHOW_CLIPS)) expect(shows.some(f => f.slug === s && f.humor_index > 0), s).toBe(true);
    const all = [...Object.values(MOVIE_CLIPS), ...Object.values(SHOW_CLIPS)];
    expect(new Set(all.map(c => c.id)).size).toBe(all.length);
    for (const c of all) {
      expect(c.id).toMatch(/^\d{19}$/);
      // A TikTok id carries its own timestamp, so a wrong date is caught here.
      const made = Number(BigInt(c.id) >> BigInt(32)) * 1000;
      expect(Math.abs(made - Date.parse(`${c.posted}T12:00:00Z`)) / 864e5, c.id).toBeLessThan(2);
    }
  });

  // If a rescore breaks one of these, drop the clip or swap it.
  it('make claims that still hold', () => {
    const beats: [typeof films, string, string][] = [
      [films, 'shaun-of-the-dead', 'hot-fuzz'], [films, 'the-naked-gun', 'airplane'], [films, 'airplane', 'hot-fuzz'],
      [films, 'monty-python-and-the-holy-grail', 'a-fish-called-wanda'], [films, 'south-park-bigger-longer-uncut', 'team-america-world-police'],
      [films, 'step-brothers', 'walk-hard'], [films, 'ghostbusters', 'groundhog-day'], [films, 'mean-girls', 'clueless'],
      [films, 'clueless', 'clue'], [films, 'blazing-saddles', 'spaceballs'], [films, 'theres-something-about-mary', 'dumb-and-dumber'],
      [shows, 'arrested-development', 'seinfeld'], [shows, 'flight-of-the-conchords', 'the-office'], [shows, 'community', 'the-office'],
      [shows, 'the-office', 'broad-city'], [shows, 'veep', 'seinfeld'], [shows, 'seinfeld', 'the-office'], [shows, 'its-always-sunny', 'friends'],
      [shows, 'parks-and-recreation', 'the-office'], [shows, 'schitts-creek', 'friends'],
    ];
    for (const [l, a, b] of beats) expect(hi(l, a), `${a} over ${b}`).toBeGreaterThan(hi(l, b));
    expect([...films].sort((a, b) => a.avg_jpm - b.avg_jpm)[0].slug).toBe('airplane');
    expect([...films].sort((a, b) => b.humor_index - a.humor_index).slice(0, 3).map(f => f.slug)).toEqual(['monty-python-and-the-holy-grail', 'blazing-saddles', 'south-park-bigger-longer-uncut']);
    expect([...shows].sort((a, b) => b.humor_index - a.humor_index)[0].slug).toBe('30-rock');
  });
});
