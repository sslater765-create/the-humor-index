import { useEffect, useRef } from 'react';
import { useInView } from 'react-intersection-observer';
import { Chart, ChartConfiguration } from 'chart.js';

export function useInViewChart(config: ChartConfiguration | null) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);
  const { ref: inViewRef, inView } = useInView({ triggerOnce: true, threshold: 0.1 });

  useEffect(() => {
    if (!inView || !canvasRef.current || !config) return;
    if (chartRef.current) chartRef.current.destroy();
    // Charts draw in over about a second by default; skip that for people
    // who have asked their system to reduce motion.
    const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const cfg = reduce ? { ...config, options: { ...(config.options ?? {}), animation: false as const } } : config;
    chartRef.current = new Chart(canvasRef.current, cfg as ChartConfiguration);
    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [inView, config]);

  return { canvasRef, inViewRef };
}
