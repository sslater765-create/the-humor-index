// Which Comedy DNA jokes have one of our TikToks (lib/jokeClips.ts), and the
// TikTok'd TV jokes that are not in the curated pool, built into game jokes
// from the episode files. Server only. Nothing here edits the curated pool, and
// jokes are found by phrase, so a rescore keeps the links.
import fs from 'fs';
import path from 'path';
import { cache } from 'react';
import { DNA_TYPES, type QuizJoke, type ShowFingerprint } from './comedyDna';
import { JOKE_CLIPS, type JokeClip } from './jokeClips';
import { episodeTitle } from './episodeTitles';
import { getComedyDnaQuiz, type AgreeJoke } from './data';

export interface DnaClip { id: string; posted: string; /** TMDB still of the episode */ still?: string }

const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const two = (n: number) => String(n).padStart(2, '0');
const list = (v: unknown): string[] => Array.isArray(v) ? v.map(String) : [];

interface RawJoke { text?: string; characters?: unknown; joke_types?: unknown; craft_total?: number; impact_score?: number; quotability?: number; explanation?: string }
interface RawEpisode { title?: string; still_path?: string; jokes?: RawJoke[] }

function episode(slug: string, s: number, e: number): RawEpisode | null {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public', 'data', slug, `s${two(s)}e${two(e)}.json`), 'utf8')) as RawEpisode;
  } catch { return null; }
}

/** The first sentence of the scorer's note, when it stands on its own. */
function brief(note?: string): string | undefined {
  const m = note?.match(/^(.{30,200}?[.!?])(\s|$)/);
  if (!m || /['"“‘(]/.test(m[1].replace(/\w'\w/g, ''))) return undefined; // a quote cut in half reads badly
  return m[1];
}

/**
 * The line as the card shows it, by TikTok id, for clips whose entry in the
 * episode file is a description of the scene or carries speaker labels. The
 * words are the episode file's own, with the framing taken off. `null` keeps a
 * clip out of the game: songs, montages and bits that need the picture.
 */
/** A clip filed under a different line of the same bit as a pool joke: clip id to pool joke id. */
const SAME_JOKE: Record<string, number> = {
  '7668692250154618125': 97581,  // Seinfeld, the soup line
  '7667208156451278094': 194809, // Friends, "take thee, Rachel" (the pool has the recap's telling)
  '7676855912438484255': 215679, // Sunny, "wild card" (the pool has the clip show's telling)
};

