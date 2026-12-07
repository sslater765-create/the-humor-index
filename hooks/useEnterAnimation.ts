'use client';
import { useEffect, useRef } from 'react';

/**
 * Entrance animation for content that swaps in after the page loads (a new
 * tab, a new matchup) but not for what's there on first paint. Framer Motion
 * writes `initial` into the server HTML, so `initial={{ opacity: 0 }}` on
 * first render ships invisible content until JavaScript runs.
 *
 *   const enter = useEnterAnimation({ opacity: 0, y: 12 });
 *   <motion.div initial={enter} animate={{ opacity: 1, y: 0 }} />
 */
export function useEnterAnimation<T extends object>(from: T): T | false {
  const firstRender = useRef(true);
  useEffect(() => { firstRender.current = false; }, []);
  return firstRender.current ? false : from;
}
