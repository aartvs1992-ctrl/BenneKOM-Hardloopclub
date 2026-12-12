// Server: aanwezigheid vastleggen voor de badges. Twee bronnen:
// 1. Strava — de app doorzoekt de eigen loopjes van het lid op dinsdagtrainingen en events.
// 2. Inchecken — "Ik was erbij" in de app, alleen op de dag zelf en alleen als je je had aangemeld.
// Alles staat in de tabel badge_log (supabase/025_badges.sql) en is alleen zichtbaar voor het lid zelf.
import { all, find, upsert, upsertMany, remove } from './db';
import { CLUB, todayISO, withTrainings } from './club';
import { SELF_CLAIM, BADGE_EVENTS, CLUB_START, PAST_CHALLENGES, computeBadges, profileFilled, recentTuesdays, weekday, isLastSaturday, isClubDay } from './badges';
import { handle } from './messages';
import { linkFor, freshToken, get, km, decodePolyline, distToRoute, segmentInfo, sync as syncSegment, stravaReady } from './strava';
import { parseDistances, snapDistance, pickRace, raceSeconds } from './raceResults';
import { importPrs } from './prImport';

const SCAN_EVERY_MS = 15 * 60e3; // per lid niet vaker dan eens per kwartier naar Strava
const MAX_PAGES = 10;            // 10 × 200 loopjes per keer; de rest bij de volgende keer
const RULES_KEY = 'meta:regels-10'; // ophogen als de herkenning verandert
const scanned = globalThis.__bkBadgeScan || (globalThis.__bkBadgeScan = new Map());

