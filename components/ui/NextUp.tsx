import Image from 'next/image';
import TrackedLink from './TrackedLink';
import NextUpBar from './NextUpBar';
import type { NextItem } from '@/lib/nextUp';

/**
 * "Keep going" cards after (or inside) a quote list. `bar` also pins the first
 * pick to the bottom of the screen once the reader is well into the page.
 */
export default function NextUp({ items, from, spot = 'end', heading = 'Keep going', bar = false, className = '' }: {
  items: NextItem[]; from: string; spot?: 'inline' | 'end'; heading?: string; bar?: boolean; className?: string;
}) {
  if (!items.length) return null;
  return (
    <aside aria-label={heading} className={className}>
      <p className="text-sm text-brand-text-secondary mb-3">{heading}</p>
      <ul className="grid grid-cols-3 gap-3 sm:gap-4">
        {items.map(it => (
          <li key={it.href}>
            <TrackedLink href={it.href} event="next_up_click" params={{ from, spot, to: it.href }} className="group block">
              <span className="relative block aspect-[2/3] overflow-hidden rounded-lg border border-brand-border bg-brand-card">
                {it.image && <Image src={it.image} alt="" fill sizes="(min-width: 640px) 200px, 33vw" className="object-cover transition-opacity group-hover:opacity-80" />}
                {it.score && <span className="absolute left-1.5 top-1.5 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[11px] text-brand-gold">{it.score}</span>}
              </span>
              <span className="mt-2 block text-[11px] text-brand-text-muted line-clamp-1">{it.kicker}</span>
              <span className="block text-sm leading-snug text-brand-text-primary group-hover:text-brand-gold line-clamp-2">{it.title}</span>
            </TrackedLink>
          </li>
        ))}
      </ul>
      {bar && <NextUpBar href={items[0].href} label={items[0].title} from={from} />}
    </aside>
  );
}
