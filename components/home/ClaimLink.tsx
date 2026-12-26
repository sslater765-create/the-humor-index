'use client';
import Link from 'next/link';
import { trackEvent } from '@/lib/analytics';

export default function ClaimLink({ id, href, className, children }: { id: string; href: string; className?: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={className} onClick={() => trackEvent('tiktok_claim_click', { claim: id })}>
      {children}
    </Link>
  );
}