const addDaysISO = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const toMin = (hm) => { const [h, m] = String(hm || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
const fromMin = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;

// Tijdvak van de training op een dinsdag: de begintijd van een event dat de training vervangt, anders de vaste tijd
function trainingWindow(date, events) {
  const rep = events.find((e) => e.date === date && e.replaces_training && e.time);
  const t = toMin(rep?.time || CLUB.trainingTime);
  return [fromMin(t - 60), fromMin(t + 30)]; // ook wie vanaf huis naar de start loopt
}

// Liep je samen met anderen? Strava herkent groepsloopjes (athlete_count = aantal lopers in de groep).
const inGroup = (a) => (a.athlete_count || 1) >= 2;

// Gaat de route over het Challenge-segment (langs begin én eind)?
// (de routekaart in de lijst is grof, dus ruime marge en begin óf eind)
function onSegment(a, seg) {
  const line = a.map?.summary_polyline;
  if (!line) return false;
  try {
    const pts = decodePolyline(line);
    return distToRoute(seg.start, pts) < 0.3 || distToRoute(seg.end, pts) < 0.3;
  } catch { return false; }
}

// Was er op deze dag een 5km Challenge?
export const isChallengeDay = (date, events = []) => weekday(date) === 6
  && (isLastSaturday(date) || PAST_CHALLENGES.includes(date) || events.some((e) => e.type === 'challenge' && e.date === date));

// Gaat de route door de omgeving van Bennekom (Dunantlaan, Edeseweg, Hoekelumse bos)?
function inClubArea(a) {
  const r = CLUB.trainingRadiusKm;
  const line = a.map?.summary_polyline;
  if (line) {
    try {
      const pts = decodePolyline(line);
      if (pts.length) return distToRoute(CLUB.trainingLatLng, pts) <= r;
    } catch { /* dan op het startpunt */ }
  }
  return Boolean(a.start_latlng?.length) && km(a.start_latlng, CLUB.trainingLatLng) <= r;
}

// Welke badge-sleutels levert dit loopje op?
export function keysForActivity(a, events, seg = null, device = null, joined = null) {
  const type = a.sport_type || a.type || '';
  if (!/run/i.test(type) || /virtual/i.test(type)) return [];
  const local = String(a.start_date_local || '');
  const date = local.slice(0, 10), hm = local.slice(11, 16);
  if (!date || date < CLUB_START) return [];
  const keys = [];
  // 5km Challenge: zaterdagochtend van een Challenge en de route gaat over het segment.
  // Geen groepseis: iedereen loopt zijn eigen race, en op die ochtend over het segment is bewijs genoeg.
  if (isChallengeDay(date, events) && hm >= '08:00' && hm <= '12:30' && seg?.start?.length && onSegment(a, seg)) keys.push('challenge-' + date);
  // Trainingen en events: alleen als Strava het als groepsloop herkent (zo weten we dat je met clubgenoten liep)
  if (!inGroup(a)) return keys;
  if (isClubDay(date)) {
    const [from, to] = trainingWindow(date, events);
    if (hm >= from && hm <= to && inClubArea(a)) keys.push('training-' + date);
  }
  // Samen lopen: groepsloop rond de starttijd van een loopje waarvoor je je had aangemeld
  if (device && joined) {
    for (const ev of events) {
      if (ev.type !== 'samenloop' || ev.date !== date || !joined.has(ev.id) || !ev.time) continue;
      const t = toMin(ev.time), m = toMin(hm);
      if (m < t - 30 || m > t + 60) continue;
      keys.push((ev.details?.by === device ? 'samenorg:' : 'samen:') + ev.id);
    }
  }
  for (const ev of BADGE_EVENTS) {
    if (ev.date !== date || hm < ev.from || hm > ev.to || !inClubArea(a)) continue;
    keys.push('event:' + ev.key);
    // een special die de dinsdagtraining vervangt (Kerstboomloop, Pasta Run) telt ook als dinsdag
    if (ev.replacesTraining && isClubDay(date) && !keys.includes('training-' + date)) keys.push('training-' + date);
  }
  return keys;
}

// Nieuwe Strava-loopjes doorzoeken. Geeft { more } terug als er nog oudere loopjes over zijn.
export async function scanStrava(device, { force = false } = {}) {
  if (!stravaReady) return { skipped: 'uit' };
  const link = await linkFor(device);
  if (!link) return { skipped: 'geen koppeling' };
  if (!force && Date.now() - (scanned.get(device) || 0) < SCAN_EVERY_MS) return { skipped: 'net gedaan' };

  const token = await freshToken(link);
  const events = await all('events').catch(() => []);
  const seg = await segmentInfo(token).catch(() => null);
  // Samen lopen: alleen loopjes met minstens één ander erbij, en waarvoor dit lid zich had aangemeld
  const parts = await all('participants').catch(() => []);
  const perRun = {};
  for (const p of parts) (perRun[p.event_id] ||= new Set()).add(p.device_id);
  const joined = new Set(events.filter((e) => e.type === 'samenloop' && perRun[e.id]?.has(device) && perRun[e.id].size >= 2).map((e) => e.id));
  // Nieuwe regels voor het herkennen van trainingen? Dan de Strava-regels opnieuw opbouwen.
  // ("Nu bijwerken" doet dat ook altijd, zodat alles met de laatste regels is berekend.)
  const existing = await find('badge_log', { device_id: device });
  if (force || !existing.some((r) => r.key === RULES_KEY)) {
    await remove('badge_log', { device_id: device, source: 'strava' });
    link.badges_until = null;
  }
  const start = Math.floor(new Date(CLUB_START + 'T00:00:00Z').getTime() / 1000);
  // Strava zet loopjes soms pas later online (horloge synchroniseert de volgende dag): 3 dagen overlap
  let after = Math.max(start, (link.badges_until || start) - 3 * 86400);
  let more = false, newest = link.badges_until || start, checked = 0;
  const rows = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const batch = await get(token, `/athlete/activities?after=${after}&per_page=200&page=${page}`);
    checked += batch.length;
    for (const a of batch) {
      for (const key of keysForActivity(a, events, seg, device, joined)) {
        rows.push({ device_id: device, key, date: a.start_date_local.slice(0, 10), source: 'strava', activity_id: a.id, distance: Math.round(a.distance || 0) });
      }
      newest = Math.max(newest, Math.floor(new Date(a.start_date).getTime() / 1000));
    }
    if (batch.length < 200) break;
    if (page === MAX_PAGES) more = true;
  }
  let racesAdded = 0;
  // Wedstrijduitslagen uit Strava: voor elke wedstrijd waarvoor dit lid zich aanmeldde en die nog geen uitslag heeft,
  // de loopjes van die dag ophalen en de wedstrijd eruit kiezen. Zelf ingevulde tijden blijven altijd staan.
  try {
    const mine = await find('race_results', { device_id: device });
    const done = new Set(mine.map((r) => r.event_id));
    const todo = events.filter((e) => e.type === 'wedstrijd' && e.date < todayISO() && e.date >= addDaysISO(todayISO(), -120) && perRun[e.id]?.has(device) && !done.has(e.id))
      .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8); // per keer hooguit 8 wedstrijden
    const races = [];
    for (const ev of todo) {
      const t0 = Math.floor(new Date(ev.date + 'T00:00:00Z').getTime() / 1000) - 3 * 3600; // ruim om tijdzones heen
      const runs = (await get(token, `/athlete/activities?after=${t0}&before=${t0 + 30 * 3600}&per_page=50`))
        .filter((a) => String(a.start_date_local || '').slice(0, 10) === ev.date);
      const a = pickRace(runs);
      if (a) races.push({ device_id: device, event_id: ev.id, distance: snapDistance(a.distance, parseDistances(ev.distances)), seconds: raceSeconds(a), activity_id: a.id, source: 'strava' });
    }
    if (races.length) { await upsertMany('race_results', races, ['device_id', 'event_id']); racesAdded = races.length; }
  } catch { /* tabel race_results bestaat nog niet (036_wedstrijduitslagen.sql) of Strava gaf geen antwoord */ }

  // All-time PR's uit je Strava-wedstrijden (als startwaarde; zelf ingevulde blijven staan)
  try { racesAdded += await importPrs(device, token); } catch { /* tabel nog niet aangemaakt of Strava even niet bereikbaar */ }

  // Een check-in blijft staan; Strava vult aan. Per training/event één regel, ook als je die avond
  // twee loopjes hebt (bv. inlopen en de training apart opgenomen): dubbele regels in één keer
  // opslaan weigert de database.
  const have = new Set((await find('badge_log', { device_id: device })).map((r) => r.key));
  if (!have.has(RULES_KEY)) rows.push({ device_id: device, key: RULES_KEY, date: todayISO(), source: 'meta', activity_id: null, distance: 0 });
  const fresh = [...new Map(rows.filter((r) => !have.has(r.key)).map((r) => [r.key, r])).values()];
  try {
    try { await upsertMany('badge_log', fresh, ['device_id', 'key']); }
    catch (e) {
      // kolom distance nog niet aangemaakt (026_badges_km.sql): dan zonder afstand opslaan
      if (!/distance/.test(e.message)) throw e;
      await upsertMany('badge_log', fresh.map(({ distance, ...r }) => r), ['device_id', 'key']);
    }
  } catch (e) {
    throw Object.assign(new Error('Opslaan van je badges lukte niet: ' + e.message), { db: true });
  }
  scanned.set(device, Date.now()); // pas na een geslaagde scan even pauzeren; mislukt hij, dan de volgende keer opnieuw
  try { await upsert('strava_links', { ...link, badges_until: newest }, ['device_id']); } catch { /* kolom ontbreekt: dan zoekt hij de volgende keer opnieuw */ }
  // De 5km Challenge-tijden ook bijwerken (loopt zelf niet vaker dan eens per 5 minuten)
  try { await syncSegment(link); } catch { /* tijden komen dan later */ }
  return { found: fresh.filter((r) => r.source !== 'meta').length, checked, more, racesAdded };
}

