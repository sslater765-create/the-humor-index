'use client';
import Link from 'next/link';
import { trackEvent } from '@/lib/analytics';

/** A link that reports its click to GA4, for server components that can't. */
export default function TrackedLink({ href, event, params, className, children }: {
  href: string; event: string; params?: Record<string, string | number>; className?: string; children: React.ReactNode;
}) {
  return <Link href={href} className={className} onClick={() => trackEvent(event, params)}>{children}</Link>;
}
