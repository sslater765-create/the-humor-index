import { existsSync, readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { JOKE_LOOPS, loopFor } from '../jokeLoops';

const pool = JSON.parse(readFileSync('public/data/comedy-dna-quiz.json', 'utf8')).pool as { id: number; slug: string; text: string; ep: string }[];

describe('cartoon loops', () => {
  it.each(Object.entries(JOKE_LOOPS))('%s has its files and matches its joke', (key, l) => {
    const id = Number(key);
    expect(existsSync(`public/loops/${id}.mp4`)).toBe(true);
    expect(existsSync(`public/loops/${id}.webp`)).toBe(true);
    const joke = pool.find(j => j.id === id);
    expect(joke?.ep).toBe(`S${l.s}E${l.e}`);
    expect(loopFor(l.slug, l.s, l.e, joke!.text)).toBe(id);
  });
});
