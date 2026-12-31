/**
 * Cartoon loops: short silent cartoons made for single jokes, in public/loops/
 * as <joke id>.mp4 and <joke id>.webp. The art is props and settings only,
 * never the show's characters. Ids are the Comedy DNA pool's.
 *
 * `say` is a phrase from the line. loopFor() uses it to find the same joke on
 * pages that word it differently (episode pages add stage directions).
 */
interface Loop { slug: string; s: number; e: number; say: string }

export const JOKE_LOOPS: Record<number, Loop> = {
  93513: { slug: 'seinfeld', s: 4, e: 19, say: 'you double dipped the chip' },
  94675: { slug: 'seinfeld', s: 5, e: 12, say: 'no i don t have a square to spare' },
  97581: { slug: 'seinfeld', s: 7, e: 6, say: 'no soup for you' },
  11590: { slug: 'arrested-development', s: 1, e: 2, say: 'always money in the banana stand' },
  15444: { slug: 'arrested-development', s: 3, e: 8, say: 'live dove in my pants' },
  79780: { slug: 'parks-and-recreation', s: 5, e: 17, say: 'skim milk' },
  76929: { slug: 'parks-and-recreation', s: 4, e: 2, say: 'decoy gold' },
  191313: { slug: 'friends', s: 3, e: 2, say: 'wearing any more clothes' },
  1922: { slug: '30-rock', s: 2, e: 4, say: 'never go with a hippie' },
  171594: { slug: 'veep', s: 5, e: 8, say: 'thank you for this rock' },
  209252: { slug: 'its-always-sunny', s: 5, e: 5, say: 'milk steak' },
  218303: { slug: 'its-always-sunny', s: 5, e: 1, say: 'bird law in this country' },
  39449: { slug: 'flight-of-the-conchords', s: 2, e: 4, say: 'when your fly s undone' },
  177465: { slug: 'the-office', s: 3, e: 20, say: 'bears beets battlestar' },
  178124: { slug: 'the-office', s: 4, e: 9, say: 'snip snap' },
  20025: { slug: 'broad-city', s: 2, e: 4, say: 'bragging about not judging' },
  23761: { slug: 'chappelles-show', s: 2, e: 5, say: 'served us pancakes' },
  38078: { slug: 'fleabag', s: 2, e: 3, say: 'you just went somewhere' },
  39917: { slug: 'freaks-and-geeks', s: 1, e: 1, say: 'why i don t carry a purse' },
  40978: { slug: 'freaks-and-geeks', s: 1, e: 14, say: 'boys away from your accordion' },
  84268: { slug: 'schitts-creek', s: 2, e: 2, say: 'you just fold it in' },
  257642: { slug: 'brooklyn-nine-nine', s: 3, e: 10, say: 'yippie kayak other buckets' },
  261703: { slug: 'brooklyn-nine-nine', s: 4, e: 10, say: 'i m detective papa' },
  118181: { slug: 'the-larry-sanders-show', s: 3, e: 5, say: 'coconut is funnier than chicken' },
};

export const hasLoop = (id: number): boolean => id in JOKE_LOOPS;

const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** The loop for a quoted line, or null. */
export function loopFor(slug: string, s: number, e: number, text: string): number | null {
  const t = plain(text);
  for (const [id, l] of Object.entries(JOKE_LOOPS)) {
    if (l.slug === slug && l.s === s && l.e === e && t.includes(l.say)) return Number(id);
  }
  return null;
}

/** Films: one cartoon each, as film slug to joke id. Files are <slug>-<id>.*. */
export const MOVIE_LOOPS: Record<string, number> = {
  'monty-python-and-the-holy-grail': 223,
  'zoolander': 66,
  'anchorman': 119,
  'talladega-nights': 48,
  'the-big-lebowski': 88,
  'office-space': 100,
  'this-is-spinal-tap': 55,
  'the-princess-bride': 21,
  'young-frankenstein': 75,
  'mean-girls': 116,
  'the-naked-gun': 77,
  'airplane': 82,
  'ghostbusters': 136,
  'christmas-vacation': 175,
  'napoleon-dynamite': 206,
  'step-brothers': 141,
  'the-hangover': 160,
  'elf': 169,
  'dumb-and-dumber': 209,
  'caddyshack': 115,
};

/** The loop file for a film's joke, or null. */
export function movieLoopFor(slug: string, jokeId: number): string | null {
  return MOVIE_LOOPS[slug] === jokeId ? `${slug}-${jokeId}` : null;
}
