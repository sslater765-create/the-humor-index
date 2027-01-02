// Who asked to be told when a show or film is scored.
//   node scripts/show-alerts.mjs                 every title people are waiting for
//   node scripts/show-alerts.mjs how-i-met-your-mother          the addresses, ready for Bcc
//   node scripts/show-alerts.mjs how-i-met-your-mother --sent   forget them, after the email has gone out
import { readFileSync } from 'node:fs';
import { createClient } from 'redis';

const env = Object.fromEntries(readFileSync(new URL('../.env.local', import.meta.url), 'utf8').split('\n')
  .map(l => l.match(/^([A-Z_0-9]+)=(.*)$/)).filter(Boolean).map(m => [m[1], m[2].replace(/^"|"$/g, '')]));
const key = s => s.toLowerCase().replace(/&/g, ' and ').replace(/['’.*]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^(the|a|an)-(?=.)/, '');
const c = createClient({ url: process.env.KV_REDIS_URL || env.KV_REDIS_URL });
await c.connect();
const [title, flag] = process.argv.slice(2);
// Addresses left with a vote on /request before this form existed.
const old = async slug => JSON.parse((await c.hGet('show_voters', slug)) || '[]').map(v => v.email);

if (!title) {
  const names = await c.hGetAll('show_alert_titles');
  const rows = [];
  for (const [k, name] of Object.entries(names)) rows.push([await c.sCard(`show_alert:${k}`), name, k]);
  rows.filter(r => r[0]).sort((a, b) => b[0] - a[0]).forEach(r => console.log(`${String(r[0]).padStart(4)}  ${r[1]}  (${r[2]})`));
  for (const [slug, v] of Object.entries(await c.hGetAll('show_voters'))) console.log(`${String(JSON.parse(v).length).padStart(4)}  ${slug}  (left with a vote)`);
  if (!rows.length) console.log('No alerts from the new form yet.');
} else {
  const k = key(title);
  const all = [...new Set([...(await c.sMembers(`show_alert:${k}`)), ...(await old(title))])];
  if (flag === '--sent') {
    await c.del(`show_alert:${k}`); await c.hDel('show_alert_titles', k); await c.hDel('show_voters', title);
    console.log(`Cleared ${all.length} for ${title}.`);
  } else console.log(all.length ? all.join(', ') : `Nobody is waiting for ${title}.`);
}
await c.quit();
