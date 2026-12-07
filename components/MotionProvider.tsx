'use client';
// Framer Motion ignores the system "reduce motion" setting unless told to.
// "user" keeps opacity fades but drops movement and layout animation for
// people who have it switched on.
import { MotionConfig } from 'framer-motion';

export default function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
