'use client';

// Homepage hero: portrait "how the Humor Index works" explainer.
// Same pattern as the verbena.health product loops: muted, looping, inline,
// no play button. The poster (next/image, priority) is the LCP element; the
// video's src is only attached once the card is at least 35% on screen, it
// plays while visible and pauses when scrolled away. With reduced motion it
// never loads and the poster stays.
// Assets live in /public/hero/ (explainer-v2.*, explainer-v2-poster.webp). Frame 0 is the
// poster and the loop seam, so the poster-to-video swap is invisible. Never overwrite a
// shipped file: bump the version (explainer-v3.*) instead.
// Built by make-explainer-v2.py (Humor Index project folder).

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

// Where a click on the explainer card goes.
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
      webm.src = '/hero/explainer-v2.webm';
      webm.type = 'video/webm';
      const mp4 = document.createElement('source');
      mp4.src = '/hero/explainer-v2.mp4';
      mp4.type = 'video/mp4';
      v.append(webm, mp4);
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
        src="/hero/explainer-v2-poster.webp"
        alt="How the Humor Index scores a joke, from the line itself to craft, impact and the show leaderboard"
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
        aria-label="Tracy's line from 30 Rock, Live every week like it's Shark Week, is scored: craft 9.4 across originality, structure, character, economy and earned; impact 9.5; quotability 10. Every joke rolls up to the show score, where 30 Rock leads at 97.5."
        onPlaying={() => setPlaying(true)}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
          playing ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* The whole card links to the methodology. */}
      <Link
        href={BREAKDOWN_HREF}
        aria-label="How the Humor Index is scored"
        className="absolute inset-0 z-30"
      />
    </div>
  );
}
