// Dagelijks aangeroepen door Vercel Cron (zie vercel.json).
// Stuurt op trainingsdagen een herinnering, de dag voor een 5km Challenge een seintje,
// en een week en een dag voor een inschrijfdeadline een melding.
import { all } from '@/lib/db';
import { withTrainings, todayISO } from '@/lib/club';
import { sendPush } from '@/lib/push';
import { scanStrava } from '@/lib/badgeScan';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) {
    return Response.json({ error: 'Niet toegestaan.' }, { status: 401 });
  }
  const today = todayISO();
  const tomorrow = todayISO(new Date(Date.now() + 864e5));
  const [events, participants] = await Promise.all([all('events'), all('participants')]);
  const list = withTrainings(events, today);
  const out = [];

  const training = list.find((e) => e.date === today && (e.type === 'training' || e.replaces_training));
  if (training) {
    const n = participants.filter((p) => p.event_id === training.id).length;
    out.push(await sendPush('training', {
      title: `Vanavond ${training.time} · ${training.title}`,
      body: `${n} ${n === 1 ? 'loper komt' : 'lopers komen'}. Ben jij erbij?`,
      url: '/event/' + training.id,
    }));
  }

  const chal = list.find((e) => e.date === tomorrow && e.type === 'challenge');
  if (chal) {
    out.push(await sendPush('challenge', {
      title: 'Morgen: BenneKOM 5km Challenge',
      body: `Start ${chal.time || '10:00'} bij ${chal.place}. Schrijf je in in de app.`,
      url: '/event/' + chal.id,
    }));
  }
  // BenneKOM-specials: de dag ervoor een herinnering
  for (const e of list.filter((x) => x.date === tomorrow && x.type === 'special')) {
    out.push(await sendPush('events', {
      title: `Morgen: ${e.title}`,
      body: `${e.time ? e.time + ' · ' : ''}${(e.place || '').split(',')[0] || 'Bennekom'}. Ben jij erbij?`,
      url: '/event/' + e.id,
    }));
  }

  // Inschrijfdeadlines: een week en een dag van tevoren
  const inWeek = todayISO(new Date(Date.now() + 7 * 864e5));
  for (const e of list) {
    const dl = e.details?.deadline;
    if (!dl || e.type === 'training') continue;
    const day = new Date(dl + 'T12:00:00').toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Amsterdam' });
    if (dl === tomorrow) out.push(await sendPush('deadlines', { title: `Morgen sluit de inschrijving: ${e.title}`, body: `Inschrijven kan tot en met ${day}.`, url: '/event/' + e.id }));
    else if (dl === inWeek) out.push(await sendPush('deadlines', { title: `Nog een week om in te schrijven: ${e.title}`, body: `De inschrijving sluit ${day}.`, url: '/event/' + e.id }));
  }
  // Wedstrijduitslagen uit Strava ophalen voor iedereen die de afgelopen 3 dagen een wedstrijd liep
  // (en Strava gekoppeld heeft), ook als ze de app zelf niet openen
  const recent = new Set(events.filter((e) => e.type === 'wedstrijd' && e.date < today && e.date >= todayISO(new Date(Date.now() - 3 * 864e5))).map((e) => e.id));
  const [links, done] = await Promise.all([all('strava_links').catch(() => []), all('race_results').catch(() => null)]);
  const races = { scanned: 0, found: 0 };
  if (recent.size && done) {
    const has = new Set(done.map((r) => r.device_id + '|' + r.event_id));
    const linked = new Set(links.map((l) => l.device_id));
    const devices = [...new Set(participants.filter((p) => recent.has(p.event_id) && linked.has(p.device_id) && !has.has(p.device_id + '|' + p.event_id)).map((p) => p.device_id))];
    for (const d of devices.slice(0, 25)) { // ruim binnen de Strava-limiet
      try { const r = await scanStrava(d, { force: false }); races.scanned++; races.found += r.racesAdded || 0; } catch {}
    }
  }
  return Response.json({ today, results: out, races });
}