// "Ik was erbij": alleen op de dag zelf, vanaf een half uur voor de start, en alleen als je je had aangemeld
export async function checkin(device, eventId) {
  const today = todayISO();
  const raw = await all('events');
  const ev = withTrainings(raw).find((e) => e.id === eventId);
  if (!ev) throw new Error('Dit evenement bestaat niet (meer).');
  if (ev.date !== today) throw new Error('Inchecken kan alleen op de dag zelf.');
  const now = new Intl.DateTimeFormat('nl-NL', { timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
  if (ev.time && toMin(now) < toMin(ev.time) - 30) throw new Error(`Inchecken kan vanaf een half uur voor de start (${ev.time}).`);
  const signed = await find('participants', { event_id: ev.id, device_id: device });
  if (!signed.length) throw new Error('Meld je eerst aan met "Ik ben erbij".');
  const keys = [];
  if (ev.type === 'training' || (ev.replaces_training && weekday(ev.date) === CLUB.trainingDay)) keys.push('training-' + ev.date);
  for (const b of BADGE_EVENTS) if (b.eventIds.includes(ev.id)) keys.push('event:' + b.key);
  if (ev.type === 'samenloop') {
    const others = (await find('participants', { event_id: ev.id })).filter((p) => p.device_id !== device);
    if (!others.length) throw new Error('Inchecken kan als er minstens één clubgenoot meeloopt.');
    keys.push((ev.details?.by === device ? 'samenorg:' : 'samen:') + ev.id);
  }
  if (!keys.length) throw new Error('Bij dit evenement hoort geen badge.');
  await upsertMany('badge_log', keys.map((key) => ({ device_id: device, key, date: ev.date, source: 'checkin', activity_id: null })), ['device_id', 'key']);
  return keys;
}

// Badge zelf claimen (bijv. de Kerst-Challenger), alleen binnen de afgesproken periode en alleen voor leden met een profiel
export async function claimBadge(device, id) {
  const c = SELF_CLAIM[id];
  const today = todayISO();
  if (!c) throw Object.assign(new Error('Deze badge kun je niet zelf claimen.'), { soft: true });
  if (today < c.from || today > c.to) throw Object.assign(new Error('Deze badge kun je nu niet claimen.'), { soft: true });
  const prof = await find('profiles', { device_id: device }).catch(() => []);
  if (!prof.length) throw Object.assign(new Error('Maak eerst een profiel aan.'), { soft: true });
  await upsert('badge_log', { device_id: device, key: 'award:' + id, date: today, source: 'self', activity_id: null }, ['device_id', 'key']);
}

// Alles voor de badges-pagina van één lid
export async function badgeState(device) {
  const today = todayISO();
  const [log, link, efforts, prof] = await Promise.all([
    find('badge_log', { device_id: device }).then((r) => ({ ok: true, rows: r })).catch((e) => ({ ok: false, rows: [], err: e.message })),
    linkFor(device).catch(() => null),
    find('strava_efforts', { device_id: device }).catch(() => []),
    find('profiles', { device_id: device }).then((r) => r[0] || null).catch(() => null),
  ]);
  const challenges = [
    // segmenttijden; alleen die op een Challenge waar je aanwezig was tellen (zie computeBadges)
    ...efforts.map((e) => ({ date: new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date(e.start_date)), seconds: e.elapsed_time })),
  ];
  const rows = log.rows.map((r) => ({ key: r.key, date: r.date, source: r.source, distance: r.distance || 0 }));
  // Een gemeten tijd op het segment op een Challenge-dag telt ook als aanwezig
  const evs = await all('events').catch(() => []);
  for (const c of challenges) {
    if (isChallengeDay(c.date, evs) && !rows.some((r) => r.key === 'challenge-' + c.date)) rows.push({ key: 'challenge-' + c.date, date: c.date, source: 'strava', distance: 0 });
  }
  const challengeDays = (await all('events').catch(() => [])).filter((e) => e.type === 'challenge' && e.date <= today).map((e) => e.date);
  return {
    ready: log.ok,
    setup: log.ok ? null : 'De badges-tabel ontbreekt nog: draai supabase/025_badges.sql in Supabase.',
    configured: stravaReady,
    connected: Boolean(link),
    badges: computeBadges({ log: rows, challenges, challengeDays, today, profile: prof && { filled: profileFilled(prof), date: String(prof.updated_at || '').slice(0, 10) || null } }),
    tuesdays: recentTuesdays(rows, today),
    sources: Object.fromEntries(rows.map((r) => [r.key, r.source])),
    shown: !rows.some((r) => r.key === HIDE_KEY), // badges zichtbaar op je profiel (standaard aan, zelf uit te zetten)
    today,
  };
}

// Badges op je profiel laten zien (standaard) of verbergen. Alleen de badge en datum, nooit loopjes of tijden.
const HIDE_KEY = 'meta:verberg-badges';
export async function setShown(device, on) {
  if (on) await remove('badge_log', { device_id: device, key: HIDE_KEY });
  else await upsert('badge_log', { device_id: device, key: HIDE_KEY, date: todayISO(), source: 'meta', activity_id: null }, ['device_id', 'key']);
}

// De badges van een ander lid (via de handle uit de ledenlijst), alleen als dat lid ze zichtbaar heeft gemaakt
export async function publicBadges(h) {
  const profiles = await all('profiles').catch(() => []);
  const owner = profiles.find((p) => handle(p.device_id) === h)?.device_id;
  if (!owner) return { shown: false };
  const st = await badgeState(owner);
  if (!st.shown) return { shown: false };
  return {
    shown: true,
    badges: st.badges.filter((b) => b.earned).map((b) => ({ id: b.id, name: b.name, tier: b.tier, shape: b.shape, icon: b.icon, num: b.num, tag: b.tag, cat: b.cat, crit: b.crit, date: b.date, from: b.from || null })),
  };
}
