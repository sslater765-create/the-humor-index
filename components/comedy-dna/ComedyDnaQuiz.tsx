'use client';

// The Comedy DNA page: a run of "which joke is funnier" face-offs, then results.
// The page opens on a live face-off. There is no start screen: the first tap is
// pick one. Results live in DnaResults.tsx.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { trackEvent } from '@/lib/analytics';
import {
  ARCHES, EMBLEMS, showStyle, tileText, rankArchetypes, nextPair, isEdgy,
  type QuizData, type QuizJoke, type ShowFingerprint,
} from '@/lib/comedyDna';
import { MemeScene } from './MemeScene';
import { MIN_PICKS, useDna } from './DnaProvider';
import DnaResults, { type ResultPayload } from './DnaResults';
import WatchClip from '@/components/ui/WatchClip';
import type { DnaClip } from '@/lib/dnaClips';
import type { Clip } from '@/lib/clips';
import { SITE_URL } from '@/lib/site';

const N_BASE = 10, N_MAX = 30, N_STEP = 10;
/** How long the "why it lands" note holds before the next pair. A tap skips it. */
const REVEAL_MS = 2200;

interface Pair { a: QuizJoke; b: QuizJoke }
interface Pick extends Pair { winner: 'a' | 'b' | null }

/** The stored note is cut mid-sentence with an ellipsis; show whole sentences only. */
function wholeSentences(why?: string): string {
  if (!why) return '';
  const t = why.trim();
  if (!/…$|\.\.\.$/.test(t)) return t;
  const cut = t.replace(/(…|\.\.\.)$/, '');
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  return end > 30 ? cut.slice(0, end + 1) : t;
}

function decodeChallenge(s: string): ResultPayload | null {
  try { return JSON.parse(decodeURIComponent(escape(atob(s)))) as ResultPayload; } catch { return null; }
}

/** Share of rounds that try for two jokes we have a TikTok of, while unseen ones last. */
const CLIP_ROUNDS = 0.75;

