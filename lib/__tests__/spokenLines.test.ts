import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'fs';
import { jokeLines } from '../movieText';
import { JOKE_CLIPS, jokeClips } from '../jokeClips';

const shown = (t: string, who: string[] = []) => jokeLines(t, who).some(l => !l.note);

describe('spoken lines vs descriptions', () => {
  it.each([
    "And in conclusion, may I please remind you that it does not say 'RSVP' on the Statue of Liberty.",
    "If you ain't first, you're last.",
    "It's the greatest city in the history of mankind. They named it San Diago, which of course in German means a whale's vagina.",
    "Was it Kierkegaard or Dick Van Patten who said, 'If you label me, you negate me?'",
  ])('shows %s', t => expect(shown(t)).toBe(true));

  it.each([
    "Ron reads 'Go fuck yourself, San Diego' live on air, straight from the teleprompter",
    "Arthur grabs Dennis and shakes him. Dennis immediately yells 'See the violence inherent in the system!'",
    "They open the door to find Mike Tyson in their suite, singing along to Phil Collins' 'In the Air Tonight' with headphones on",
  ])('keeps as a description: %s', t => expect(shown(t)).toBe(false));

  it('shows every film joke that has a TikTok on its quotes page', () => {
    for (const c of JOKE_CLIPS) {
      const f = `public/data/movies/${c.slug}.json`;
      if (!existsSync(f)) continue;
      const jokes = JSON.parse(readFileSync(f, 'utf8')).jokes.filter((j: any) => shown(j.text, j.characters));
      const hits = Array.from(jokeClips(c.slug, jokes.map((j: any) => ({ key: j.id, text: j.text, score: j.score }))).values());
      expect(hits.map(h => h.id), `${c.slug}: ${c.say}`).toContain(c.id);
    }
  });
});
