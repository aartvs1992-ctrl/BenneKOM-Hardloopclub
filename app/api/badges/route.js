// Badges van één lid: alleen voor het eigen apparaat (Strava-gegevens zijn alleen voor jezelf)
import { badgeState, scanStrava, checkin, setShown, publicBadges, claimBadge } from '@/lib/badgeScan';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const deviceOf = (v) => String(v || '').slice(0, 64);

export async function GET(req) {
  const q = new URL(req.url).searchParams;
  // badges van een ander lid: alleen wat dat lid zelf zichtbaar heeft gemaakt
  if (q.get('of')) return Response.json(await publicBadges(String(q.get('of')).slice(0, 32)));
  const device = deviceOf(q.get('device'));
  if (!device) return Response.json({ error: 'Apparaat onbekend.' }, { status: 400 });
  return Response.json(await badgeState(device));
}

export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const device = deviceOf(b.device);
  if (!device) return Response.json({ error: 'Apparaat onbekend.' }, { status: 400 });
  let note = null, racesAdded = 0;
  if (b.action === 'sync') {
    try {
      const r = await scanStrava(device, { force: Boolean(b.force) });
      racesAdded = r.racesAdded || 0;
      if (r.more) note = `${r.checked} loopjes doorzocht. Er zijn er nog meer: kom straks nog eens kijken.`;
      else if (b.force && r.checked != null) note = `${r.checked} activiteiten doorzocht, ${r.found} nieuwe trainingen of events gevonden.`;
      else if (b.force && r.skipped) note = r.skipped === 'geen koppeling' ? 'Strava is niet gekoppeld op dit account.' : null;
    } catch (e) {
      note = e.db ? e.message
        : e.soft ? e.message
        : 'Strava was even niet bereikbaar. Je ziet je laatst bekende badges. (' + String(e.message || e).slice(0, 120) + ')';
    }
  } else if (b.action === 'visibility') {
    try { await setShown(device, Boolean(b.on)); }
    catch { return Response.json({ error: 'Opslaan lukte niet.' }, { status: 400 }); }
  } else if (b.action === 'claim') {
    try { await claimBadge(device, String(b.badge || '').slice(0, 40)); }
    catch (e) { return Response.json({ error: e.soft ? e.message : 'Opslaan lukte niet.' }, { status: 400 }); }
  } else if (b.action === 'checkin') {
    try { await checkin(device, String(b.eventId || '').slice(0, 80)); }
    catch (e) { return Response.json({ error: /badge_log/.test(e.message) ? 'Inchecken werkt nog niet: de badges-tabel ontbreekt in de database.' : e.message }, { status: 400 }); }
  } else {
    return Response.json({ error: 'Onbekende actie.' }, { status: 400 });
  }
  return Response.json({ ...(await badgeState(device)), note, racesAdded });
}
