import Link from 'next/link';

const LISTS = [
  { href: '/movies', label: 'Funniest movies' },
  { href: '/movies/funniest-characters', label: 'Funniest characters' },
  { href: '/movies/index-vs-imdb', label: 'Index vs IMDb' },
  { href: '/movies/callbacks', label: 'Most callbacks' },
  { href: '/movies/directors', label: 'Directors' },
  { href: '/movies/jokes-per-minute', label: 'Jokes per minute' },
];

/** Links between the movie rankings; the current one is left out. */
export default function MovieLists({ current, className = '' }: { current?: string; className?: string }) {
  return (
    <nav aria-label="Movie rankings" className={`flex flex-wrap gap-2 ${className}`}>
      {LISTS.filter(l => l.href !== current).map(l => (
        <Link key={l.href} href={l.href}
          className="inline-flex items-center text-xs px-3.5 py-2 rounded-full border border-brand-border text-brand-text-secondary hover:text-brand-gold hover:border-brand-gold/50">
          {l.label} →
        </Link>
      ))}
    </nav>
  );
}
