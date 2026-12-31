import Tabs from './Tabs';

export default function Header({ on, title, children }: { on: 'movies' | 'tv'; title: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-brand-border bg-brand-surface">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-10 sm:pt-12">
        <Tabs on={on} />
        <h1 className="mt-7 font-serif italic text-4xl sm:text-6xl leading-[1.05] text-brand-text-primary max-w-3xl text-balance">{title}</h1>
        <p className="mt-4 max-w-2xl text-base sm:text-lg leading-relaxed text-brand-text-secondary">{children}</p>
      </div>
    </div>
  );
}
