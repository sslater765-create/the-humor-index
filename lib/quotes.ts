import { getEpisodes, getEpisodeDetail, getCharacters } from './data';
import { knownSpeakers } from './scoring';
import type { Joke } from './types';

/**
 * Clip shows replay jokes from earlier episodes, so their "jokes" are recycled
 * and misattributed. Keep them off every quote list.
 * Format: `${slug}:${season}:${episode}`.
 */
const CLIP_SHOWS = new Set([
  'the-simpsons:4:18', // So It's Come to This: A Simpsons Clip Show
  'the-simpsons:6:3', // Another Simpsons Clip Show
  'the-simpsons:7:10', // The Simpsons 138th Episode Spectacular
  'the-simpsons:9:11', // All Singing, All Dancing
  'its-always-sunny:13:7', // The Gang Does a Clip Show
]);

export interface QuoteEntry {
  rank: number;
  text: string;
  characters: string[];
  jokeTypes: string[];
  craft: number;
  impact: number;
  quotability: number;
  /** (craft + impact) / 2, on the 0 to 10 joke scale. */
  score: number;
  why: string;
  season: number;
  episode: number;
  episodeTitle: string;
  /** Scene note that came with the line ("Phoebe sees Ross and Rachel kiss"), shown apart from the quote. */
  context?: string;
}

export interface QuotePage {
  quotes: QuoteEntry[];
  totalJokes: number;
  totalEpisodes: number;
  /** Speakers with the most lines on the list, most first. */
  topSpeakers: { name: string; count: number; hasPage: boolean }[];
  /** Episode with the most jokes in the show's uncapped top 150. */
  topEpisode: { title: string; season: number; episode: number; count: number } | null;
  /** Character names that have their own page on the site. */
  characterPages: string[];
}

/**
 * Some jokes are stored as a stage note around the line ("Sidra's exit line:
 * 'And by the way...'"). For a quote list, show just the line.
 */
