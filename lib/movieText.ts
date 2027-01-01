import type { MovieJoke } from './movies';

export type Line = { speaker?: string; line: string; note?: boolean };

// A quotation, not the apostrophes in "It's ... you've".
const HAS_QUOTE = /(?:^|[\s(,:])['‘“][^\s].{2,}?['’”](?=[\s.,!?;:)—]|$)/;
const SPOKEN_START = /^(?:And|Or|But|So|Because|Was|If|Pretty)\b/;
const SPOKEN_WORD = /\b(?:I|I'm|I'll|I've|I'd|you|you're|you've|your|we|we're|we've|we'll|my|me|us|our)\b/;
const PLAIN_START = /^(?:It|They|There|That|This|He|She|Male|No|Not|What|Let|Every|Like)\b/;
/** Speech that the stage-note test would otherwise catch. */
function isSpoken(p: string, characters: string[]): boolean {
  if (/:\s*["“'‘]/.test(p) || /^It's revealed/.test(p)) return false;
  if (HAS_QUOTE.test(p)) return SPOKEN_START.test(p);
  const first = p.split(/[\s'’,.]/)[0].toLowerCase();
  if (characters.some(c => c.toLowerCase().split(' ').includes(first))) return false;
  return PLAIN_START.test(p) || SPOKEN_WORD.test(p);
}

const QUOTED = /^['"‘“](.+?)['"’”][.!?]?$/;

/**
 * Racial slurs that appear in film dialogue (Blazing Saddles). The joke stays in
 * the data and keeps its score, but the word is masked wherever it is shown, and
 * such a joke is never picked as a film's headline, meta description or a
 * character's best line.
 */
const SLUR = /\bnigg(?:er|a)s?\b/gi;
export function maskSlurs(s: string): string {
  return s.replace(SLUR, (w) => w[0] + '-'.repeat(w.length - 1));
}
export function featurable(j: { text: string; sensitive?: boolean }): boolean {
  if (j.sensitive) return false;
  SLUR.lastIndex = 0;
  return !SLUR.test(j.text);
}

/**
 * The scorer logs a joke as free text: sometimes one bare line, sometimes
 * "Ron: 'x' / Brick: 'y'", sometimes a description with the quote inside.
 * Turn that into speaker-attributed lines for display. Anything that does not
 * parse cleanly is shown as written rather than guessed at.
 */
export function jokeLines(rawText: string, characters: string[]): Line[] {
  const text = maskSlurs(rawText);
  const full = (raw: string) => {
    const name = raw.replace(/['’]s$/, '');
    const n = name.trim().toLowerCase();
    return characters.find(c => {
      const cl = c.toLowerCase();
      return cl === n || cl.split(' ').includes(n.split(' ')[0]);
    }) ?? name.trim();
  };
  // Split on " / " and " — ", and also where a second "Name: '...'" starts
  // straight after a closing quote ("Mantooth threatens: 'x' Ron: 'y'").
  const parts = text
    .split(/\s+\/\s+|\s+—\s+|(?<=['’”][.!?]?)\s+(?=[A-Z][\w.'-]*(?: [A-Z][\w.'-]*)?(?: [a-z]+)?:\s*['‘“])/)
    .map(p => p.trim())
    .filter(Boolean);
  const out: Line[] = [];
  for (const p of parts) {
    const named = p.match(/^([A-Z][\w.'-]*(?: [A-Z][\w.'-]*){0,2})(?: [a-z]+){0,2}:\s*(.+)$/);
    if (named) {
      const body = named[2].trim();
      const q = body.match(QUOTED);
      out.push({ speaker: full(named[1]), line: q ? q[1] : body });
      continue;
    }
    // "Veronica's declaration of love on live TV: 'line'": a description, then
    // the quoted line. Credit whoever the description opens with.
    const described = p.match(/^([A-Z][^:]{2,90}):\s*['\u2018\u201C](.+)['\u2019\u201D][.!?]?$/);
    if (described) {
      const first = described[1].split(/[\s']/)[0].toLowerCase();
      const who = characters.find(c => c.toLowerCase().split(' ').includes(first));
      out.push({ speaker: who, line: described[2] });
      continue;
    }
    const q = p.match(QUOTED);
    if (q) {
      out.push({ speaker: characters.length === 1 ? characters[0] : undefined, line: q[1] });
      continue;
    }
    // A description that carries a quote inside it reads as a stage note.
    if (!isSpoken(p, characters) && /['‘“].{4,}['’”]/.test(p) && /^[A-Z][a-z]+(?:'s)? [a-z]/.test(p)) {
      out.push({ line: p, note: true });
      continue;
    }
    // A bare fragment after a stage note is the rest of that note.
    const prev = out[out.length - 1];
    if (prev?.note) { prev.line = `${prev.line}, ${p}`; continue; }
    out.push({ speaker: characters.length === 1 && out.length === 0 ? characters[0] : undefined, line: p });
  }
  // A single unattributed line from a multi-character joke: credit the first.
  if (out.length === 1 && !out[0].speaker && !out[0].note && characters.length) out[0].speaker = characters[0];
  return out;
}

/** The single quotable line of a joke, for titles, descriptions and share cards. */
export function bestLine(j: MovieJoke): string {
  const lines = jokeLines(j.text, j.characters).filter(l => !l.note);
  const pick = lines.sort((a, b) => b.line.length - a.line.length)[0];
  if (pick) return pick.line.replace(/\s*\[[^\]]+\]\s*/g, ' ').replace(/\s+/g, ' ').trim();
  // Only a stage note: quote the line it describes.
  const masked = maskSlurs(j.text);
  const inner = masked.match(/(?:^|[\s:(])['\u2018\u201C](.{6,}?)['\u2019\u201D](?=[\s.,!?;)]|$)/);
  return (inner ? inner[1] : masked).replace(/\s+/g, ' ').trim();
}


/** Split a line into spoken text and [bracketed stage directions] for display. */
export function lineParts(line: string): Array<{ text: string; direction: boolean }> {
  return line.split(/(\[[^\]]+\])/).filter(Boolean).map(t => ({ text: t, direction: /^\[.*\]$/.test(t) }));
}

/**
 * Who said a joke's headline line. The scorer sometimes lists the person being
 * addressed first ("Gretchen, stop trying to make fetch happen"), so skip a
 * character whose first name appears in the line itself.
 */
export function lineSpeaker(line: string, characters: string[]): string | undefined {
  const l = line.toLowerCase();
  return characters.find(c => {
    const first = c.toLowerCase().split(/\s+/)[0].replace(/[^a-z]/g, '');
    return first.length < 3 || !new RegExp(`\\b${first}\\b`).test(l);
  });
}
