import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { episodeTitle } from '../episodeTitles';

const dir = path.join(process.cwd(), 'public', 'data');
const eps = fs.readdirSync(dir).flatMap(slug => {
  const f = path.join(dir, slug, 'episodes.json');
  if (!fs.existsSync(f)) return [];
  return (JSON.parse(fs.readFileSync(f, 'utf-8')) as { season: number; episode_number: number; title: string }[])
    .map(e => ({ slug, ...e, fixed: episodeTitle(slug, e.season, e.episode_number, e.title) }));
});

describe('episodeTitle', () => {
  it('leaves no dropped apostrophe behind', () => {
    const bad = eps.filter(e => /\b(Dont|Cant|Wont|Doesnt|Didnt|Isnt|Arent|Whats|Thats|Theres|Im|Youre|Nobodys|Elizabeths|Joeys|Phoebes|Rosss|Rachels|Monicas|Chandlers|Pauls|Andys|Michaels|Dwights|Pams|Jerrys|Leslies)\b/.test(e.fixed));
    expect(bad.map(e => `${e.slug} ${e.season}x${e.episode_number} ${e.fixed}`)).toEqual([]);
  });
  it('never replaces a title it was not written for', () => {
    expect(episodeTitle('the-office', 9, 3, 'Work Bus')).toBe('Work Bus');
  });
});
