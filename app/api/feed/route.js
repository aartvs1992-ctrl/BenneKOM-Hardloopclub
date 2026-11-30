// Clubfeed: alleen voor leden met een profiel
import { find } from '@/lib/db';
import { feedFor, clap, knownKey } from '@/lib/feed';

export const dynamic = 'force-dynamic';

const deviceOf = (v) => String(v || '').slice(0, 64);
async function member(device) {
  if (!device) return false;
  const r = await find('profiles', { device_id: device }).catch(() => []);
  return r.length > 0;
}

export async function GET(req) {
  const device = deviceOf(new URL(req.url).searchParams.get('device'));
  if (!(await member(device))) return Response.json({ error: 'Alleen voor leden met een profiel.' }, { status: 403 });
  return Response.json(await feedFor(device), { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const device = deviceOf(b.device);
  const key = String(b.key || '').slice(0, 160);
  if (!(await member(device))) return Response.json({ error: 'Alleen voor leden met een profiel.' }, { status: 403 });
  if (!(await knownKey(key))) return Response.json({ error: 'Dit bericht bestaat niet meer.' }, { status: 400 });
  try { await clap(device, key, Boolean(b.on)); }
  catch (e) { return Response.json({ error: /feed_claps/.test(e.message) ? 'Applaus werkt nog niet: de tabel ontbreekt in de database.' : 'Dat lukte niet.' }, { status: 400 }); }
  return Response.json(await feedFor(device));
}
