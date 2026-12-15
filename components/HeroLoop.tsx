'use client';

// Homepage hero: portrait "how the Humor Index works" explainer.
// Same pattern as the verbena.health product loops: muted, looping, inline,
// no play button. The poster (next/image, priority) is the LCP element; the
// video's src is only attached once the card is at least 35% on screen, it
// plays while visible and pauses when scrolled away. With reduced motion it
// never loads and the poster stays.
// Assets live in /public/hero/ (hero-explainer.*, hero-explainer-poster.webp).

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

// Where the baked-in "See the breakdown" CTA (final frame of the explainer)
// should link. Change this one value to repoint it.
const BREAKDOWN_HREF = '/methodology';

export default function HeroLoop({ className = '', priority = true }: { className?: string; priority?: boolean }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current;
    const v = videoRef.current;
    if (!wrap || !v) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const load = () => {
      if (v.dataset.loaded) return;
      v.dataset.loaded = '1';
      const webm = document.createElement('source');
      webm.src = '/hero/hero-explainer.webm';
      webm.type = 'video/webm';
      const mp4 = document.createElement('source');
      mp4.src = '/hero/hero-explainer.mp4';
      mp4.type = 'video/mp4';
      v.append(mp4, webm);
      v.load();
    };

    if (!('IntersectionObserver' in window)) {
      load();
      v.play().catch(() => {});
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            load();
            v.play().catch(() => {});
          } else {
            v.pause();
          }
        });
      },
      { threshold: 0.35 },
    );
    io.observe(wrap);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={wrapRef}
      className={`relative aspect-[4/5] overflow-hidden rounded-2xl border border-brand-border bg-brand-surface ${className}`}
    >
      <Image
        src="/hero/hero-explainer-poster.webp"
        alt="How the Humor Index scores a joke: five-axis craft rubric"
        fill
        priority={priority}
        sizes="(max-width: 1024px) 90vw, 380px"
        className="object-cover"
      />

      <video
        ref={videoRef}
        muted
        loop
        playsInline
        preload="none"
        aria-label="How the Humor Index scores a joke: originality, structure, character, economy and earned, combined into a craft score."
        onPlaying={() => setPlaying(true)}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
          playing ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Real, transparent link over the baked-in "See the breakdown" pill in the
          final frame, so that CTA is actually clickable. */}
      <Link
        href={BREAKDOWN_HREF}
        aria-label="See the breakdown: how the Humor Index is scored"
        className="absolute inset-x-0 bottom-0 z-30 h-[18%]"
      />
    </div>
  );
}
