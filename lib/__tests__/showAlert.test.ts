import { describe, expect, it } from 'vitest';
import { alertKey, matchTitle, validEmail } from '../showAlert';
import { showVerdictTitle } from '../verdictTitle';
import shows from '../../public/data/shows.json';
import type { ShowScore } from '../types';

describe('show alerts', () => {
  it('treats different spellings as one title', () => {
    expect(alertKey('The Good Place')).toBe(alertKey(' good place'));
    expect(alertKey("Schitt’s Creek")).toBe(alertKey("Schitt's Creek"));
    expect(alertKey('M*A*S*H')).toBe('mash');
    expect(alertKey('Will & Grace')).toBe('will-and-grace');
    expect(alertKey('!!!')).toBe('');
  });
  it('finds a known title by name or slug', () => {
    const t = [{ name: "It's Always Sunny in Philadelphia", slug: 'its-always-sunny' }, { name: 'The Office', slug: 'the-office' }];
    expect(matchTitle(t, 'office')?.slug).toBe('the-office');
    expect(matchTitle(t, 'its always sunny')?.slug).toBe('its-always-sunny');
    expect(matchTitle(t, 'Frasier')).toBeNull();
    expect(matchTitle(t, '')).toBeNull();
  });
  it('rejects bad addresses, including ones that would inject a second recipient', () => {
    expect(validEmail('a@b.co')).toBe(true);
    for (const e of ['', 'a', 'a@b', 'a b@c.co', 'a@b.co,x@y.co', 'a@b.co\nBcc: x@y.co', null]) expect(validEmail(e)).toBe(false);
  });
});

describe('show page titles', () => {
  const all = ((Array.isArray(shows) ? shows : (shows as { shows: unknown }).shows) as ShowScore[]);
  const title = (slug: string) => showVerdictTitle(all.find(s => s.slug === slug)!, all);
  it('answers with a rank for ranked shows and a count for the rest', () => {
    expect(title('30-rock')).toMatch(/^Is 30 Rock Funny\? It Ranks 1st of \d+ Comedies$/);
    expect(title('taxi')).toMatch(/^Is Taxi Funny\? We Scored [\d,]+ Jokes$/);
  });
});