export function cleanJokeText(text: string): string {
  // A quote mark at a word boundary means more than one quoted piece; leave
  // those alone rather than guess. Apostrophes inside words are fine.
  const boundaryQuote = /(^|\s)['"\u2018\u201C]|['"\u2019\u201D](\s|$)/;
  const whole = text.match(/^['"\u2018\u201C](.+?)['"\u2019\u201D]\.?$/);
  if (whole && !boundaryQuote.test(whole[1])) return whole[1].trim();
  const m = text.match(/^[A-Z][^:/]{2,60}:\s*['"\u2018\u201C](.+)['"\u2019\u201D]\.?$/);
  if (m && !m[1].includes(' / ') && !boundaryQuote.test(m[1])) return m[1].trim();
  return text;
}

/**
 * A logged "joke" that is only a description of the action, with no spoken
 * line in it ("George is getting upset.", "Kramer bursts in, slides across the
 * floor."). Fine as data, but it reads as a typo on a list of funniest lines.
 */
const ACTION_VERB = /^(?:[A-Z][\w.'-]*(?: [A-Z][\w.'-]*){0,2})(?:'s [a-z]+)? (?:(?:is|are|was|were) [a-z]+ing\b|gets|answers|walks|looks|tries|realizes|starts|turns|enters|stares|reacts|freezes|pauses|nods|sighs|screams|storms|runs|falls|keeps|continues|begins|attempts|bursts|slides|slams|hangs|picks|grabs|throws|opens|closes|sits|stands|leaves|exits|takes|puts|holds|pulls|pushes|finds|sees|notices|hears|watches|reads|hands|shows|pretends|refuses|insists|appears|returns|arrives|wakes|dances|sings|plays|cries|laughs|smiles|winces|glares|shrugs|shakes|points|waves|kisses|hugs|eats|drinks|spits|chokes|faints|collapses|trips|crashes|drives|flees|hides|whispers|yells|shouts|mutters|mumbles|snaps|blurts|explains|announces|admits|confesses|declares|proclaims|suggests|asks|tells|says|repeats|reveals|delivers|responds|replies|mimes|mouths|silently|slowly|quickly|finally|immediately|suddenly|awkwardly|clearly)\b/;
export function isStageDirection(text: string): boolean {
  const t = (text ?? '').trim();
  if (!t) return true;
  // Any quoted speech means there is a line in it; keep it.
  if (/['"\u201C\u201D]|(^|\s)'\w|\w'(\s|$|[.,!?])/.test(t.replace(/\b\w+'(s|t|re|ve|ll|d|m)\b/gi, ''))) return false;
  if (t.includes('?') || / \/ /.test(t)) return false;
  if (/^(It|Its|He|She|They|This|That|These|Those|There|Here|You|We|What|Who|Why|How|Well|Oh|So|And|But|Now|Then|Look|Listen|Okay|OK|Yes|No|Hey)\b/.test(t)) return false;
  return ACTION_VERB.test(t) && !/\b(I|I'm|I've|I'll|my|me|you|your|we|our|us)\b/.test(t);
}

/**
 * A logged "joke" that is the scorer's description of a moment rather than a
 * line someone says: "Episode closing: Dwight confidently navigating, Jim
 * tells him 'It's a fake wheel, dummy.'", "Michael's comeback roast, 'Boom.
 * Roasted.' delivered after each insult", "Ross says 'Rachel' instead of
 * 'Emily' during his wedding vows". Kept as data, left off quote lists.
 */
const NARRATION_LABEL = /^(?:episode (?:closing|opening|ends|ending)|cold open|running gag|final (?:scene|beat|line|tag)|tag(?: scene)?|montage|closing (?:scene|beat|tag)|opening (?:scene|beat)|end tag)\b/i;
const NARRATION_AFTER_DASH = /\s\u2014\s*(?:[a-z]|(?:[A-Z][a-z]+(?:'s)?\s)+(?:reveals|reacts|says|explains|delivers)\b)/;
const NARRATION_LEAD = /^[A-Z][a-z]+(?: [A-Z][a-z]+)? (?:says|tells|answers|explains|reveals|responds|replies|asks|escalates|describes|delivers)\b/;
const BARE_SPEAKER = /^[A-Z][\w.'-]*(?: [A-Z][\w.'-]*)?$/;
export function isNarration(text: string, characters: string[] = []): boolean {
  const t = (text ?? '').trim();
  if (NARRATION_LABEL.test(t)) return true;
  if (/\bdelivered (?:after|with|as)\b/.test(t)) return true;
  if (NARRATION_AFTER_DASH.test(t)) return true;
  const split = splitContext(t);
  // "Jim tells Dwight: 'line'" is a line with a stage note; split it, don't drop it.
  if (NARRATION_LEAD.test(t) && !split.context) return true;
  // One of the joke's own characters described in the third person:
  // "Dwight dramatically knocks the coffee...", "Phoebe sings '...'".
  for (const name of characters) {
    if (!name || name.length < 2) continue;
    const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`^${esc}(?:'s)? (?:[a-z]+ly )?(?:[a-z-]+(?:s|ing)|is|was)\\b`).test(t) && !split.context) return true;
  }
  // "In a tender moment, Michael quietly says 'That's what she said'",
  // "After Jill saves Chandler, he says '...' and she finishes '...'".
  const sayer = [...characters.filter(n => n && n.length > 1).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'he', 'she', 'they'].join('|');
  if (new RegExp(`\\b(?:${sayer}) (?:[a-z]+ly )?(?:says|tells \\w+|asks|answers|replies|adds|whispers|shouts|finishes)\\b[^'"\\u201C]{0,40}['"\\u201C]`).test(t) && !t.includes(' / ')) return true;
  // "The Prius scene: ...", "Michael's bedtime bacon ritual: he lays..." with
  // no single clean line to pull out of it.
  const pre = t.match(/^([^:"\u2018\u201C]{2,110}?):\s/);
  if (pre && !split.context && !/(^|\s)'/.test(pre[1])) {
    const p = pre[1].replace(/\([^)]*\)/g, '').trim();
    const spoken = /^(?:so |and |but )?(?:i|we|you|he|she|they|it|oh|well|okay|look)\b/i.test(p);
    if (p && !BARE_SPEAKER.test(p) && !spoken) return true;
  }
  return false;
}

/**
 * "Phoebe sees Ross and Rachel kiss: 'See? He's her lobster!'" becomes
 * context "Phoebe sees Ross and Rachel kiss" and line "See? He's her lobster!".
 * A bare speaker label ("Michael: '...'") is dropped instead, since the
 * speaker is already shown under the quote.
 */
export function splitContext(text: string): { context?: string; line: string } {
  const boundaryQuote = /(^|\s)['"\u2018\u201C]|['"\u2019\u201D](\s|$)/;
  const m = text.match(/^([A-Z][^:"\u2018\u201C/]{2,110}?)\s*:\s*['"\u2018\u201C](.+)['"\u2019\u201D]\.?$/);
  if (m && /(^|\s)'/.test(m[1])) return { line: cleanJokeText(text) };
  if (!m || m[2].includes(' / ') || boundaryQuote.test(m[2])) return { line: cleanJokeText(text) };
  const prefix = m[1].trim();
  const bareSpeaker = BARE_SPEAKER.test(prefix);
  return bareSpeaker ? { line: m[2].trim() } : { context: prefix, line: m[2].trim() };
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** House style: no em dashes in reader-facing copy. */
export function noEmDash(s: string): string {
  return s.replace(/\s*\u2014\s*/g, (_m, off: number, str: string) => (off === 0 || off + _m.length >= str.length ? ' ' : ', ')).replace(/\s{2,}/g, ' ').trim();
}

// Stock praise that reads as boilerplate ("a masterclass in misdirection",
// "the internal logic is impeccable"). Sentences built on it are skipped.
const STOCK = /masterclass|impeccable|textbook|perfectly (?:constructed|executed|calibrated)|the kind of line|for decades|cultural touchstone|entered the (?:cultural )?lexicon|works on (?:every|multiple) levels/i;

// Openers like "This is the standout joke of the episode." say nothing about
// why; scoring jargon ("9 craft and 10 impact because...") means nothing to a
// reader. Both are skipped.
const GENERIC = /^(this is |it'?s |one of |easily |arguably |the )?.{0,30}(best|standout|strongest|greatest|crown jewel|highlight|funniest|top)\b.{0,60}(joke|line|moment|bit|gag)s?\b.{0,60}[.!]$/i;
const JARGON = /\b\d+(\.\d+)?\+?\s*(craft|impact)|\bcraft\b.{0,20}\bimpact\b|\(1\)|\bscor(e|ed|ing)\b|\bHI\b|\b\d+(\.\d+)?\+?\b.{0,12}\b(craft|impact|setup)\b|quotability|\b\d+\+|\bcraft|\bcategories\b|at its (absolute )?peak|calibrat|\banchor\b|rubric|\brated?\b|\bthe scorer\b/i;

/** One or two plain sentences on why the joke works, at most ~240 characters. */
export function shortWhy(explanation: string | undefined): string {
  if (!explanation) return '';
  // Split only where a sentence ends and a capitalised one begins, so a quoted
  // line like 'A little bit.' stays inside its sentence.
  const sentences = explanation
    .replace(/\b(Mr|Mrs|Ms|Dr|St|Jr|Sr|vs)\.\s/g, '$1\u2024 ')
    .split(/(?<=[.!?])\s+(?=[A-Z])/)
    .map(x => x.replace(/\u2024/g, '.'))
    .map(x => x.trim())
    .filter(x => x.length > 0);
  // Only substantive sentences. If all the scorer wrote was praise, show nothing.
  // A fragment split out of a quoted line ("Get out of the way!') is perfect.")
  // has a closing parenthesis with no opening one.
  const broken = (x: string) => x.includes(')') && !x.includes('(');
  const pool = sentences.filter(x => !JARGON.test(x) && !GENERIC.test(x) && !STOCK.test(x) && !broken(x)).map(noEmDash);
  if (pool.length === 0) return '';
  let out = pool[0];
  if (out.length < 120 && pool[1] && out.length + pool[1].length < 260) out += ' ' + pool[1];
  if (out.length > 260) {
    const cut = out.slice(0, 250);
    out = cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:—-]+$/, '') + '…';
  }
  return out.length < 30 ? '' : out;
}

/**
 * The funniest jokes in a show, ranked by craft + impact (quotability breaks
 * ties). At most three per episode so one great episode cannot fill the page,
 * and near-duplicate lines (running gags) appear once.
 */
export async function getShowQuotes(slug: string, limit = 50, perEpisode = 3): Promise<QuotePage> {
  const episodes = await getEpisodes(slug);
  type Cand = { joke: Joke; season: number; episode: number; title: string };
  const all: Cand[] = [];
  let totalJokes = 0;
  for (const ep of episodes) {
    if (CLIP_SHOWS.has(`${slug}:${ep.season}:${ep.episode_number}`)) continue;
    const detail = await getEpisodeDetail(slug, ep.season, ep.episode_number);
    if (!detail) continue;
    totalJokes += detail.jokes.length;
    for (const joke of detail.jokes) {
      if (!joke.text) continue;
      // Quote lists are for lines people say, not the scorer's scene notes.
      if (isNarration(joke.text, joke.characters ?? []) || isStageDirection(joke.text)) continue;
      all.push({ joke, season: ep.season, episode: ep.episode_number, title: ep.title });
    }
  }

  all.sort((a, b) => {
    const d = (b.joke.craft_total + b.joke.impact_score) - (a.joke.craft_total + a.joke.impact_score);
    if (d !== 0) return d;
    return (b.joke.quotability ?? 0) - (a.joke.quotability ?? 0);
  });

  const seen = new Set<string>();
  const perEp = new Map<string, number>();
  const picked: Cand[] = [];
  // The scorer sometimes logs one moment twice, once as the line and once as
  // a description of it. Within an episode, treat heavy word overlap as the
  // same joke.
  const airOrder = new Map(
    [...episodes]
      .sort((a, b) => a.season - b.season || a.episode_number - b.episode_number)
      .map((e, i) => [`${e.season}:${e.episode_number}`, i] as [string, number]),
  );
  const order = (c: Cand) => airOrder.get(`${c.season}:${c.episode}`) ?? -10;
  const words = (t: string) => new Set(norm(t).split(' ').filter(w => w.length >= 4));
  const sameMoment = (a: string, b: string) => {
    const A = words(a), B = words(b);
    let shared = 0;
    for (const w of Array.from(A)) if (B.has(w)) shared++;
    return shared >= 3 && shared / Math.min(A.size, B.size) >= 0.5;
  };
  for (const c of all) {
    const key = norm(c.joke.text).slice(0, 60);
    if (seen.has(key)) continue;
    const epKey = `${c.season}:${c.episode}`;
    const n = perEp.get(epKey) ?? 0;
    if (n >= perEpisode) continue;
    // Adjacent episodes too: two-parters and season-opening recaps repeat
    // the big moment of the episode before.
    if (picked.some(p => Math.abs(order(p) - order(c)) <= 1 && sameMoment(p.joke.text, c.joke.text))) continue;
    seen.add(key);
    perEp.set(epKey, n + 1);
    picked.push(c);
    if (picked.length >= limit) break;
  }

  let characterPages: string[] = [];
  try {
    characterPages = (await getCharacters(slug))
      .filter(ch => (ch.total_jokes ?? 0) >= 20 && (ch.episodes_appeared ?? 0) >= 3)
      .map(ch => ch.name);
  } catch { /* no character data */ }
  const pageSet = new Set(characterPages);

  const speakerCount = new Map<string, number>();
  for (const c of picked) {
    for (const name of c.joke.characters ?? []) {
      speakerCount.set(name, (speakerCount.get(name) ?? 0) + 1);
    }
  }
  const topSpeakers = Array.from(speakerCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({ name, count, hasPage: pageSet.has(name) }));

  // "Richest episode" is measured on the uncapped top 150, since the list
  // itself caps every episode at three.
  const deep = new Map<string, { c: Cand; n: number }>();
  const seenDeep = new Set<string>();
  for (const c of all) {
    if (seenDeep.size >= 150) break;
    const key = norm(c.joke.text).slice(0, 60);
    if (seenDeep.has(key)) continue;
    seenDeep.add(key);
    const k = `${c.season}:${c.episode}`;
    const cur = deep.get(k) ?? { c, n: 0 };
    cur.n += 1;
    deep.set(k, cur);
  }
  let topEpisode: QuotePage['topEpisode'] = null;
  for (const { c, n } of Array.from(deep.values())) {
    if (!topEpisode || n > topEpisode.count) {
      topEpisode = { title: c.title, season: c.season, episode: c.episode, count: n };
    }
  }

  return {
    quotes: picked.map((c, i) => {
      const { context, line } = splitContext(c.joke.text);
      return {
      rank: i + 1,
      text: line,
      ...(context ? { context } : {}),
      characters: knownSpeakers(c.joke.characters),
      jokeTypes: (c.joke.joke_types ?? []) as string[],
      craft: c.joke.craft_total,
      impact: c.joke.impact_score,
      quotability: c.joke.quotability ?? 0,
      score: (c.joke.craft_total + c.joke.impact_score) / 2,
      why: shortWhy(c.joke.explanation),
      season: c.season,
      episode: c.episode,
      episodeTitle: c.title,
      };
    }),
    totalJokes,
    totalEpisodes: episodes.length,
    topSpeakers,
    topEpisode,
    characterPages,
  };
}

/**
 * Subjects that read badly out of context at the top of a page, or beside an
 * ad. The joke keeps its score and its place on every list; it just isn't the
 * one line used to sell an episode. Picking the next-best line costs nothing.
 */
const NOT_A_HEADLINE = /\b(shoot(?:er|ing|ings)?|shot (?:himself|herself|her|him)|gunman|massacre|killed|murder\w*|suicid\w*|rap(?:e|ed|ist)|molest\w*|nazis?|hitler|holocaust|terroris\w*|9\/11|abortion|cancer|aids|slave\w*|lynch\w*|retard\w*|fag\w*|n-word|fat (?:kids?|children)|pedophil\w*|fuck\w*|cunt\w*|cock\w*|whore\w*)\b/i;

/** The best line in an episode that works as its headline, or null. */
export async function headlineLine(slug: string, season: number, episode: number) {
  const detail = await getEpisodeDetail(slug, season, episode);
  const ranked = [...(detail?.jokes ?? [])].sort((a, b) => (b.craft_total + b.impact_score) - (a.craft_total + a.impact_score));
  for (const j of ranked) {
    if (!j.text || isNarration(j.text, j.characters ?? []) || isStageDirection(j.text)) continue;
    const text = cleanJokeText(splitContext(j.text).line);
    // One speaker, one line: an exchange needs names the headline has no room for.
    if (text.includes(' / ') || /\[|^['"\u2018\u201C]|:\s*['"\u2018\u201C]/.test(text) || text.length < 15 || text.length > 160) continue;
    if (NOT_A_HEADLINE.test(j.text)) continue;
    return { text, who: j.characters?.[0], craft: j.craft_total, impact: j.impact_score };
  }
  return null;
}
