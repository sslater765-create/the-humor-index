import { existsSync, readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { JOKE_LOOPS, MOVIE_LOOPS, loopFor } from '../jokeLoops';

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

describe('film cartoons', () => {
  it.each(Object.entries(MOVIE_LOOPS))('%s has its files and its joke', (slug, id) => {
    expect(existsSync(`public/loops/${slug}-${id}.mp4`)).toBe(true);
    expect(existsSync(`public/loops/${slug}-${id}.webp`)).toBe(true);
    const film = JSON.parse(readFileSync(`public/data/movies/${slug}.json`, 'utf8')) as { jokes: { id: number }[] };
    expect(film.jokes.some(j => j.id === id)).toBe(true);
  });
});