const CLIP_LINE: Record<string, string | null> = {
  '7672031810116701454': null, // 30 Rock, a song
  '7669434149480058126': null, // 30 Rock, a song
  '7696894932048497950': "Medicine's not a science.",
  '7695781771681565983': "Loose seal! Watch out for loose seal! / I don't care about Lucille! She lies!",
  '7699121684141346078': "I won't forget this... Dad. / I will.",
  '7709898608874655006': "I don't understand the question, and I won't respond to it.",
  '7670547908424453390': "No, I'm afraid I just blue myself. / There's got to be a better way to say that.",
  '7710269773636013342': null, // Broad City, too graphic for a cold open
  '7724370900384107806': null, // Broad City, a chant
  '7703218849939737887': "I'm Rick James, bitch.",
  '7716206793260682527': "I told Pierce a thousand times I never wanted to meet LeVar in person! I just wanted a picture! You can't disappoint a picture!",
  '7718062368978177310': 'In baseball, a tie goes to the runner. Here, a tie goes to the ugly.',
  '7713238071273114894': null, // Curb, too graphic for a cold open
  '7713980411113688351': 'Oh, is that holy? / A bit less than it was before.',
  '7662383504251997454': null, // Conchords, a song
  '7701347922738302238': null, // Conchords, a song
  '7714351751826017566': null, // Conchords, a song
  '7667208156451278094': 'I, Ross. Take thee, Emily. Take thee, Rachel—',
  '7675850825377303838': 'Turn! / Pivot! / Pivot! / Pivot!',
  '7681680665032543519': "She's your lobster. It's a known fact that lobsters fall in love and mate for life.",
  '7666836862404791566': null, // Sunny, a whole speech
  '7676855912438484255': 'Because I cut the brakes! Wild card, bitches!',
  '7708785298137730335': 'Give me money. Money me. Money now. Me a money needing a lot now.',
  '7710640649615199518': "My first ex-wife's name is Tammy. My second ex-wife's name is Tammy. My mom's name is Tamara. She goes by Tammy.",
  '7677226998619507999': "One thing I promised myself when I buried gold in my backyard was that I'd never be a hoarder or a miser about it.",
  '7680938054093294878': null, // Parks, a song
  '7670918807363390734': null, // Parks, a montage
  '7714722608842886430': "You spend a lot of time with Alexis, you could've done a better job looking out for her! / Okay, I'm sorry I'm not a condom.",
  '7697265874239048990': "Who invaded Spain in the eighth century? / The Moors. / Oh, no. I'm so sorry. It's the Moops.",
  '7668692250154618125': null, // Seinfeld, the soup line is already in the pool
  '7699863612130610463': 'What is it? Mulva? Gipple? Loleola? DOLORES!',
  '7673887416310172941': "Oh, yeah? Well, the jerk store called. They're running out of you.",
  '7708414037628849438': null, // Larry Sanders, needs the gesture
  '7721401922288225567': "I'm his interpreter. I speak fluent bullshit.",
  '7698007911749913887': null, // The Office, a run of insults
  '7676114101772307742': 'Dementors like in Harry Potter? / No, not Harry Potter. There were no movies in prison. This is my point.',
  '7712867164897791262': 'I state my regret.',
  '7707301073685351711': "I have recently taken a lover. / Who's the lucky lady? / Pam's mom.",
  '7669062963252251917': "You can't just say the word bankruptcy and expect anything to happen. / I didn't say it. I declared it.",
  '7681309137430482206': null, // The Office, a reveal told over a minute
  '7703961267307924767': "Who is Justice Beaver? / He's a crime-fighting beaver.",
  '7716578867120540959': null, // The Office, a description of the scheme
  '7672403133267578126': "I'm not superstitious, but I am a little stitious.",
};

/** A stable id for a joke that is not in the pool, from its clip. Clear of real joke ids. */
const clipJokeId = (c: JokeClip) => 1_000_000_000 + Number(BigInt(c.id) % BigInt(900_000_000));

