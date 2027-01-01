'use client';

// Comedy DNA results: your type first, then a top five for TV and for films
// (the full list folds away), your four axes, jokes and episodes to try.
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { trackEvent } from '@/lib/analytics';
import {
  DNA_TYPES, ARCHES, AXES, EMBLEMS, emblemSVG, showStyle, tileText,
  rankArchetypes, whyText, dot, axisValue, wcos, readLevel, isEdgy, titleHref,
  type QuizData, type QuizJoke, type ShowFingerprint, type ShowMatch,
} from '@/lib/comedyDna';
import { useDna } from './DnaProvider';
import WatchClip from '@/components/ui/WatchClip';
import type { DnaClip } from '@/lib/dnaClips';
import type { Clip } from '@/lib/clips';

export interface ResultPayload { archeIdx: number; axes: number[]; shows: { name: string; slug: string; pct: number; href?: string }[]; }

const TOP_N = 5;
/** Below this many picks the matches are shown in order, without a percent: at ten picks the top few sit a point or two apart. */
export const PCT_PICKS = 20;
const POSTER = (p: string) => `https://image.tmdb.org/t/p/w154${p}`;

function Emblem({ i, size }: { i: number; size: number }) {
  return (
    <span aria-hidden
      className="inline-flex items-center justify-center rounded-full border-[2.5px] bg-brand-surface"
      style={{ borderColor: EMBLEMS[i].c, width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: emblemSVG(i, Math.round(size * 0.62)) }}
    />
  );
}
function Tile({ slug, size = 30 }: { slug: string; size?: number }) {
  const s = showStyle(slug);
  return (
    <span aria-hidden className="inline-flex items-center justify-center rounded-md font-black shrink-0"
      style={{ background: s.c, color: tileText(s.c), width: size, height: size, fontSize: size * 0.38 }}>{s.m}</span>
  );
}

