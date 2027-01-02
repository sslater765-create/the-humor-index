import { describe, it, expect } from 'vitest';
import { characterHref, decodeName } from '../characterPages';
import pages from '../character-pages.json';

describe('decodeName', () => {
  it('reads every character name however many times the host encoded it', () => {
    for (const names of Object.values(pages as Record<string, string[]>)) {
      for (const n of names) {
        const once = encodeURIComponent(n);
        expect(decodeName(n)).toBe(n);
        expect(decodeName(once)).toBe(n);
        expect(decodeName(encodeURIComponent(once))).toBe(n);
      }
    }
  });
  it('leaves a stray percent sign alone', () => expect(decodeName('100% Fry')).toBe('100% Fry'));
  it('links multi-word names', () => expect(characterHref('futurama', 'Professor Farnsworth')).toBe('/shows/futurama/characters/Professor%20Farnsworth/'));
});
