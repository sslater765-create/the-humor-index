'use client';
import { useId, useState } from 'react';
import Link from 'next/link';
import { trackEvent } from '@/lib/analytics';
import { alertKey, matchTitle, validEmail, type AlertTitle } from '@/lib/showAlert';

let titlesOnce: Promise<AlertTitle[]> | null = null;
const loadTitles = () =>
  (titlesOnce ??= fetch('/api/titles/').then(r => (r.ok ? r.json() : [])).catch(() => []));

const FIELD = 'min-w-0 w-full rounded-lg border border-brand-border bg-brand-card px-3 py-2.5 text-base sm:text-sm text-brand-text-primary placeholder:text-brand-text-muted focus:border-brand-gold focus:outline-none';

/** The form on its own, for the card below and the pinned bar. */
export function ShowAlertForm({ source, title: preset, onDone }: { source: string; title?: string; onDone?: () => void }) {
  const id = useId();
  const [titles, setTitles] = useState<AlertTitle[]>([]);
  const [title, setTitle] = useState(preset ?? '');
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');

  const hit = preset ? null : matchTitle(titles, title);
  const ready = hit?.result ? hit : null;
  const name = hit?.name ?? title.trim();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (ready || state === 'sending') return;
    if (!alertKey(title)) { setError('Name a show or film.'); return; }
    if (!validEmail(email.trim())) { setError('Check the email address.'); return; }
    setError(''); setState('sending');
    try {
      const r = await fetch('/api/alert/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), title: name }),
      });
      if (!r.ok) throw new Error((await r.json().catch(() => null))?.error);
      setState('done');
      trackEvent('show_alert_signup', { title: name, source });
      onDone?.();
    } catch (err) {
      setState('idle');
      setError((err as Error).message || 'That did not save. Try again in a minute.');
    }
  };

  if (state === 'done') {
    return <p role="status" className="text-sm font-medium text-brand-gold">Saved. We&apos;ll email you once, when {name} is scored.</p>;
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="flex flex-col gap-2 sm:flex-row">
        {!preset && (
          <>
            <input
              list={`${id}-titles`} value={title} maxLength={80} autoComplete="off"
              onFocus={() => { loadTitles().then(setTitles); }}
              onChange={e => { setTitle(e.target.value); setError(''); }}
              placeholder="Show or film" aria-label="Show or film" className={FIELD}
            />
            <datalist id={`${id}-titles`}>{titles.map(t => <option key={t.href ?? t.slug} value={t.name} />)}</datalist>
          </>
        )}
        {ready ? (
          <Link href={ready.href!} onClick={() => trackEvent('show_alert_already_scored', { title: ready.name, source })}
            className="flex w-full items-center justify-center rounded-lg border border-brand-gold/40 px-4 py-2.5 text-sm font-medium text-brand-gold hover:bg-brand-gold/10 sm:w-auto sm:whitespace-nowrap">
            Already scored: {ready.result} →
          </Link>
        ) : (
          <>
            <input
              type="email" value={email} onChange={e => { setEmail(e.target.value); setError(''); }}
              placeholder="you@email.com" aria-label="Email address" autoComplete="email" className={FIELD}
            />
            <button type="submit" disabled={state === 'sending'}
              className="shrink-0 whitespace-nowrap rounded-lg bg-brand-gold px-4 py-2.5 text-sm font-semibold text-black transition-colors hover:bg-brand-gold-dim disabled:opacity-50">
              {state === 'sending' ? 'Saving…' : 'Email me'}
            </button>
          </>
        )}
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-red-400">{error}</p>}
    </form>
  );
}

export default function ShowAlert({
  source,
  title,
  heading = 'Is your favorite missing?',
  sub = 'Name a show or film. We’ll email you once, when it’s scored. No newsletter.',
}: { source: string; title?: string; heading?: string; sub?: string }) {
  return (
    <section className="my-10 rounded-xl border border-brand-border bg-brand-surface p-5 sm:p-6">
      <h2 className="text-base font-medium text-brand-text-primary">{heading}</h2>
      <p className="mb-4 mt-1 text-sm text-brand-text-secondary">{sub}</p>
      <ShowAlertForm source={source} title={title} />
    </section>
  );
}