export default function DnaResults({ quiz, fingerprints, posters, backdrops, clips, extras, titleClips, cleanMode, challenger, onReplay, onReset }: {
  quiz: QuizData; fingerprints: ShowFingerprint[]; posters: Record<string, string>; backdrops: Record<string, string>;
  clips: Record<number, DnaClip>; extras: QuizJoke[]; titleClips: Record<string, Clip>; cleanMode: boolean;
  challenger: ResultPayload | null; onReplay: (hard: boolean) => void; onReset: () => void;
}) {
  const dna = useDna();
  const EMPTY = useMemo(() => new Array(DNA_TYPES.length).fill(0) as number[], []);
  const normFps = useMemo(() => dna?.fps ?? [], [dna?.fps]);
  const meanFp = dna?.meanFp ?? EMPTY;
  const weights = dna?.weights ?? EMPTY;
  const baseline = dna?.baseline ?? EMPTY;
  const pref = dna?.profile.pref ?? EMPTY;
  const winCounts = dna?.profile.wins ?? EMPTY;
  const totalPicks = dna?.profile.picks ?? 0;
  const seenList = dna?.profile.seen;
  const matches = dna?.matches;

  const [revealed, setRevealed] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [emailDone, setEmailDone] = useState(false);
  const [note, setNote] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [episodes, setEpisodes] = useState<{ slug: string; s: number; e: number; t: string; fp: number[] }[] | null>(null);
  const confettiRef = useRef<HTMLCanvasElement>(null);
  const cardRef = useRef<HTMLCanvasElement>(null);

  const result = useMemo(() => {
    const aRank = rankArchetypes(pref, weights);
    const best = aRank[0].arche, second = aRank[1].arche, margin = aRank[0].score - aRank[1].score;
    const conf = margin > 0.18 ? 'Strongly' : margin > 0.08 ? 'Clearly' : 'Leaning';
    const totT = winCounts.reduce((a, b) => a + b, 0) || 1;
    const frac = winCounts.map(c => c / totT);
    const axisVals = AXES.map(ax => {
      const ls = ax.l.reduce((s, t) => s + frac[DNA_TYPES.indexOf(t)], 0);
      const rs = ax.r.reduce((s, t) => s + frac[DNA_TYPES.indexOf(t)], 0);
      let pr = (ls + rs) > 0 ? rs / (ls + rs) : 0.5; pr = 0.5 + (pr - 0.5) * 1.5;
      pr = Math.max(0.06, Math.min(0.94, pr));
      const avg = normFps.length ? normFps.reduce((s, f) => s + axisValue(f.fp, ax), 0) / normFps.length : 0.5;
      return { ...ax, pr, avg };
    });
    // One comparison against the scored titles, on the player's most pronounced axis.
    let compare: { label: string; n: number; total: number } | null = null;
    if (normFps.length) {
      const ext = axisVals.reduce((b, a) => Math.abs(a.pr - 0.5) > Math.abs(b.pr - 0.5) ? a : b, axisVals[0]);
      const right = ext.pr >= 0.5;
      const sp = normFps.map(f => axisValue(f.fp, ext));
      const n = right ? sp.filter(p => p < ext.pr).length : sp.filter(p => p > ext.pr).length;
      compare = { label: (right ? ext.right : ext.left).toLowerCase(), n, total: normFps.length };
    }
    const all: ShowMatch[] = matches ?? [];
    const tv = all.filter(m => !m.href), films = all.filter(m => m.href);
    const seen = new Set(seenList ?? []);
    const cands = [...quiz.reco, ...[...quiz.pool, ...extras].filter(j => !seen.has(j.id))].filter(j => !cleanMode || !isEdgy(j));
    const ranked = cands.map(j => ({ j, s: dot(j.vec.map((v, d) => v - baseline[d]), pref) + (j.quot || 0) * 0.04 })).sort((a, b) => b.s - a.s);
    const sig: QuizJoke[] = []; const per: Record<string, number> = {};
    // Two with a TikTok to watch when there are any, then the best of the rest; one per show.
    for (const r of ranked) { if (sig.length >= 2) break; if (!clips[r.j.id] || per[r.j.slug]) continue; per[r.j.slug] = 1; sig.push(r.j); }
    for (const r of ranked) { if (sig.length >= 4) break; if (per[r.j.slug]) continue; per[r.j.slug] = 1; sig.push(r.j); }
    const payload: ResultPayload = { archeIdx: ARCHES.indexOf(best), axes: axisVals.map(a => +a.pr.toFixed(2)), shows: all.slice(0, 3).map(s => ({ name: s.name, slug: s.slug, pct: s.pct, href: s.href })) };
    return { best, second, margin, conf, axisVals, compare, all, tv, films, sig, payload };
  }, [pref, winCounts, weights, normFps, baseline, quiz.reco, quiz.pool, extras, clips, seenList, cleanMode, matches]);

  // Episode fingerprints load only here, so the game itself stays light.
  useEffect(() => {
    let on = true;
    fetch('/data/comedy-dna-episodes.json').then(r => r.ok ? r.json() : []).then(d => { if (on) setEpisodes(Array.isArray(d) ? d : []); }).catch(() => { if (on) setEpisodes([]); });
    return () => { on = false; };
  }, []);

  // Episodes whose joke mix best fits the player (two per show at most, five in all).
  const epRecs = useMemo(() => {
    if (!episodes || !episodes.length) return [];
    const base = DNA_TYPES.map((_, d) => episodes.reduce((s, ep) => s + (ep.fp[d] || 0), 0) / episodes.length);
    const nameOf: Record<string, string> = Object.fromEntries(fingerprints.map(f => [f.slug, f.name]));
    const scored = episodes.map(ep => ({ ep, s: wcos(pref, ep.fp.map((v, d) => v - base[d]), weights) })).sort((a, b) => b.s - a.s);
    const out: { slug: string; s: number; e: number; t: string; show: string }[] = [];
    const per: Record<string, number> = {};
    for (const r of scored) {
      const sl = r.ep.slug;
      if ((per[sl] || 0) >= 2) continue;
      per[sl] = (per[sl] || 0) + 1;
      out.push({ slug: sl, s: r.ep.s, e: r.ep.e, t: r.ep.t, show: nameOf[sl] || sl });
      if (out.length >= 5) break;
    }
    return out;
  }, [episodes, pref, weights, fingerprints]);

  // Once per visit to results: the analytics event, the bars, the confetti.
  const fired = useRef(false);
  useEffect(() => {
    if (!fired.current) {
      fired.current = true;
      trackEvent('cdna_complete', { archetype: result.best.name, picks: totalPicks, top_show: result.all[0]?.slug, clean: cleanMode });
    }
    const t = setTimeout(() => setRevealed(true), 60);
    const c = setTimeout(confetti, 240);
    return () => { clearTimeout(t); clearTimeout(c); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function confetti() {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const cv = confettiRef.current; if (!cv) return;
    const W = window.innerWidth, H = window.innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.style.display = 'block'; cv.width = W * dpr; cv.height = H * dpr;
    const x = cv.getContext('2d'); if (!x) return; x.scale(dpr, dpr);
    const cols = ['#E8B931', '#1D9E75', '#D85A30', '#7F77DD', '#378ADD', '#D4537E'];
    const P = Array.from({ length: 120 }, (_, i) => ({ x: W / 2 + (Math.random() - 0.5) * W * 0.55, y: -20 - Math.random() * 140, vx: (Math.random() - 0.5) * 7, vy: 2 + Math.random() * 4.5, s: 6 + Math.random() * 7, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.32, c: cols[i % cols.length] }));
    const start = performance.now();
    const frame = (t: number) => {
      x.clearRect(0, 0, W, H); let alive = false;
      for (const p of P) { p.vy += 0.06; p.x += p.vx; p.y += p.vy; p.r += p.vr; if (p.y < H + 20) alive = true; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.globalAlpha = Math.max(0, 1 - ((t - start) / 2200) * 0.8); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.62); x.restore(); }
      if (alive && t - start < 2200) requestAnimationFrame(frame); else cv.style.display = 'none';
    };
    requestAnimationFrame(frame);
  }

  // ---- share card (1080 square PNG) ----
  const loadImg = (src: string) => new Promise<HTMLImageElement | null>(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  function roundRect(x: CanvasRenderingContext2D, X: number, Y: number, W: number, H: number, r: number) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); }
  function wrap(ctx: CanvasRenderingContext2D, text: string, xx: number, yy: number, maxW: number, lh: number) { const words = text.split(' '); let line = '', y = yy; for (const w of words) { const test = line + w + ' '; if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line.trim(), xx, y); line = w + ' '; y += lh; } else line = test; } ctx.fillText(line.trim(), xx, y); }
  function fit(ctx: CanvasRenderingContext2D, text: string, maxW: number) { let t = text; while (t.length > 4 && ctx.measureText(t).width > maxW) t = t.slice(0, -2).trimEnd() + '…'; return t; }
  async function drawCard() {
    const cv = cardRef.current; if (!cv) return; const x = cv.getContext('2d'); if (!x) return;
    const A = ARCHES[result.payload.archeIdx];
    x.fillStyle = '#0F0F0F'; x.fillRect(0, 0, 1080, 1080);
    x.fillStyle = '#E8B931'; x.save(); x.translate(70, 80); x.rotate(Math.PI / 4); x.fillRect(0, 0, 26, 26); x.restore();
    x.fillStyle = '#F5F5F5'; x.font = '800 34px Inter, sans-serif'; x.fillText('THE HUMOR INDEX', 120, 102);
    const emb = await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(emblemSVG(A.emblem, 220)));
    const ex = 940, ey = 120, er = 78;
    x.beginPath(); x.arc(ex, ey, er, 0, Math.PI * 2); x.fillStyle = '#1A1A1A'; x.fill(); x.lineWidth = 5; x.strokeStyle = EMBLEMS[A.emblem].c; x.stroke();
    if (emb) x.drawImage(emb, ex - er * 0.72, ey - er * 0.72, er * 1.44, er * 1.44);
    x.fillStyle = '#E8B931'; x.font = '800 26px Inter, sans-serif'; x.fillText('MY COMEDY DNA', 70, 248);
    x.fillStyle = '#F5F5F5'; x.font = '900 86px Inter, sans-serif';
    wrap(x, A.name, 70, 348, 760, 92);
    x.fillStyle = '#E8B931'; x.font = '600 34px Inter, sans-serif'; x.fillText(A.tag, 70, 486);
    x.fillStyle = '#A0A0A0'; x.font = '800 24px Inter, sans-serif'; x.fillText('BUILT FOR MY TASTE', 70, 606);
    result.payload.shows.forEach((s, i) => {
      const y = 648 + i * 96, st = showStyle(s.slug);
      x.fillStyle = st.c; roundRect(x, 70, y, 64, 64, 14); x.fill();
      x.fillStyle = tileText(st.c); x.font = '900 26px Inter, sans-serif'; x.textAlign = 'center'; x.fillText(st.m, 102, y + 42); x.textAlign = 'left';
      const bx = 160, bw = 850;
      x.fillStyle = '#2D2D2D'; roundRect(x, bx, y + 6, bw, 52, 10); x.fill();
      if (showPct) { x.fillStyle = '#1D9E75'; roundRect(x, bx, y + 6, bw * (s.pct / 100), 52, 10); x.fill(); }
      x.fillStyle = '#F5F5F5'; x.font = '800 30px Inter, sans-serif'; x.fillText(fit(x, `${i + 1}. ${s.name}`, bw - 150), bx + 22, y + 44);
      if (showPct) { x.textAlign = 'right'; x.fillText(`${s.pct}%`, bx + bw - 20, y + 44); x.textAlign = 'left'; }
    });
    x.fillStyle = '#A0A0A0'; x.font = '600 26px Inter, sans-serif'; x.fillText("What's yours?  thehumorindex.com/comedy-dna", 70, 1014);
  }
  async function shareCard() {
    trackEvent('cdna_share'); await drawCard();
    cardRef.current?.toBlob(async (blob) => {
      if (!blob) return; const file = new File([blob], 'comedy-dna.png', { type: 'image/png' });
      const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
      if (nav.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: 'My Comedy DNA', text: `I'm ${ARCHES[result.payload.archeIdx].name} on The Humor Index. What's your comedy DNA?` }); return; } catch { /* fall through to download */ } }
      const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'comedy-dna.png'; a.click(); URL.revokeObjectURL(url);
      flash('Saved comedy-dna.png to your downloads.');
    }, 'image/png');
  }
  async function challenge() {
    trackEvent('cdna_share_link');
    const d = encodeURIComponent(JSON.stringify({
      a: result.payload.archeIdx, c: result.conf, x: result.payload.axes,
      s: result.payload.shows.map(s => [s.slug, s.name, s.pct]),
    }));
    const link = `${window.location.origin}/comedy-dna/p?d=${d}`;
    try { await navigator.clipboard.writeText(link); flash('Link copied. Send it to a friend.'); }
    catch { flash(link); }
  }
  function flash(msg: string) { setNote(msg); setTimeout(() => setNote(''), 4000); }

  async function submitEmail(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const input = (e.currentTarget.elements.namedItem('email') as HTMLInputElement);
    const v = input?.value.trim(); if (!v) return;
    trackEvent('cdna_email', { archetype: result.best.slug });
    try { await fetch('/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: v, archetype: result.best.slug, source: 'comedy-dna' }) }); } catch { /* non-blocking */ }
    setEmailDone(true);
  }

  const eyebrow = 'text-[11px] uppercase tracking-[0.25em] text-brand-gold';
  const h2 = 'font-serif italic text-2xl sm:text-3xl text-brand-text-primary';
  const btnPrimary = 'rounded-full bg-brand-gold text-brand-dark font-semibold px-5 py-3 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold';
  const btnLine = 'rounded-full border border-brand-border text-brand-text-primary font-semibold px-5 py-3 transition hover:border-brand-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold';
  const level = readLevel(totalPicks);
  const showPct = totalPicks >= PCT_PICKS;
  const an = (w: string) => (/^[aeiou]/i.test(w) ? 'an' : 'a');
  const top = result.all[0];

  const matchList = (title: string, rows: ShowMatch[], from: string) => (
    <div>
      <h3 className="text-base font-medium text-brand-text-primary mb-3">{title}</h3>
      <ol className="space-y-3">
        {rows.slice(0, TOP_N).map((s, i) => (
          <li key={s.slug} className="flex items-center gap-3">
            <span className="font-mono text-xs text-brand-text-muted w-3 shrink-0">{i + 1}</span>
            {/* A title with one of our TikToks: its poster plays the clip. */}
            {titleClips[s.slug]
              ? <WatchClip variant="poster" clip={titleClips[s.slug]} name={s.name} image={posters[s.slug]} spot={`dna-results-${from}`} />
              : posters[s.slug]
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={POSTER(posters[s.slug])} alt="" width={40} height={60} loading="lazy" className="w-10 h-[60px] rounded object-cover bg-brand-surface shrink-0" />
                : <Tile slug={s.slug} size={40} />}
            <Link href={titleHref(s)} onClick={() => trackEvent('cdna_show_click', { slug: s.slug, from })} className="group min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-3">
                <span className="truncate font-medium text-brand-text-primary group-hover:underline underline-offset-2">{s.name}</span>
                {showPct && <span className="font-mono text-sm tabular-nums text-brand-text-primary shrink-0">{s.pct}%</span>}
              </span>
              {showPct && (
                <span className="mt-1.5 block h-1.5 rounded-full bg-brand-border overflow-hidden" aria-hidden>
                  <span className="block h-full w-full origin-left rounded-full bg-brand-teal transition-transform duration-500 ease-out motion-reduce:transition-none"
                    style={{ transform: `scaleX(${revealed ? s.pct / 100 : 0})`, transitionDelay: `${i * 50}ms` }} />
                </span>
              )}
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );

  return (
    <section aria-label="Your Comedy DNA results">
      <canvas ref={confettiRef} aria-hidden className="fixed inset-0 w-full h-full pointer-events-none z-50 hidden" />
      <canvas ref={cardRef} width={1080} height={1080} aria-hidden className="hidden" />

      {challenger && ARCHES[challenger.archeIdx] && (
        <div className="rounded-xl border border-brand-border bg-brand-card px-5 py-4 mb-5 text-[15px]">
          <p className={`${eyebrow} mb-2`}>You and your friend</p>
          <p className="flex justify-between gap-4 border-b border-brand-border py-2"><span className="text-brand-text-secondary">Type</span><span className="font-medium text-right">{challenger.archeIdx === result.payload.archeIdx ? `Both ${result.best.name}` : `${result.best.name} vs ${ARCHES[challenger.archeIdx].name}`}</span></p>
          <p className="flex justify-between gap-4 py-2"><span className="text-brand-text-secondary">Taste match</span><span className="font-mono">{Math.round(100 * (1 - result.payload.axes.reduce((s, v, i) => s + Math.abs(v - (challenger.axes?.[i] ?? 0.5)), 0) / 4))}%</span></p>
        </div>
      )}

      {/* Your type */}
      <div className="rounded-xl border border-brand-border bg-brand-card text-center px-5 py-8 sm:px-8 sm:py-10">
        <p className={eyebrow}>Your Comedy DNA</p>
        <div className="mt-4 flex justify-center"><Emblem i={result.best.emblem} size={80} /></div>
        <h1 className="font-serif italic text-4xl sm:text-6xl leading-[1.05] mt-4">{result.best.name}</h1>
        <p className="text-lg text-brand-text-primary mt-2">{result.best.tag}</p>
        <p className="text-sm text-brand-text-muted mt-1">
          {result.conf === 'Leaning' ? 'A lean, not a lock' : `${result.conf} your type`}
          {result.margin <= 0.18 ? <>, with {an(result.second.name.replace(/^The /, ''))} {result.second.name.replace(/^The /, '')} streak</> : null}
        </p>
        <p className="max-w-xl mx-auto text-brand-text-secondary mt-4">{result.best.blurb}</p>
        <div className="flex gap-2.5 justify-center flex-wrap mt-6">
          <button className={btnPrimary} onClick={shareCard}>Share my card</button>
          <button className={btnLine} onClick={challenge}>Challenge a friend</button>
        </div>
        <p className="text-xs text-brand-text-muted mt-3 min-h-[1.25rem] break-all" aria-live="polite">
          {note || <span className="break-normal">{level.label} from {totalPicks} picks{level.next ? `. ${level.next - totalPicks} more sharpen it` : ''}.</span>}
        </p>
      </div>

      {/* Matches: a top five each for TV and films; the rest folds away. */}
      <div className="mt-10">
        <h2 className={h2}>Built for your taste</h2>
        {top && (
          <p className="text-brand-text-secondary mt-2 mb-6">
            {whyText(top, pref, weights, meanFp)}{' '}
            {showPct ? 'Your match now shows on every show and film page.' : `In order of fit. A percent for each comes at ${PCT_PICKS} picks; you have ${totalPicks}.`}
          </p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-8">
          {result.tv.length > 0 && matchList('TV', result.tv, 'tv')}
          {result.films.length > 0 && matchList('Films', result.films, 'films')}
        </div>
        {result.all.length > TOP_N * 2 && (
          <div className="mt-6">
            <button onClick={() => { setShowAll(v => !v); if (!showAll) trackEvent('cdna_results_all'); }} aria-expanded={showAll}
              className="text-sm font-semibold text-brand-text-primary border border-brand-border hover:border-brand-text-muted rounded-full px-4 py-2 transition">
              {showAll ? 'Hide the full list' : `All ${result.all.length} titles, ranked for you`}
            </button>
            {showAll && (
              <ol className="mt-4 columns-1 sm:columns-2 gap-x-10 text-sm animate-rise-in">
                {result.all.map((s, i) => (
                  <li key={s.slug} className="flex items-baseline gap-2.5 py-1 break-inside-avoid border-b border-brand-border/60">
                    <span className="font-mono text-xs text-brand-text-muted w-6 shrink-0 text-right">{i + 1}</span>
                    <Link href={titleHref(s)} onClick={() => trackEvent('cdna_show_click', { slug: s.slug, from: 'all' })} className="min-w-0 flex-1 truncate text-brand-text-primary hover:underline underline-offset-2">{s.name}</Link>
                    {showPct && <span className="font-mono tabular-nums text-brand-text-secondary shrink-0">{s.pct}%</span>}
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </div>

      {/* Axes */}
      <div className="mt-12">
        <h2 className={h2}>Your taste on four axes</h2>
        {result.compare && (
          <p className="text-brand-text-secondary mt-2">You lean more <span className="text-brand-text-primary font-medium">{result.compare.label}</span> than {result.compare.n} of the {result.compare.total} shows and films we&apos;ve scored.</p>
        )}
        <div className="mt-5 space-y-5">
          {result.axisVals.map(ax => {
            const leftOn = ax.pr < 0.5;
            return (
              <div key={ax.left}>
                <div className="flex justify-between text-sm mb-2"><span className={leftOn ? 'text-brand-text-primary font-medium' : 'text-brand-text-muted'}>{ax.left}</span><span className={!leftOn ? 'text-brand-text-primary font-medium' : 'text-brand-text-muted'}>{ax.right}</span></div>
                <div className="relative h-2 bg-brand-border rounded-full">
                  <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-0.5 h-4 bg-brand-text-muted" style={{ left: `${ax.avg * 100}%` }} title="Average scored title" />
                  <span className="absolute top-1/2 w-4 h-4 rounded-full bg-brand-text-primary -translate-x-1/2 -translate-y-1/2 transition-[left] duration-500 ease-out motion-reduce:transition-none" style={{ left: `${(revealed ? ax.pr : 0.5) * 100}%` }} />
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-xs text-brand-text-muted mt-3">Dot: you. Tick: the average scored title.</p>
      </div>

      {/* Jokes */}
      {result.sig.length > 0 && (
        <div className="mt-12">
          <h2 className={h2}>Jokes in your register</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-5">
            {result.sig.map(j => (
              <div key={j.id} className="rounded-xl border border-brand-border bg-brand-card px-5 py-4 flex flex-col gap-3">
                <span className="font-medium leading-snug"><span className="text-brand-gold">&ldquo;</span>{j.text}<span className="text-brand-gold">&rdquo;</span></span>
                <span className="mt-auto flex items-center justify-between gap-3">
                  <Link href={`/shows/${j.slug}/`} onClick={() => trackEvent('cdna_show_click', { slug: j.slug, from: 'signature' })}
                    className="flex min-w-0 items-center gap-2 text-xs text-brand-text-muted hover:text-brand-text-primary">
                    <Tile slug={j.slug} size={20} /><span className="truncate">{[j.speaker, j.show].filter(Boolean).join(' · ')}</span>
                  </Link>
                  {clips[j.id] && <WatchClip variant="chip" clip={clips[j.id]} name={j.show ?? ''} spot="dna-results-joke" className="shrink-0" />}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Episodes */}
      {epRecs.length > 0 && (
        <div className="mt-12">
          <h2 className={h2}>Episodes to start with</h2>
          <p className="text-brand-text-secondary mt-2 mb-4">The episodes whose joke mix sits closest to your picks.</p>
          <div className="rounded-xl border border-brand-border bg-brand-card divide-y divide-brand-border">
            {epRecs.map(ep => (
              <Link key={`${ep.slug}-${ep.s}-${ep.e}`} href={`/shows/${ep.slug}/${ep.s}/${ep.e}/`}
                onClick={() => trackEvent('cdna_ep_click', { slug: ep.slug, s: ep.s, e: ep.e })}
                className="flex items-center gap-3.5 px-4 sm:px-5 py-3 hover:bg-brand-surface transition first:rounded-t-xl last:rounded-b-xl">
                <Tile slug={ep.slug} />
                <span className="flex-1 min-w-0"><span className="font-medium text-brand-text-primary block truncate">{ep.t}</span><span className="text-xs text-brand-text-muted">{ep.show} · S{ep.s} E{ep.e}</span></span>
                <span className="text-brand-text-muted shrink-0" aria-hidden>&rarr;</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* One next step, then the email line. */}
      <div className="mt-12">
        {top && (
          <>
            <h2 className={h2}>Start with {top.name}</h2>
            <p className="text-brand-text-secondary mt-2 mb-5">
              {showPct ? <>Your closest match, at <span className="font-mono text-brand-text-primary">{top.pct}%</span>.</> : <>Your closest match of the {result.all.length} shows and films we&apos;ve scored.</>}
            </p>
            {titleClips[top.slug] && (
              <WatchClip clip={titleClips[top.slug]} name={top.name} image={backdrops[top.slug]} spot="dna-results-top" className="mb-5" />
            )}
            <Link className={`${btnPrimary} inline-block`} href={titleHref(top)} onClick={() => trackEvent('cdna_show_click', { slug: top.slug, from: 'cta' })}>See {top.name}</Link>
          </>
        )}
        <div className="mt-8 pt-6 border-t border-brand-border">
          {emailDone ? (
            <p className="text-brand-teal font-medium" role="status">You&apos;re on the list.</p>
          ) : (
            <form className="flex flex-col sm:flex-row gap-2 max-w-lg" onSubmit={submitEmail}>
              <input name="email" type="email" required placeholder="you@email.com" aria-label="Email address"
                className="flex-1 px-4 py-3 rounded-full bg-brand-surface border border-brand-border text-brand-text-primary placeholder:text-brand-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold" />
              <button className={`${btnLine} whitespace-nowrap`} type="submit">Send me new matches</button>
            </form>
          )}
          <p className="text-xs text-brand-text-muted mt-2.5">One email a week when new shows and films are scored. No spam.</p>
        </div>
      </div>

      {/* Replay */}
      <div className="mt-10 text-center">
        <div className="flex gap-2.5 justify-center flex-wrap">
          <button className={btnLine} onClick={() => onReplay(true)}>10 more, hard mode</button>
          <button className={btnLine} onClick={() => onReplay(false)}>10 more, normal</button>
        </div>
        <p className="text-sm text-brand-text-muted mt-4">
          Hard mode pairs jokes of the same kind, so each pick is a closer call.
        </p>
        <p className="text-sm text-brand-text-muted mt-3">
          <Link href="/request/" className="text-brand-text-secondary underline underline-offset-2 hover:text-brand-text-primary">Vote on what we score next</Link>
          {' · '}
          {confirmReset ? (
            <span role="status">
              Clear your picks and matches?{' '}
              <button className="text-brand-red font-semibold underline underline-offset-2" onClick={() => { setConfirmReset(false); onReset(); }}>Yes, clear them</button>{' '}
              <button className="underline underline-offset-2 hover:text-brand-text-primary" onClick={() => setConfirmReset(false)}>Keep them</button>
            </span>
          ) : (
            <button className="underline underline-offset-2 hover:text-brand-text-primary" onClick={() => setConfirmReset(true)}>Reset my DNA</button>
          )}
        </p>
        <p className="mt-5 text-xs text-brand-text-muted leading-relaxed max-w-2xl mx-auto">
          Built from all {totalPicks} of your picks on the site. The face-offs draw on {quiz.pool.length + extras.length} jokes from {new Set([...quiz.pool, ...extras].map(j => j.slug)).size} shows; matches cover all {normFps.length} scored shows and films.
          A match blends how closely a title&apos;s mix of joke types fits the jokes you pick with how its own jokes did in your face-offs, and it stays near 50% until there are enough picks to say more.
          For fun, not an assessment. Jokes are short quotations from their series, shown for commentary and criticism.
        </p>
      </div>
    </section>
  );
}
