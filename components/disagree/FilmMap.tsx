'use client';
import { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { trackEvent } from '@/lib/analytics';

export interface MapFilm { slug: string; name: string; year: number; poster: string | null; hi: number; imdb: number; rank: number; place: string; gap: number }

/** Every film, IMDb rating across and Humor Index up. Point at one, or look it up. */
export default function FilmMap({ films, initial }: { films: MapFilm[]; initial: string }) {
  const [sel, setSel] = useState(initial);
  const box = useRef<HTMLDivElement>(null);
  const scale = useMemo(() => {
    const xs = films.map(f => f.imdb), ys = films.map(f => f.hi);
    const x0 = Math.floor(Math.min(...xs) * 2) / 2 - 0.15, x1 = Math.max(...xs) + 0.15;
    const y0 = Math.floor(Math.min(...ys) / 5) * 5, y1 = 100.5;
    const ticks = (a: number, b: number, step: number) => { const t = []; for (let v = Math.ceil(a / step) * step; v <= b + 1e-9; v += step) t.push(v); return t; };
    return { x: (v: number) => ((v - x0) / (x1 - x0)) * 100, y: (v: number) => (1 - (v - y0) / (y1 - y0)) * 100, xt: ticks(x0, x1, 0.5), yt: ticks(y0, y1, 5) };
  }, [films]);
  const cut = 20; // places apart before a film counts as a disagreement
  const names = useMemo(() => {
    // Label the biggest misses, skipping any that would print over a kept
    // label or another dot. Text is a bigger share of the plot on a phone, so
    // each width gets its own pass.
    const pass = (perChar: number, lineH: number, most: number) => {
      const kept: { slug: string; y: number; a: number; b: number }[] = [];
      for (const f of [...films].sort((p, q) => Math.abs(q.gap) - Math.abs(p.gap)).slice(0, 26)) {
        const x = scale.x(f.imdb), y = scale.y(f.hi), left = x > 70, w = f.name.length * perChar + 2;
        const a = left ? x - w : x + 0.8, b = left ? x - 0.8 : x + w;
        if (a < 0 || b > 100) continue;
        if (kept.some(k => Math.abs(k.y - y) < lineH && a < k.b && b > k.a)) continue;
        if (films.some(z => z.slug !== f.slug && Math.abs(scale.y(z.hi) - y) < lineH / 2 && scale.x(z.imdb) > a && scale.x(z.imdb) < b)) continue;
        kept.push({ slug: f.slug, y, a, b });
        if (kept.length >= most) break;
      }
      return new Set(kept.map(k => k.slug));
    };
    return { wide: pass(0.95, 4, 16), phone: pass(2.2, 5.5, 6) };
  }, [films, scale]);

  const near = (e: React.PointerEvent) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    let best = '', d = Infinity;
    for (const f of films) {
      const dx = (scale.x(f.imdb) / 100) * r.width - (e.clientX - r.left), dy = (scale.y(f.hi) / 100) * r.height - (e.clientY - r.top);
      if (dx * dx + dy * dy < d) { d = dx * dx + dy * dy; best = f.slug; }
    }
    if (best && d < 44 * 44) setSel(best);
  };
  const s = films.find(f => f.slug === sel) ?? films[0];
  const g = Math.round(Math.abs(s.gap));

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_250px] lg:gap-8">
      <div>
        <div className="relative pl-9 pb-10">
          <div ref={box} onPointerMove={e => e.pointerType === 'mouse' && near(e)} onPointerDown={near}
            className="relative h-[400px] sm:h-[520px] cursor-crosshair border-b border-l border-brand-border">
            {scale.yt.map(t => (
              <span key={t} className="absolute inset-x-0 border-t border-brand-border/60" style={{ top: `${scale.y(t)}%` }}>
                <span className="absolute -left-9 w-7 -translate-y-1/2 text-right font-mono text-[11px] text-brand-text-muted">{t}</span>
              </span>
            ))}
            {scale.xt.map(t => (
              <span key={t} className="absolute top-full mt-2 -translate-x-1/2 font-mono text-[11px] text-brand-text-muted" style={{ left: `${scale.x(t)}%` }}>{t.toFixed(1)}</span>
            ))}
            {films.map(f => {
              const on = f.slug === s.slug;
              const tone = f.gap >= cut ? 'bg-brand-gold' : f.gap <= -cut ? 'bg-brand-text-primary' : 'bg-[#666]';
              const w = names.wide.has(f.slug), m = names.phone.has(f.slug);
              return (
                <span key={f.slug} className="absolute" style={{ left: `${scale.x(f.imdb)}%`, top: `${scale.y(f.hi)}%`, zIndex: on ? 5 : w || m ? 2 : 1 }}>
                  <span className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform ${tone} ${on ? 'h-4 w-4 ring-2 ring-brand-text-primary ring-offset-2 ring-offset-brand-dark' : 'h-2.5 w-2.5'}`} />
                  {(on || w || m) && (
                    <span className={`pointer-events-none absolute whitespace-nowrap text-xs ${on
                      ? `bottom-3 rounded bg-brand-dark/90 px-1.5 py-0.5 font-medium text-brand-text-primary ${scale.x(f.imdb) > 70 ? '-right-3' : '-left-3'}`
                      : `-translate-y-1/2 text-brand-text-secondary ${scale.x(f.imdb) > 70 ? 'right-3.5' : 'left-3.5'} ${m ? 'block' : 'hidden'} ${w ? 'sm:block' : 'sm:hidden'}`}`}>{f.name}</span>
                  )}
                </span>
              );
            })}
            <span className="absolute left-3 top-2 text-xs text-brand-gold pointer-events-none">Funnier than its rating</span>
            <span className="absolute bottom-2 right-3 text-xs text-brand-text-primary pointer-events-none">Loved for more than the jokes</span>
          </div>
          <p className="absolute bottom-0 right-0 text-xs text-brand-text-muted">IMDb rating →</p>
          <p className="absolute bottom-0 left-9 text-xs text-brand-text-muted">↑ Humor Index</p>
        </div>
      </div>

      <div className="lg:pt-2">
        <label htmlFor="film-pick" className="block text-sm text-brand-text-secondary mb-2">Look up a movie</label>
        <select id="film-pick" value={s.slug} onChange={e => { setSel(e.target.value); trackEvent('imdb_map_lookup', { film: e.target.value }); }}
          className="w-full rounded-lg border border-brand-border bg-brand-card px-3 py-2.5 text-base sm:text-sm text-brand-text-primary focus:border-brand-gold focus:outline-none">
          {[...films].sort((a, b) => a.name.localeCompare(b.name)).map(f => <option key={f.slug} value={f.slug}>{f.name} ({f.year})</option>)}
        </select>
        <div className="mt-5 flex gap-4 lg:block" aria-live="polite">
          <span className="relative block w-24 lg:w-full lg:max-w-[180px] aspect-[2/3] shrink-0 self-start overflow-hidden rounded-lg border border-brand-border bg-brand-card">
            {s.poster && <Image key={s.slug} src={`https://image.tmdb.org/t/p/w342${s.poster}`} alt={`${s.name} poster`} fill sizes="180px" className="object-cover" />}
          </span>
          <div className="lg:mt-4">
            <p className="text-lg leading-tight text-brand-text-primary">{s.name}</p>
            <p className="mt-2 font-mono text-sm text-brand-gold">#{s.rank} on jokes <span className="text-brand-text-muted">{s.hi.toFixed(1)}</span></p>
            <p className="font-mono text-sm text-brand-text-primary">{s.place} on IMDb <span className="text-brand-text-muted">{s.imdb.toFixed(1)}</span></p>
            <p className="mt-2 text-sm text-brand-text-secondary">{g < 1 ? 'Both put it in the same place.' : `${g} ${g === 1 ? 'place' : 'places'} ${s.gap > 0 ? 'higher' : 'lower'} on jokes.`}</p>
            <Link href={`/movies/${s.slug}`} className="mt-3 inline-flex items-center text-sm text-brand-gold hover:underline">See its jokes →</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
