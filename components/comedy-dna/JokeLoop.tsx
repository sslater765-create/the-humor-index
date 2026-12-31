'use client';

// A silent cartoon loop for one joke (files and ids: lib/jokeLoops.ts).
// Nothing downloads until it is near the screen, it plays only while visible,
// and with reduced motion the still stays.
import { useEffect, useRef } from 'react';

export default function JokeLoop({ id, className = '' }: { id: number | string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) { v.pause(); return; }
      if (!v.poster) v.poster = `/loops/${id}.webp`;
      if (!calm && e.intersectionRatio >= 0.35) v.play().catch(() => {});
    }, { threshold: [0, 0.35] });
    io.observe(v);
    return () => io.disconnect();
  }, [id]);
  return (
    <video
      ref={ref}
      src={`/loops/${id}.mp4`}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden
      className={`block aspect-video w-full bg-brand-surface object-cover ${className}`}
    />
  );
}
