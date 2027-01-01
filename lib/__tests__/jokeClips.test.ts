import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'fs';
import { JOKE_CLIPS, jokeClips } from '../jokeClips';

const load = (f: string) => JSON.parse(readFileSync(`public/data/${f}`, 'utf8'));

describe('joke clips', () => {
  it('has each clip once, with the date it was posted', () => {
    expect(new Set(JOKE_CLIPS.map(c => c.id)).size).toBe(JOKE_CLIPS.length);
    for (const c of JOKE_CLIPS) {
      const made = Number(BigInt(c.id) >> BigInt(32)) * 1000;
      expect(Math.abs(made - Date.parse(`${c.posted}T12:00:00Z`)) / 864e5, c.id).toBeLessThan(2);
    }
  });

  it.each(JOKE_CLIPS.map(c => [`${c.slug}: ${c.say}`, c] as const))('%s finds its joke', (_, c) => {
    const film = existsSync(`public/data/movies/${c.slug}.json`);
    const two = (n: number) => String(n).padStart(2, '0');
    const jokes = film
      ? load(`movies/${c.slug}.json`).jokes.map((j: any) => ({ key: j.id, text: j.text, score: j.score }))
      : load(`${c.slug}/s${two(c.s!)}e${two(c.e!)}.json`).jokes.map((j: any) => ({ key: j.index, text: j.text, score: j.craft_total + j.impact_score, s: c.s, e: c.e }));
    expect(Array.from(jokeClips(c.slug, jokes).values()).map(x => x.id)).toContain(c.id);
  });
});
