// Persoonlijke segmenttijden: alleen voor het eigen apparaat
import { linkFor, effortsFor, sync, disconnect, athleteStats, cachedStats, stravaReady, SEGMENT_ID, freshToken, get } from '@/lib/strava';
import { stravaActivityId, timeFromActivity, PR_BY_M } from '@/lib/prs';

export const dynamic = 'force-dynamic';

// quick: alleen wat al opgeslagen is (geen aanroepen naar Strava), zodat de pagina meteen opent
async function payload(device, extra = {}, { quick = false } = {}) {
  const link = await linkFor(device);
  let pr = null;
  if (link) {
    if (quick) pr = cachedStats(link);
    else { try { pr = await athleteStats(link); } catch { /* dan berekenen we de PR zelf */ } }
  }
  return {
    pr,
    configured: stravaReady,
    segment: { id: SEGMENT_ID, url: `https://www.strava.com/segments/${SEGMENT_ID}` },
    connected: Boolean(link),
    firstname: link?.firstname || '',
    lastSync: link?.last_sync || null,
    history: !link || !('history_before' in link) ? 'uit' : link.history_before === 1 ? 'klaar' : 'bezig',
    efforts: link ? await effortsFor(device) : [],
    ...extra,
  };
}

export async function GET(req) {
  const device = (new URL(req.url).searchParams.get('device') || '').slice(0, 64);
  if (!device) return Response.json({ error: 'Apparaat onbekend.' }, { status: 400 });
  return Response.json(await payload(device, {}, { quick: true }));
}

export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const device = String(b.device || '').slice(0, 64);
  if (!device) return Response.json({ error: 'Apparaat onbekend.' }, { status: 400 });
  if (b.action === 'disconnect') {
    await disconnect(device);
    return Response.json(await payload(device));
  }
  if (b.action === 'sync') { // op de achtergrond, na het openen van de pagina
    const link = stravaReady ? await linkFor(device) : null;
    let note = null;
    if (link) {
      try {
        const r = await sync(link);
        if (r.more) note = 'Je oudere loopjes worden nog doorzocht. Kom straks nog eens kijken.';
      } catch (e) {
        note = e.soft ? e.message : 'Strava was even niet bereikbaar. Je ziet je laatst bekende tijden.';
      }
    }
    return Response.json(await payload(device, { note }));
  }
  if (b.action === 'refresh') {
    const link = await linkFor(device);
    if (!link) return Response.json({ error: 'Koppel eerst je Strava.' }, { status: 400 });
    try { await sync(link, { force: true }); } catch (e) {
      return Response.json(await payload(device, { note: e.soft ? e.message : 'Strava was even niet bereikbaar.' }));
    }
    return Response.json(await payload(device));
  }
  // PR invullen vanuit een Strava-link: tijd en datum uit je eigen activiteit (best effort voor die afstand)
  if (b.action === 'prFromActivity') {
    const id = stravaActivityId(b.url), distance = parseInt(b.distance, 10);
    if (!id) return Response.json({ error: 'Plak een link naar een Strava-activiteit, zoals strava.com/activities/123456789.' }, { status: 400 });
    if (!PR_BY_M[distance]) return Response.json({ error: 'Kies eerst een afstand.' }, { status: 400 });
    const link = stravaReady ? await linkFor(device) : null;
    if (!link) return Response.json({ error: 'Koppel eerst je Strava (bij Challenges), dan kan de app je tijd ophalen. Of vul hem zelf in.' }, { status: 400 });
    let a;
    try { a = await get(await freshToken(link), `/activities/${id}`); }
    catch { return Response.json({ error: 'Deze activiteit kon niet worden opgehaald. Is het jouw activiteit?' }, { status: 400 }); }
    if (String(a?.athlete?.id) !== String(link.athlete_id)) return Response.json({ error: 'Dit is niet jouw activiteit.' }, { status: 400 });
    const seconds = timeFromActivity(a, distance);
    if (!seconds) return Response.json({ error: `In deze activiteit vonden we geen tijd voor de ${PR_BY_M[distance].label}. Vul hem zelf in.` }, { status: 400 });
    return Response.json({ seconds, date: String(a.start_date_local || '').slice(0, 10) || null, name: a.name || '' });
  }
  return Response.json({ error: 'Onbekende actie.' }, { status: 400 });
}
