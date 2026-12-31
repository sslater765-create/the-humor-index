import Image from 'next/image';
import Link from 'next/link';

export interface FaceOffSide {
  href: string; heading: string; title: string; sub: string; image?: string | null;
  index: string; imdb: string; imdbTied?: boolean; quote?: string; who?: string;
}

/** The single biggest miss in each direction, with a joke from each. */
export default function FaceOff({ sides }: { sides: FaceOffSide[] }) {
  return (
    <section aria-label="The two biggest disagreements" className="grid gap-4 md:grid-cols-2">
      {sides.map((s, i) => {
        const indexWins = i === 0;
        return (
          <Link key={s.href} href={s.href}
            className="group relative isolate flex min-h-[340px] sm:min-h-[400px] flex-col justify-end overflow-hidden rounded-2xl border border-brand-border bg-brand-card">
            {s.image && (
              <Image src={s.image} alt="" fill priority sizes="(min-width: 768px) 50vw, 100vw"
                className="-z-10 object-cover object-top opacity-70 transition-opacity group-hover:opacity-90" />
            )}
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-dark via-brand-dark/85 via-45% to-brand-dark/10" />
            <div className="p-5 sm:p-7">
              <p className="text-sm text-brand-text-secondary">{s.heading}</p>
              <h2 className="mt-1 font-serif italic text-3xl sm:text-4xl leading-tight text-brand-text-primary">{s.title}</h2>
              <p className="text-xs text-brand-text-secondary mt-1">{s.sub}</p>
              {s.quote && (
                <p className="mt-3 text-sm italic text-brand-text-primary/90 line-clamp-2">&ldquo;{s.quote}&rdquo;{s.who && <span className="not-italic text-brand-text-secondary"> {s.who}</span>}</p>
              )}
              <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-white/15 pt-4">
                <div>
                  <dt className="text-xs text-brand-text-secondary">Humor Index</dt>
                  <dd className={`font-mono leading-tight tracking-tight whitespace-nowrap text-brand-gold ${indexWins ? 'text-4xl sm:text-5xl' : 'text-2xl sm:text-3xl sm:mt-4 mt-2'}`}>{s.index}</dd>
                </div>
                <div>
                  <dt className="text-xs text-brand-text-secondary">IMDb voters{s.imdbTied && ', tied'}</dt>
                  <dd className={`font-mono leading-tight tracking-tight whitespace-nowrap text-brand-text-primary ${!indexWins ? 'text-4xl sm:text-5xl' : 'text-2xl sm:text-3xl sm:mt-4 mt-2'}`}>{s.imdb}</dd>
                </div>
              </dl>
            </div>
          </Link>
        );
      })}
    </section>
  );
}
