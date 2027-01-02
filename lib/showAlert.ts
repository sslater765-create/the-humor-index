/**
 * "Tell me when it's scored" alerts. A visitor names a show or film and gets
 * one email when it is done. Addresses sit in Redis, one set per title; read
 * them with scripts/show-alerts.mjs when a title is published.
 */
export interface AlertTitle { name: string; slug: string; href?: string; result?: string }

/** Stable key for a title someone typed: "The Good Place" and "good place" are the same show. */
export function alertKey(title: string): string {
  return title
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/&/g, ' and ').replace(/['’.*]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .replace(/^(the|a|an)-(?=.)/, '')
    .slice(0, 80);
}

export function matchTitle(titles: AlertTitle[], typed: string): AlertTitle | null {
  const k = alertKey(typed);
  if (!k) return null;
  return titles.find(t => alertKey(t.name) === k || alertKey(t.slug) === k) ?? null;
}

export const validEmail = (e: unknown): e is string =>
  typeof e === 'string' && e.length <= 254 && /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/.test(e);