export const getDnaClips = cache(async (fingerprints: ShowFingerprint[]): Promise<{ clips: Record<number, DnaClip>; extras: QuizJoke[] }> => {
  const quiz = await getComedyDnaQuiz();
  const known = [...quiz.pool, ...quiz.reco];
  const nameOf: Record<string, string> = Object.fromEntries(fingerprints.filter(f => !f.href).map(f => [f.slug, f.name]));
  const clips: Record<number, DnaClip> = {};
  const extras: QuizJoke[] = [];

  for (const c of JOKE_CLIPS) {
    if (c.s == null || c.e == null || !nameOf[c.slug]) continue; // films, and shows off the board
    const ep = episode(c.slug, c.s, c.e);
    const still = ep?.still_path || undefined;
    const tag = `S${c.s}E${c.e}`;
    // Already a game joke: mark it.
    const have = known.filter(j => j.slug === c.slug && j.ep === tag && plain(j.text).includes(c.say));
    const same = SAME_JOKE[c.id];
    if (same && known.some(j => j.id === same)) have.push(...known.filter(j => j.id === same));
    if (have.length) { for (const j of have) clips[j.id] = { id: c.id, posted: c.posted, still }; continue; }
    // Otherwise build one from the episode file (its best-scored telling).
    const hit = (ep?.jokes ?? [])
      .filter(j => j.text && plain(j.text).includes(c.say))
      .sort((a, b) => ((b.craft_total ?? 0) + (b.impact_score ?? 0)) - ((a.craft_total ?? 0) + (a.impact_score ?? 0)))[0];
    if (!hit?.text || CLIP_LINE[c.id] === null) continue;
    const text = CLIP_LINE[c.id] ?? hit.text;
    // No override: only a plain spoken line goes in as it is.
    if (text.length > 200 || /[#¶\[\]]|—|: '/.test(text)) continue;
    const types = list(hit.joke_types);
    const vec = DNA_TYPES.map(t => (types.includes(t) ? 1 : 0));
    if (!vec.some(Boolean)) continue;
    const id = clipJokeId(c);
    extras.push({
      id, text, slug: c.slug, show: nameOf[c.slug], vec,
      quot: hit.quotability, speaker: list(hit.characters)[0], ep: tag,
      etitle: ep?.title ? episodeTitle(c.slug, c.s, c.e, ep.title) : undefined, why: brief(hit.explanation),
    });
    clips[id] = { id: c.id, posted: c.posted, still };
  }
  return { clips, extras };
});

// ---- The blind test (/agree) ----


/**
 * Our TikToks for the blind test: which pool jokes have one, plus the TikTok'd
 * jokes the pool lacks (TV from the episode files, films from the film files),
 * so most rounds can end with a clip to watch. Scores are the same impact
 * scores the rest of the pool uses.
 */
export const getAgreeClips = cache(async (pool: AgreeJoke[]): Promise<{ clips: Record<number, DnaClip>; extras: AgreeJoke[] }> => {
  const { getMovieGameJokes, filmTime } = await import('./movies');
  const { getAllShows } = await import('./data');
  const showName: Record<string, string> = Object.fromEntries((await getAllShows()).map(s => [s.slug, s.name]));
  const film = await getMovieGameJokes();
  const clips: Record<number, DnaClip> = {};
  const extras: AgreeJoke[] = [];
  let nextId = 200_000;

  for (const c of JOKE_CLIPS) {
    const tv = c.s != null && c.e != null;
    const have = pool.filter(j => j.slug === c.slug && (tv ? j.se === c.s && j.ep === c.e : j.se === 0) && plain(j.t).includes(c.say));
    if (have.length) { clips[have[0].id] = { id: c.id, posted: c.posted }; continue; }
    if (tv) {
      if (CLIP_LINE[c.id] === null || !showName[c.slug]) continue;
      const ep = episode(c.slug, c.s!, c.e!);
      const hit = (ep?.jokes ?? [])
        .filter(j => j.text && plain(j.text).includes(c.say))
        .sort((a, b) => ((b.craft_total ?? 0) + (b.impact_score ?? 0)) - ((a.craft_total ?? 0) + (a.impact_score ?? 0)))[0];
      if (!hit?.text || hit.impact_score == null) continue;
      const text = CLIP_LINE[c.id] ?? hit.text;
      if (text.length > 200 || /[#¶\[\]]|—|: '/.test(text)) continue;
      const id = nextId++;
      extras.push({
        id, t: text, s: hit.impact_score, c: hit.craft_total ?? null, q: hit.quotability ?? null,
        who: list(hit.characters)[0] ?? showName[c.slug], show: showName[c.slug], slug: c.slug, se: c.s!, ep: c.e!,
        et: ep?.title ? episodeTitle(c.slug, c.s!, c.e!, ep.title) : '', jt: list(hit.joke_types)[0] ?? null,
      });
      clips[id] = { id: c.id, posted: c.posted };
    } else {
      const hit = film.filter(j => j.slug === c.slug && !j.explicit && plain(j.text).includes(c.say)).sort((a, b) => b.score - a.score)[0];
      if (!hit) continue;
      const id = nextId++;
      extras.push({
        id, t: hit.text, s: hit.impact, c: hit.craft, q: hit.quot, who: hit.who,
        show: `${hit.movie} (${hit.year})`, slug: hit.slug, se: 0, ep: 0, et: filmTime(hit.t), jt: hit.type,
      });
      clips[id] = { id: c.id, posted: c.posted };
    }
  }
  return { clips, extras };
});
