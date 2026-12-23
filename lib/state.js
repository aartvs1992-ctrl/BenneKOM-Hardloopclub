import { all, find } from './db';
import { pack } from './pack';
import { withTrainings, pastEvents } from './club';
import { profileMap } from './profiles';
import { kmFromBennekom } from './races';
import { raceInfo } from './raceinfo';
import { DEFAULT_DETAILS } from './seed';
import { CHALLENGE_DETAILS } from './challenge';
import { SINGLET, SHIRTS } from './content';
import { handle, offSet, unreadCount } from './messages';
import { score } from './paceGame';
import { mealOf, eventPrice } from './meals';

// Alles wat de app nodig heeft in één keer, toegespitst op dit apparaat
export async function buildState(device, { packed = false } = {}) {
  // alles tegelijk ophalen: één ronde naar de database in plaats van meerdere na elkaar
  const [events, participants, rides, passengers, results, cooperRows, csRows, news, profiles, media, shirtRows, partners, singletRows, dmOff, unread, ownRows, raceRows, prRows, allProfiles, ticketRows, paceRows] = await Promise.all([
    all('events'), all('participants'), all('rides'), all('ride_passengers'), (device ? find('challenge_results', { device_id: device }) : []),
    (device ? find('cooper_results', { device_id: device }).catch(() => null) : []), (device ? find('cs_results', { device_id: device }).catch(() => null) : []), all('news'), profileMap(),
    all('media').catch(() => []), all('shirt_interest').catch(() => []), all('partners').catch(() => []),
    all('singlet_claims').catch(() => null), offSet(), unreadCount(device),
    (device ? find('profiles', { device_id: device }).catch(() => []) : []),
    all('race_results').catch(() => []),
    all('personal_records').catch(() => []),
    all('profiles').catch(() => []),
    all('ticket_posts').catch(() => null),
    all('pace_game_results').catch(() => null),
  ]);
  const dmOpen = new Set(Object.keys(profiles).filter((d) => !dmOff.has(d)));
  // naam + profielfoto per persoon; zonder profiel de naam die bij aanmelden is ingevuld
  // Elke persoon maar één keer opbouwen; bij compacte verzending gaat hij ook maar één keer mee.
  const made = new Map();
  const personSet = new WeakSet();
  const isPerson = (o) => personSet.has(o);
  const person = (deviceId, fallback) => {
    // met profiel bepaalt het profiel de naam; zonder profiel telt ook de ingevulde naam
    const key = profiles[deviceId]?.name ? deviceId : deviceId + '\u0000' + (fallback ?? '');
    let p = made.get(key);
    if (!p) { p = buildPerson(deviceId, fallback); made.set(key, p); personSet.add(p); }
    return p;
  };
  const buildPerson = (deviceId, fallback) => ({
    ...(profiles[deviceId] || {}),
    name: profiles[deviceId]?.name || fallback,
    avatar: profiles[deviceId]?.avatar || null,
    me: deviceId === device,
    dm: deviceId !== device && dmOpen.has(deviceId) ? handle(deviceId) : null, // alleen als dit lid berichten ontvangt
    bh: deviceId && deviceId !== device ? handle(deviceId) : null, // om (zichtbaar gemaakte) badges op te vragen
  });

  const shape = (e) => {
    if (e.type === 'wedstrijd') {
      const info = raceInfo(e.title) || {};
      const place = info.place || e.place;
      return { ...e, place, time: e.time || info.time || '', url: e.url || info.url || '', about: info.about || '', featured: info.featured || '', regClosed: Boolean(info.regClosed || info.soldOut), soldOut: Boolean(info.soldOut), km: kmFromBennekom(place) };
    }
    if (e.type === 'samenloop') {
      const { by, by_name, ...rest } = e.details || {};
      return { ...e, details: rest, organizer: person(by, by_name), own: by === device };
    }
    const base = DEFAULT_DETAILS[e.id] || (e.type === 'challenge' ? CHALLENGE_DETAILS : null);
    // maaltijdkeuzes van anderen nooit naar de app sturen
    const { meal_choices, ...own } = e.details || {};
    if (!base) return e.details ? { ...e, details: own } : e;
    // eigen invulling uit Beheer gaat voor; lege velden aanvullen met de standaard
    const merged = { ...base };
    for (const [k, v] of Object.entries(own)) if (v) merged[k] = v;
    return { ...e, details: merged };
  };
  const list = withTrainings(events).map(shape);
  // afgelopen trainingen en events met hun aanwezigen, om terug te kijken
  const past = pastEvents(events, [...participants, ...(paceRows || []).map((r) => ({ event_id: 'training-' + r.game_id }))]).map(shape);
  const ids = new Set([...list, ...past].map((e) => e.id));

  const counts = {};
  const names = {};
  const goals = {}; // richttijden per wedstrijd: [{ p, d, s }]
  const goalsReady = participants.some((p) => 'goal_seconds' in p) || participants.length === 0;
  const mine = {};
  const myMeal = {};
  const myPay = {};
  const rawById = Object.fromEntries(events.map((e) => [e.id, e]));
  for (const p of participants) {
    if (!ids.has(p.event_id)) continue;
    counts[p.event_id] = (counts[p.event_id] || 0) + 1;
    (names[p.event_id] ||= []).push(person(p.device_id, p.name));
    if (p.goal_distance && device && profiles[device]) (goals[p.event_id] ||= []).push({ p: person(p.device_id, p.name), d: p.goal_distance, s: p.goal_seconds || null });
    if (p.device_id === device) {
      mine[p.event_id] = profiles[device]?.name || p.name;
      const m = mealOf(p, rawById[p.event_id]);
      if (m) myMeal[p.event_id] = m;
      if (eventPrice(rawById[p.event_id])) myPay[p.event_id] = { paid: Boolean(p.paid), reported: Boolean(p.paid_reported_at) };
    }
  }

  const rideMap = {};
  for (const r of rides) {
    if (!ids.has(r.event_id)) continue;
    const pax = passengers.filter((p) => p.ride_id === r.id);
    (rideMap[r.event_id] ||= []).push({
      id: r.id, driver: person(r.device_id, r.driver), from: r.from_place, time: r.depart_time, seats: r.seats,
      passengers: pax.map((p) => person(p.device_id, p.name)),
      left: r.seats - pax.length,
      mine: r.device_id === device,
      joined: pax.some((p) => p.device_id === device),
    });
  }

  const state = {
    // je eigen profiel, met je persoonlijke instellingen (alleen voor jezelf)
    me: profiles[device] ? { ...profiles[device], prefs: ownRows?.[0]?.prefs || {} } : null,
    unread,
    dmOpen: dmOpen.has(device),
    // kortingscodes alleen voor leden die zich hebben aangemeld
    partners: partners.sort((a, b) => (a.sort || 0) - (b.sort || 0)).map((p) => (profiles[device] ? p : { ...p, code: '', locked: Boolean(p.code) })),
    media: media.sort((a, b) => String(b.published || '').localeCompare(String(a.published || ''))),
    events: list,
    past,
    counts,
    names,
    goals,
    goalsReady,
    mine,
    myMeal,
    myPay,
    shirts: shirtRows.filter((r) => r.device_id === device).map((r) => ({ item: r.item, size: r.size, qty: r.qty, paid: Boolean(r.paid), paidReported: Boolean(r.paid_reported_at) })),
    shirtCount: shirtRows.reduce((n, r) => n + (r.qty || 1), 0),
    shirtPeople: SHIRTS.map((s) => s.id).reduce((o, it) => ({ ...o, [it]: shirtRows.filter((r) => r.item === it).map((r) => person(r.device_id, r.name)) }), {}),
    singlet: singletState(singletRows, device, person),
    rides: rideMap,
    results: results
      .filter((r) => r.device_id === device)
      .map((r) => ({ id: r.id, name: r.name, edition: r.edition, seconds: r.seconds, date: r.created_at, mine: true }))
      .sort((a, b) => a.seconds - b.seconds),
    // coopertests van dit lid (null = tabel nog niet aangemaakt, draai 028_coopertest.sql)
    cooper: cooperRows === null ? null : cooperRows
      .map((r) => ({ id: r.id, date: r.test_date, meters: r.meters }))
      .sort((a, b) => String(a.date).localeCompare(String(b.date))),
    // Blinde drempel: ranglijst per training (null = tabel nog niet aangemaakt, draai 042_blinde_drempel.sql).
    // Rondetijden gaan alleen naar het lid zelf; anderen zien naam, percentage en aantal rondes.
    paceGame: paceRows === null ? null : paceRows.reduce((acc, r) => {
      (acc[r.game_id] ||= []).push({ p: person(r.device_id, r.name), score: score(r.laps), rounds: r.laps.length, ...(r.device_id === device ? { laps: r.laps } : {}) });
      return acc;
    }, {}),
    // CS-tests van dit lid (null = tabel nog niet aangemaakt, draai 033_cs_test.sql)
    cs: csRows === null ? null : csRows
      .map((r) => ({ id: r.id, date: r.test_date, d3: r.d3, d12: r.d12 }))
      .sort((a, b) => String(a.date).localeCompare(String(b.date))),
    // wedstrijduitslagen (voor 'Mijn wedstrijden' op profielen; de app toont bewust geen ranglijst per wedstrijd)
    raceResults: device && profiles[device] ? raceRows.filter((r) => profiles[r.device_id]).reduce((acc, r) => {
      (acc[r.event_id] ||= []).push({ p: person(r.device_id), d: r.distance, s: r.seconds, src: r.source });
      return acc;
    }, {}) : {},
    // All-time PR's: die van jezelf altijd, van anderen alleen als ze ze zichtbaar hebben (per handle)
    prs: device && profiles[device] ? (() => {
      const hidden = new Set(allProfiles.filter((x) => x.prefs?.prsHidden).map((x) => x.device_id));
      const out = {};
      for (const r of prRows) {
        if (!profiles[r.device_id]) continue;
        const me = r.device_id === device;
        if (!me && hidden.has(r.device_id)) continue;
        (out[me ? 'me' : handle(r.device_id)] ||= []).push({ d: r.distance, s: r.seconds, date: r.run_date || null, url: r.strava_url || null, src: r.source || 'manual' });
      }
      return out;
    })() : {},
    // Kaartjesmarkt: open oproepen tot en met de racedag (null = tabel ontbreekt nog, 040_kaartjes.sql)
    tickets: ticketRows === null || !device || !profiles[device] ? null : (() => {
      const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date());
      const old = new Date(Date.now() - 90 * 864e5).toISOString();
      return ticketRows
        .filter((t) => t.status === 'open' && profiles[t.device_id] && (t.race_date ? String(t.race_date).slice(0, 10) >= today : String(t.created_at) >= old))
        .sort((a, b) => String(a.race_date || '9999').localeCompare(String(b.race_date || '9999')) || String(b.created_at).localeCompare(String(a.created_at)))
        .map((t) => ({ id: t.id, kind: t.kind, eventId: t.event_id || null, title: t.title, date: t.race_date ? String(t.race_date).slice(0, 10) : null,
          distance: t.distance || '', price: t.price == null ? null : Number(t.price), note: t.note || '', created: t.created_at, mine: t.device_id === device, p: person(t.device_id) }));
    })(),
    news: news.sort((a, b) => String(b.published_at).localeCompare(String(a.published_at))),
  };
  return packed ? pack(state, isPerson) : state;
}

function singletState(rows, device, person) {
  if (!rows) return { ready: false };
  const batch = rows.filter((r) => r.batch === SINGLET.batch).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
  const left = Object.fromEntries(Object.entries(SINGLET.stock).map(([s, n]) => [s, Math.max(0, n - batch.filter((r) => r.size === s).length)]));
  const mine = batch.find((r) => r.device_id === device);
  return {
    ready: true,
    left,
    total: Object.values(SINGLET.stock).reduce((a, b) => a + b, 0),
    claimed: batch.length,
    mine: mine ? { size: mine.size, status: mine.status, paidReported: Boolean(mine.paid_reported_at) } : null,
    people: batch.map((r) => person(r.device_id, r.name)),
  };
}
