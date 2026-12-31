import Link from 'next/link';

/** The film and episode versions of Index vs IMDb are one page with two boards. */
export default function Tabs({ on }: { on: 'movies' | 'tv' }) {
  const tab = (key: 'movies' | 'tv', href: string, label: string) => (
    <Link href={href} aria-current={on === key ? 'page' : undefined}
      className={`inline-flex items-center rounded-lg px-4 py-2 text-sm transition-colors ${on === key ? 'bg-brand-text-primary text-brand-dark font-medium' : 'text-brand-text-secondary hover:text-brand-text-primary'}`}>
      {label}
    </Link>
  );
  return (
    <nav aria-label="Index vs IMDb boards" className="inline-flex rounded-xl border border-brand-border bg-brand-dark p-1">
      {tab('movies', '/movies/index-vs-imdb', 'Movies')}
      {tab('tv', '/rankings/index-vs-imdb', 'TV episodes')}
    </nav>
  );
}