export default function ComedyDnaQuiz({ quiz, fingerprints, posters = {}, backdrops = {}, clips = {}, extras = [], titleClips = {} }: {
  quiz: QuizData; fingerprints: ShowFingerprint[]; posters?: Record<string, string>; backdrops?: Record<string, string>;
  /** Jokes we have a TikTok of, by joke id. */
  clips?: Record<number, DnaClip>;
  /** TikTok'd jokes that are not in the curated pool. They join the face-offs. */
  extras?: QuizJoke[];
  /** One TikTok per show or film, by slug. */
  titleClips?: Record<string, Clip>;
}) {
  // Shared taste profile (site-wide). Every pick here also feeds the match % on
  // show pages and the leaderboard, and picks made there count here.
  const dna = useDna();
  const dnaRef = useRef(dna);
  dnaRef.current = dna;

  const [screen, setScreen] = useState<'play' | 'extend' | 'results'>('play');
  const [cleanMode, setCleanMode] = useState(false);
  const [pairs, setPairs] = useState<Pair[]>([]);
  const [totalRounds, setTotalRounds] = useState(N_BASE);
  const [cur, setCur] = useState(0);
  const [picks, setPicks] = useState<Pick[]>([]);
  const [revealing, setRevealing] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [challenger, setChallenger] = useState<ResultPayload | null>(null);
  /** Picks the visitor already had when this page opened (a returning player). */
  const [priorPicks, setPriorPicks] = useState<number | null>(null);
  const revealTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shareTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pairsRef = useRef<Pair[]>([]);
  const sessionIds = useRef(new Set<number>());
  const hardRef = useRef(false);
  const cleanRef = useRef(false);
  const startedRef = useRef(false);

  const totalPicks = dna?.profile.picks ?? 0;

  // Face-offs are made one at a time from the live profile: early rounds spread
  // across shows, later rounds pit the current top contenders against each other.
  // Jokes with a TikTok are dealt first, two at a time, so both cards can play.
  const gamePool = useMemo(() => [...quiz.pool, ...extras], [quiz.pool, extras]);
  const firstDeal = useRef(true);
  const makePair = useCallback((): Pair | null => {
    const d = dnaRef.current; if (!d) return null;
    const opts = { clean: cleanRef.current, hard: hardRef.current, exclude: sessionIds.current };
    let p: [QuizJoke, QuizJoke] | null = null;
    if (firstDeal.current || Math.random() < CLIP_ROUNDS) {
      const seen = new Set(d.profile.seen);
      p = nextPair(gamePool.filter(j => clips[j.id] && !seen.has(j.id)), d.profile, d.matches, opts);
    }
    firstDeal.current = false;
    if (!p) p = nextPair(gamePool, d.profile, d.matches, opts);
    if (!p) return null;
    sessionIds.current.add(p[0].id); sessionIds.current.add(p[1].id);
    return { a: p[0], b: p[1] };
  }, [gamePool, clips]);

  const clearReveal = useCallback(() => {
    if (revealTimer.current) { clearTimeout(revealTimer.current); revealTimer.current = null; }
    setRevealing(false);
  }, []);

  const startWith = useCallback((rounds: number, hard: boolean) => {
    hardRef.current = hard; sessionIds.current = new Set(); startedRef.current = false;
    clearReveal();
    const first = makePair(); if (!first) return;
    pairsRef.current = [first]; setPairs([first]);
    setTotalRounds(rounds); setCur(0); setPicks([]);
    setScreen('play');
    if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
  }, [makePair, clearReveal]);

  // First pair: dealt once the saved profile has been read, so a returning
  // player gets jokes they haven't seen. The pair is random, so it is dealt in
  // the browser only (the server renders the two empty card frames).
  const dealt = useRef(false);
  useEffect(() => {
    if (dealt.current || !dna?.ready) return;
    dealt.current = true;
    setPriorPicks(dna.profile.picks);
    const hash = window.location.hash;
    const m = hash.match(/c=([^&]+)/);
    if (m) { const c = decodeChallenge(m[1]); if (c) setChallenger(c); }
    const first = makePair();
    if (first) { pairsRef.current = [first]; setPairs([first]); }
    // Coming back from a show page to results: reopen them.
    if (hash === '#results' && dna.profile.picks >= MIN_PICKS) setScreen('results');
  }, [dna?.ready, dna?.profile.picks, makePair]);

  const openResults = useCallback(() => {
    clearReveal();
    setScreen('results');
    try { window.history.replaceState(null, '', '#results'); } catch { /* ignore */ }
    window.scrollTo({ top: 0 });
  }, [clearReveal]);

  const topRef = useRef<HTMLDivElement>(null);
  const toTop = useCallback(() => {
    const el = topRef.current; if (!el) return;
    if (el.getBoundingClientRect().top < 0) window.scrollTo({ top: 0 });
  }, []);

  const advance = useCallback((nextCur: number) => {
    clearReveal();
    toTop();
    if (nextCur >= totalRounds) {
      if (totalRounds < N_MAX) { setScreen('extend'); window.scrollTo({ top: 0 }); trackEvent('cdna_reach_extend'); }
      else openResults();
      return;
    }
    if (!pairsRef.current[nextCur]) {
      const np = makePair();
      if (!np) { openResults(); return; }
      pairsRef.current = [...pairsRef.current, np];
      setPairs(pairsRef.current);
    }
    setCur(nextCur);
  }, [totalRounds, makePair, clearReveal, openResults, toTop]);

  const choose = useCallback((side: 'a' | 'b') => {
    if (revealing) { advance(cur + 1); return; } // a tap during the reveal moves on
    const R = pairs[cur]; if (!R) return;
    const w = side === 'a' ? R.a : R.b, l = side === 'a' ? R.b : R.a;
    if (!startedRef.current) {
      startedRef.current = true;
      trackEvent('cdna_start', { clean: cleanRef.current, hard: hardRef.current, rounds: totalRounds, prior_picks: dnaRef.current?.profile.picks ?? 0 });
    }
    setPicks(prev => { const next = [...prev]; next[cur] = { ...R, winner: side }; return next; });
    dna?.record(w, l);
    trackEvent('cdna_pick', { round: cur + 1, winner: w.slug });
    setRevealing(true);
    revealTimer.current = setTimeout(() => advance(cur + 1), REVEAL_MS);
  }, [pairs, cur, revealing, advance, dna, totalRounds]);

  // Skip deals a different pair in the same round, so ten rounds are ten picks.
  const skip = useCallback(() => {
    if (revealing) { advance(cur + 1); return; }
    const np = makePair(); if (!np) return;
    const next = [...pairsRef.current]; next[cur] = np;
    pairsRef.current = next; setPairs(next);
    trackEvent('cdna_skip', { round: cur + 1 });
  }, [revealing, advance, cur, makePair]);

  const back = useCallback(() => {
    clearReveal();
    if (cur === 0) return;
    const prev = picks[cur - 1];
    if (prev?.winner) {
      const w = prev.winner === 'a' ? prev.a : prev.b, l = prev.winner === 'a' ? prev.b : prev.a;
      dna?.undo(w, l);
    }
    setPicks(p => p.slice(0, cur - 1));
    setCur(cur - 1);
  }, [cur, picks, dna, clearReveal]);

  // "Keep it clean" takes effect at once: swap the pair on screen if it is edgy.
  const toggleClean = useCallback((on: boolean) => {
    cleanRef.current = on; setCleanMode(on);
    trackEvent('cdna_clean', { on });
    const R = pairsRef.current[cur];
    if (on && R && !revealing && (isEdgy(R.a) || isEdgy(R.b))) {
      const np = makePair();
      if (np) { const next = [...pairsRef.current]; next[cur] = np; pairsRef.current = next; setPairs(next); }
    }
  }, [cur, revealing, makePair]);

  useEffect(() => () => {
    if (revealTimer.current) clearTimeout(revealTimer.current);
    if (shareTimer.current) clearTimeout(shareTimer.current);
  }, []);

  const shareThisPick = useCallback((winner: QuizJoke, loser: QuizJoke) => {
    const trim = (s: string, n = 90) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
    const txt = `I picked "${trim(winner.text)}" over "${trim(loser.text)}". Which would you pick? ${SITE_URL}/comedy-dna`;
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (revealTimer.current) { clearTimeout(revealTimer.current); revealTimer.current = null; } // don't move on mid-share
    if (nav?.share) {
      nav.share({ text: txt, url: `${SITE_URL}/comedy-dna` }).catch(() => { /* dismissed */ });
    } else if (nav?.clipboard?.writeText) {
      nav.clipboard.writeText(txt).then(() => {
        setShareCopied(true);
        if (shareTimer.current) clearTimeout(shareTimer.current);
        shareTimer.current = setTimeout(() => setShareCopied(false), 1900);
      }).catch(() => { /* clipboard denied */ });
    }
    trackEvent('cdna_share_pick', { round: cur + 1, winner: winner.slug });
  }, [cur]);

  // Keyboard: 1 / 2 or the arrows to pick, Backspace to go back.
  useEffect(() => {
    if (screen !== 'play') return;
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.querySelector('dialog[open]')) return; // a clip is playing
      if (revealing) {
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight' || e.key === '1' || e.key === '2') { e.preventDefault(); advance(cur + 1); }
        return;
      }
      if (e.key === '1' || e.key === 'ArrowLeft') choose('a');
      else if (e.key === '2' || e.key === 'ArrowRight') choose('b');
      else if (e.key === 'Backspace') { e.preventDefault(); back(); }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [screen, choose, back, revealing, cur, advance]);

  const btnPrimary = 'rounded-full bg-brand-gold text-brand-dark font-semibold px-5 py-3 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold';
  const btnLine = 'rounded-full border border-brand-border text-brand-text-primary font-semibold px-5 py-3 transition hover:border-brand-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold';

  const R = pairs[cur];
  const done = picks.filter(p => p?.winner).length; // picks made this run
  const fresh = done === 0 && !revealing;           // nothing tapped yet
  const returning = (priorPicks ?? 0) > 0;
  const lead = dna && totalPicks >= 3 ? rankArchetypes(dna.profile.pref, dna.weights)[0]?.arche : null;
  const winner = revealing && R ? (picks[cur]?.winner === 'a' ? R.a : R.b) : null;
  const loser = revealing && R ? (picks[cur]?.winner === 'a' ? R.b : R.a) : null;
  // Both or neither: a play button on one card only would tip the pick.
  const bothClips = !!R && !!clips[R.a.id] && !!clips[R.b.id];
  const bothStills = bothClips && !!clips[R!.a.id].still && !!clips[R!.b.id].still;
  const holdReveal = () => { if (revealTimer.current) { clearTimeout(revealTimer.current); revealTimer.current = null; } };

  return (
    <div ref={topRef} className="text-brand-text-primary">
      {screen === 'play' && (
        <section aria-label="Joke face-off">
          <p className="text-[11px] uppercase tracking-[0.25em] text-brand-gold mb-2">Comedy DNA</p>
          <h1 className="font-serif italic text-[2rem] leading-[1.05] sm:text-5xl">Which joke is funnier?</h1>

          {/* One line under the heading. It changes with where the player is, and
              keeps its height so the cards below never jump. */}
          <div className="mt-2 min-h-[2.5rem] sm:min-h-[3rem] text-sm sm:text-base text-brand-text-secondary" aria-live="polite">
            {!fresh && lead ? (
              <p>{totalPicks} picks in. So far you lean <b className="font-semibold" style={{ color: EMBLEMS[lead.emblem].c }}>{lead.name}</b>.</p>
            ) : !fresh ? (
              <p>Keep going. Your type starts to show after three picks.</p>
            ) : challenger && ARCHES[challenger.archeIdx] ? (
              <p>A friend who is <b className="font-semibold text-brand-text-primary">{ARCHES[challenger.archeIdx].name}</b> sent you this. Tap the one that lands harder, and see how your tastes compare.</p>
            ) : returning && dna ? (
              <p>
                Welcome back: {priorPicks} {priorPicks === 1 ? 'pick' : 'picks'} so far
                {dna.hasProfile && dna.matches[0] ? <>, top match {dna.matches[0].name} <span className="font-mono text-brand-text-primary">{dna.matches[0].pct}%</span></> : null}.{' '}
                {dna.hasProfile
                  ? <button onClick={() => { trackEvent('cdna_results_return'); openResults(); }} className="font-semibold text-brand-gold underline-offset-2 hover:underline">See my results</button>
                  : <>Tap the one that lands harder.</>}
              </p>
            ) : (
              <p>Tap the one that lands harder. Ten picks gets you your comedy type<span className="hidden sm:inline">, plus the shows and films built for it</span>.</p>
            )}
          </div>

          <div className="mt-2 mb-2.5 sm:mt-3 sm:mb-3 flex items-center gap-3">
            <button onClick={back} disabled={cur === 0}
              className="text-sm font-semibold text-brand-text-secondary disabled:opacity-0 -ml-1 px-1 py-1 hover:text-brand-text-primary" aria-label="Back to the previous pair">&larr; Back</button>
            <div className="flex-1 h-1.5 rounded-full bg-brand-border overflow-hidden" aria-hidden>
              <div className="h-full w-full origin-left bg-brand-gold transition-transform duration-300 ease-out" style={{ transform: `scaleX(${(cur + (revealing ? 1 : 0)) / totalRounds})` }} />
            </div>
            <span className="font-mono text-sm tabular-nums text-brand-text-secondary whitespace-nowrap">{Math.min(cur + 1, totalRounds)} / {totalRounds}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            {(['a', 'b'] as const).map((side, idx) => {
              const j = R?.[side];
              if (!j) {
                // Frame shown for the instant before the first pair is dealt.
                return <div key={side} className="rounded-xl border border-brand-border bg-brand-surface h-[170px] sm:h-[330px] animate-pulse motion-reduce:animate-none" aria-hidden />;
              }
              const chosen = revealing && picks[cur]?.winner === side;
              const lost = revealing && !chosen;
              const st = showStyle(j.slug);
              return (
                <div key={`${cur}-${j.id}`} className="animate-rise-in flex">
                {/* The whole card picks. The pick button lies under the content, so
                    the clip's own play button can sit on top of it. */}
                <div className={`group relative w-full rounded-xl overflow-hidden flex flex-col bg-brand-surface border-[1.5px]
                    transition-ui duration-300 ease-out motion-reduce:transition-none
                    ${chosen ? 'border-brand-teal shadow-[0_0_0_2px_rgba(29,158,117,.25)]' : lost ? 'border-brand-border opacity-50' : 'border-brand-border hover:border-brand-gold active:scale-[0.99]'}`}>
                  <button onClick={() => choose(side)}
                    aria-label={revealing
                      ? `${chosen ? 'Your pick' : 'Not picked'}: ${j.text}. ${j.show ?? ''}${j.ep ? `, ${j.ep}` : ''}. Continue`
                      : `Option ${idx + 1}: "${j.text}"${j.speaker ? `, ${j.speaker}` : ''}, ${j.show ?? ''}`}
                    className="absolute inset-0 z-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-gold" />
                  {/* Art is a short strip on a phone so both jokes fit one screen. */}
                  <span className="relative block pointer-events-none">
                    {bothStills ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`https://image.tmdb.org/t/p/w500${clips[j.id].still}`} alt="" className={`block w-full h-[56px] sm:h-[190px] object-cover object-[center_30%] ${chosen ? '' : 'opacity-80'}`} />
                    ) : (
                      <MemeScene scene={j.scene} color={st.c} mono={st.m} props={j.props} jokeId={j.id} art={j.art} muted={!chosen}
                        className="block w-full h-[56px] sm:h-[190px] [&_img]:object-[center_22%] sm:[&_img]:object-top" />
                    )}
                    <span className="absolute top-2 left-2.5 inline-flex items-center px-2 h-[22px] rounded-md text-[11px] font-extrabold tracking-wide uppercase shadow-sm"
                      style={{ background: st.c, color: tileText(st.c) }}>{j.show}</span>
                    {chosen ? (
                      <span className="absolute top-2 right-2.5 inline-flex items-center gap-1 px-2 h-[22px] rounded-md bg-brand-teal text-white text-[11px] font-extrabold tracking-wide uppercase">
                        <svg width="10" height="10" viewBox="0 0 12 12" aria-hidden><path d="M1 6l3 3 7-7" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                        Your pick
                      </span>
                    ) : !revealing && !bothClips ? (
                      <span className="hidden sm:flex absolute top-2 right-2.5 w-[22px] h-[22px] rounded-md bg-black/55 border border-white/25 text-white text-xs font-mono items-center justify-center" aria-hidden>{idx + 1}</span>
                    ) : null}
                    {bothClips && !revealing && (
                      <span className="absolute z-10 pointer-events-auto right-2.5 bottom-2 sm:bottom-2.5">
                        <WatchClip variant="chip" clip={clips[j.id]} name={j.show ?? ''} spot="dna-card" className="bg-black/75 backdrop-blur-sm" />
                      </span>
                    )}
                  </span>
                  <span className="relative pointer-events-none flex flex-1 flex-col gap-2 px-4 py-3 sm:px-5 sm:py-4 min-h-[112px] sm:min-h-[140px]">
                    <span className="text-[15px] sm:text-[16.5px] font-semibold leading-snug">
                      <span className="text-brand-gold">&ldquo;</span>{j.text}<span className="text-brand-gold">&rdquo;</span>
                    </span>
                    <span className="mt-auto text-xs text-brand-text-muted">
                      {[j.speaker, revealing ? j.ep : null, revealing && j.etitle ? `“${j.etitle}”` : null].filter(Boolean).join(' · ')}
                    </span>
                    {chosen && wholeSentences(j.why) && (
                      <span className="sm:hidden border-t border-brand-border pt-2 text-[13px] text-brand-text-secondary leading-relaxed line-clamp-4">
                        <span className="text-brand-teal font-semibold">Why it lands. </span>{wholeSentences(j.why)}
                      </span>
                    )}
                  </span>
                </div>
                </div>
              );
            })}
          </div>

          {/* Under the cards. Voting: skip and the clean switch. After a pick:
              why it lands, share, next. Fixed minimum height, so nothing shifts. */}
          <div className="mt-3 min-h-[5.5rem]">
            {!revealing ? (
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <button onClick={skip} disabled={!R}
                  className="text-sm text-brand-text-secondary hover:text-brand-text-primary border border-brand-border hover:border-brand-text-muted rounded-full px-3.5 py-1.5 transition">
                  Too close to call: swap this pair
                </button>
                <label className="inline-flex items-center gap-2.5 cursor-pointer text-sm text-brand-text-secondary select-none">
                  <input type="checkbox" className="peer sr-only" checked={cleanMode} onChange={e => toggleClean(e.target.checked)} />
                  <span className="w-9 h-5 rounded-full bg-brand-border relative transition peer-checked:bg-brand-teal peer-focus-visible:ring-2 peer-focus-visible:ring-brand-gold after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-4 after:h-4 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-4" />
                  Keep it clean
                </label>
                <p className="hidden sm:block w-full text-xs text-brand-text-muted" aria-hidden>Press 1 or 2, or the arrow keys. No sign-up; your picks stay on this device.</p>
              </div>
            ) : winner && loser ? (
              <div className="animate-rise-in">
                {wholeSentences(winner.why) && (
                  <p className="hidden sm:block text-sm text-brand-text-secondary leading-relaxed line-clamp-3">
                    <span className="text-brand-teal font-semibold">Why it lands. </span>{wholeSentences(winner.why)}
                  </p>
                )}
                <div className="mt-2.5 flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2" onClickCapture={holdReveal}>
                    {clips[winner.id] && <WatchClip variant="chip" clip={clips[winner.id]} name={winner.show ?? ''} spot="dna-reveal" />}
                  <button type="button" onClick={() => shareThisPick(winner, loser)}
                    className="text-sm text-brand-text-secondary hover:text-brand-text-primary border border-brand-border hover:border-brand-text-muted rounded-full px-3.5 py-1.5 transition">
                    {shareCopied ? 'Copied' : <><span className="sm:hidden">Share</span><span className="hidden sm:inline">Share this matchup</span></>}
                  </button>
                  </span>
                  <button type="button" onClick={() => advance(cur + 1)}
                    className="text-sm font-semibold text-brand-text-primary border border-brand-border hover:border-brand-gold rounded-full px-4 py-1.5 transition">
                    {cur + 1 >= totalRounds ? 'Finish' : 'Next pair'} &rarr;
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </section>
      )}

      {screen === 'extend' && (() => {
        const nextTotal = Math.min(N_MAX, totalRounds + N_STEP);
        const more = nextTotal - totalRounds;
        return (
          <section className="rounded-xl border border-brand-border bg-brand-card text-center px-6 py-10 animate-rise-in">
            <p className="text-[11px] uppercase tracking-[0.25em] text-brand-gold mb-2">{totalRounds} picks in</p>
            <h1 className="font-serif italic text-3xl sm:text-4xl mb-2">Your read is ready</h1>
            <p className="text-brand-text-secondary max-w-md mx-auto mb-6">
              That is enough to name your type.{more > 0 ? <> {more} more picks sharpen the show and film matches.</> : null}
            </p>
            <div className="flex gap-3 justify-center flex-wrap">
              <button className={btnPrimary} onClick={openResults}>See my results</button>
              {more > 0 && (
                <button className={btnLine} onClick={() => { setTotalRounds(nextTotal); setScreen('play'); advanceAfterExtend(); }}>
                  {more} more picks
                </button>
              )}
            </div>
          </section>
        );
      })()}

      {screen === 'results' && dna && (
        <DnaResults
          quiz={quiz}
          fingerprints={fingerprints}
          posters={posters}
          backdrops={backdrops}
          clips={clips}
          extras={extras}
          titleClips={titleClips}
          cleanMode={cleanMode}
          challenger={challenger}
          onReplay={(hard) => { trackEvent('cdna_replay', { hard }); try { window.history.replaceState(null, '', window.location.pathname); } catch { /* ignore */ } startWith(N_BASE, hard); }}
          onReset={() => { dna.reset(); setPriorPicks(0); trackEvent('cdna_reset'); try { window.history.replaceState(null, '', window.location.pathname); } catch { /* ignore */ } startWith(N_BASE, false); }}
        />
      )}
    </div>
  );

  // After "more picks" the next pair has to exist before the play screen renders.
  function advanceAfterExtend() {
    if (!pairsRef.current[cur + 1]) {
      const np = makePair();
      if (np) { pairsRef.current = [...pairsRef.current, np]; setPairs(pairsRef.current); }
    }
    setCur(cur + 1);
  }
}
