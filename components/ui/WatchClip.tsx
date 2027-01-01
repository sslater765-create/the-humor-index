'use client';

// One of our TikToks (list: lib/clips.ts). A tap opens TikTok's own player over
// the page. Nothing from TikTok, script or cookie, loads before that.
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { trackEvent } from '@/lib/analytics';

const dayOf = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

interface Props {
  clip: { id: string; posted: string; line?: string };
  /** Film or show name, for labels. */
  name: string;
  /** TMDB path of the still behind the play button. */
  image?: string | null;
  /** Where it sits, for analytics. */
  spot: string;
  /** "row" is a card with its own text, "tile" only the picture, "chip" a small button on a joke, "poster" a small poster with a play mark (image is then a poster path). */
  variant?: 'row' | 'tile' | 'chip' | 'poster';
  className?: string;
}

export default function WatchClip({ clip, name, image, spot, variant = 'row', className = '' }: Props) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!open || !d) return;
    d.showModal();
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = ''; };
  }, [open]);

  const play = () => {
    trackEvent('clip_open', { clip: clip.id, title: name, spot });
    setOpen(true);
  };

  const still = (
    <>
      {image && <Image src={`https://image.tmdb.org/t/p/w780${image}`} alt="" fill sizes="(max-width: 640px) 100vw, 320px" className="object-cover opacity-80 transition-opacity group-hover/clip:opacity-100" />}
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/30 bg-black/70 transition-colors group-hover/clip:border-brand-gold">
          <svg viewBox="0 0 24 24" className="ml-0.5 h-5 w-5 fill-white" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
        </span>
      </span>
    </>
  );

  return (
    <>
      {variant === 'chip' ? (
        <button type="button" onClick={play} aria-label={`Watch this ${name} joke`} className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border border-brand-border px-3 text-xs text-brand-text-primary transition-colors hover:border-brand-gold/50 hover:text-brand-gold ${className}`}>
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
          Watch it
        </button>
      ) : variant === 'poster' ? (
        <button type="button" onClick={play} aria-label={`Watch our ${name} clip`} className={`group/clip relative block h-[60px] w-10 shrink-0 overflow-hidden rounded bg-brand-surface ${className}`}>
          {image && <Image src={`https://image.tmdb.org/t/p/w154${image}`} alt="" fill sizes="40px" className="object-cover opacity-70 transition-opacity group-hover/clip:opacity-100" />}
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/40 bg-black/75 transition-colors group-hover/clip:border-brand-gold">
              <svg viewBox="0 0 24 24" className="ml-px h-3 w-3 fill-white" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
            </span>
          </span>
        </button>
      ) : variant === 'tile' ? (
        <button type="button" onClick={play} aria-label={`Watch our ${name} clip`} className={`group/clip relative block aspect-video w-full overflow-hidden bg-brand-surface ${className}`}>
          {still}
        </button>
      ) : (
        <button type="button" onClick={play} className={`group/clip flex w-full flex-col overflow-hidden rounded-xl border border-brand-border bg-brand-card text-left transition-colors hover:border-brand-gold/40 sm:flex-row ${className}`}>
          <span className="relative block aspect-video w-full shrink-0 bg-brand-surface sm:w-64">{still}</span>
          <span className="flex min-w-0 flex-col justify-center p-4 sm:p-5">
            <span className="text-base leading-snug text-brand-text-primary sm:text-lg">{clip.line}</span>
            <span className="mt-2 text-sm text-brand-text-muted">Watch our TikTok. Posted {dayOf(clip.posted)}, with that day&rsquo;s numbers.</span>
          </span>
        </button>
      )}

      {open && (
        <dialog
          ref={dialog}
          aria-label={`${name} clip on TikTok`}
          onClose={() => setOpen(false)}
          onClick={e => { if (e.target === dialog.current) dialog.current?.close(); }}
          className="m-auto max-h-[100dvh] max-w-full overflow-visible bg-transparent p-0 backdrop:bg-black/85"
        >
          <div className="flex w-[min(92vw,calc((100dvh-8rem)*9/16))] flex-col">
            <div className="flex justify-end pb-2">
              <button type="button" onClick={() => dialog.current?.close()} className="min-h-11 px-3 text-sm text-white hover:text-brand-gold">Close</button>
            </div>
            <iframe
              src={`https://www.tiktok.com/player/v1/${clip.id}?autoplay=1&rel=0`}
              title={`${name} clip on TikTok`}
              allow="autoplay; fullscreen; encrypted-media"
              allowFullScreen
              className="aspect-[9/16] w-full rounded-xl border border-brand-border bg-black"
            />
            <p className="flex items-center justify-between gap-3 pt-3 text-sm text-neutral-300">
              <span>Posted {dayOf(clip.posted)}, with that day&rsquo;s numbers</span>
              <a href={`https://www.tiktok.com/@thehumorindex/video/${clip.id}`} target="_blank" rel="noopener noreferrer" className="text-white underline underline-offset-4 hover:text-brand-gold">Open on TikTok</a>
            </p>
          </div>
        </dialog>
      )}
    </>
  );
}
