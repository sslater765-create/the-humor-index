import { NextRequest, NextResponse } from 'next/server';
import { createClient } from 'redis';
import { alertKey, validEmail } from '@/lib/showAlert';

/** Save "email me when this is scored". Takes one title, or several from the request ballot. */
export async function POST(req: NextRequest) {
  let body: { email?: unknown; title?: unknown; titles?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Bad request' }, { status: 400 }); }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const raw = Array.isArray(body.titles) ? body.titles : [body.title];
  const titles = raw
    .filter((t): t is string => typeof t === 'string')
    .map(t => t.replace(/\s+/g, ' ').trim().slice(0, 80))
    .filter(t => alertKey(t))
    .slice(0, 15);
  if (!validEmail(email)) return NextResponse.json({ error: 'Check the email address.' }, { status: 400 });
  if (titles.length === 0) return NextResponse.json({ error: 'Name a show or film.' }, { status: 400 });

  if (!process.env.KV_REDIS_URL) return NextResponse.json({ error: 'Alerts are down right now.' }, { status: 503 });
  const client = createClient({ url: process.env.KV_REDIS_URL });
  client.on('error', () => {});
  try {
    await client.connect();
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const rate = `alert_rate:${ip}`;
    const n = await client.incr(rate);
    if (n === 1) await client.expire(rate, 60);
    if (n > 10) return NextResponse.json({ error: 'Too many at once. Try again in a minute.' }, { status: 429 });

    for (const t of titles) {
      const key = alertKey(t);
      await client.sAdd(`show_alert:${key}`, email);
      await client.hSetNX('show_alert_titles', key, t);
    }
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('Alert save failed:', e);
    return NextResponse.json({ error: 'That did not save. Try again in a minute.' }, { status: 500 });
  } finally {
    try { await client.quit(); } catch { /* already closed */ }
  }
}
