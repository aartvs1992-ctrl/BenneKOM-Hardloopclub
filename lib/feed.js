// Clubfeed: wat clubgenoten de laatste weken bereikten (PR's, uitslagen, badges, foto's, nieuwe leden, drukke trainingen),
// met applaus. Alleen voor leden met een profiel, en alleen wat iemand zelf zichtbaar heeft (verborgen PR's/badges blijven weg).
import { all, allPaged, upsert, remove, fileUrl } from './db';
import { publicProfile } from './profiles';
import { handle } from './messages';
import { computeBadges, profileFilled } from './badges';
import { isChallengeDay } from './badgeScan';
import { PR_BY_M } from './prs';
import { pastEvents, todayISO } from './club';

const DAYS = 45;
const HIDE_KEY = 'meta:verberg-badges';
const ams = (ts) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date(ts));
// Maandag van de week (voor het samenvoegen van nieuwe leden)
const weekOf = (iso) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
// Badges die niet in de feed komen: 'Gezicht van de Club' schuift mee met elke profielwijziging
const NOT_IN_FEED = new Set(['gezicht-van-de-club']);
const ORDER = { race: 0, pr: 1, badge: 2, event: 3, photos: 4, join: 5 };

// Het deel dat voor iedereen gelijk is, kort bewaard zodat de feed snel opent
const cache = globalThis.__bkFeed || (globalThis.__bkFeed = { at: 0, items: null });

async function buildItems() {
  const today = todayISO();
  const since = new Date(Date.now() - DAYS * 864e5).toISOString().slice(0, 10);
  const [profiles, prs, races, events, log, efforts, photos, participants] = await Promise.all([
    all('profiles').catch(() => []), all('personal_records').catch(() => []), all('race_results').catch(() => []),
    all('events').catch(() => []), allPaged('badge_log').catch(() => []), allPaged('strava_efforts').catch(() => []),
    all('photos').catch(() => []), allPaged('participants').catch(() => []),
  ]);
  const prof = Object.fromEntries(profiles.map((p) => [p.device_id, p]));
  const who = (d) => ({ ...publicProfile(prof[d]), dev: d, bh: handle(d) });
  const evById = Object.fromEntries(events.map((e) => [e.id, e]));
  const items = [];

  // Nieuwe leden, per week samengevoegd (anders wordt de feed één lange welkomstlijst)
  const joinBy = {};
  for (const p of profiles) {
    const date = p.created_at ? ams(p.created_at) : null;
    if (date && date >= since) (joinBy[weekOf(date)] ||= []).push(p);
  }
  for (const [week, ps] of Object.entries(joinBy)) {
    ps.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    items.push({ key: 'join:' + week, type: 'join', date: ams(ps[0].created_at), ts: ps[0].created_at, n: ps.length, faces: ps.map((p) => who(p.device_id)) });
  }

  // Wedstrijduitslagen (met PR-vlag als het ook je PR is)
  const prKey = new Set(prs.map((r) => `${r.device_id}:${r.distance}:${r.seconds}`));
  const hiddenPr = new Set(profiles.filter((p) => p.prefs?.prsHidden).map((p) => p.device_id));
  const raceDone = new Set();
  for (const r of races) {
    const e = evById[r.event_id];
    if (!prof[r.device_id] || !e || e.date < since) continue;
    const isPr = !hiddenPr.has(r.device_id) && prKey.has(`${r.device_id}:${r.distance}:${r.seconds}`);
    if (isPr) raceDone.add(`${r.device_id}:${r.distance}:${r.seconds}`);
    items.push({ key: 'race:' + r.id, type: 'race', date: e.date, ts: r.created_at, p: who(r.device_id), title: e.title, eventId: e.id, d: r.distance, s: r.seconds, pr: isPr });
  }

  // Persoonlijke records (niet als ze al bij een uitslag staan)
  for (const r of prs) {
    if (!prof[r.device_id] || hiddenPr.has(r.device_id) || !PR_BY_M[r.distance]) continue;
    const date = r.run_date || (r.updated_at ? ams(r.updated_at) : null);
    if (!date || date < since || raceDone.has(`${r.device_id}:${r.distance}:${r.seconds}`)) continue;
    items.push({ key: `pr:${handle(r.device_id)}:${r.distance}:${r.seconds}`, type: 'pr', date, ts: r.updated_at, p: who(r.device_id), d: r.distance, s: r.seconds, url: r.strava_url || null });
  }

  // Badges (alleen van wie ze zichtbaar heeft), per persoon per dag samengevoegd
  const logBy = {}, effBy = {};
  for (const l of log) (logBy[l.device_id] ||= []).push(l);
  for (const e of efforts) (effBy[e.device_id] ||= []).push(e);
  const challengeDays = events.filter((e) => e.type === 'challenge' && e.date <= today).map((e) => e.date);
  for (const p of profiles) {
    const rows = (logBy[p.device_id] || []).map((r) => ({ key: r.key, date: r.date, source: r.source, distance: r.distance || 0 }));
    if (rows.some((r) => r.key === HIDE_KEY)) continue;
    const challenges = (effBy[p.device_id] || []).map((e) => ({ date: ams(e.start_date), seconds: e.elapsed_time }));
    for (const c of challenges) {
      if (isChallengeDay(c.date, events) && !rows.some((r) => r.key === 'challenge-' + c.date)) rows.push({ key: 'challenge-' + c.date, date: c.date, source: 'strava', distance: 0 });
    }
    const list = computeBadges({ log: rows, challenges, challengeDays, today, profile: { filled: profileFilled(p), date: String(p.updated_at || '').slice(0, 10) || null } });
    const byDate = {};
    for (const b of list) if (b.earned && !NOT_IN_FEED.has(b.id) && b.date && b.date >= since && b.date <= today) (byDate[b.date] ||= []).push(b);
    for (const [date, bs] of Object.entries(byDate)) {
      items.push({ key: `badge:${handle(p.device_id)}:${date}`, type: 'badge', date, p: who(p.device_id),
        badges: bs.map((b) => ({ id: b.id, name: b.name, tier: b.tier, shape: b.shape, icon: b.icon, num: b.num, tag: b.tag, cat: b.cat, crit: b.crit })) });
    }
  }

  // Foto's, per persoon per dag
  const phBy = {};
  for (const ph of photos) {
    if (!prof[ph.device_id] || !ph.created_at) continue;
    const date = ams(ph.created_at);
    if (date < since) continue;
    (phBy[ph.device_id + '|' + date] ||= []).push(ph);
  }
  for (const [k, list] of Object.entries(phBy)) {
    const [dev, date] = k.split('|');
    list.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    items.push({ key: `photos:${handle(dev)}:${date}`, type: 'photos', date, ts: list[0].created_at, p: who(dev), n: list.length,
      photos: list.slice(0, 4).map((x) => ({ id: x.id, url: fileUrl(x.path), w: x.width, h: x.height, caption: x.caption || '' })) });
  }

  // Trainingen en events die achter de rug zijn, met wie er was
  const past = pastEvents(events, participants, today, 40).filter((e) => e.date >= since && e.type !== 'wedstrijd');
  for (const e of past) {
    const ps = participants.filter((x) => x.event_id === e.id);
    if (ps.length < 3) continue;
    items.push({ key: 'event:' + e.id, type: 'event', date: e.date, ts: e.date + 'T' + (e.time || '19:30'), title: e.title, eventId: e.id, kind: e.type, n: ps.length,
      faces: ps.slice(0, 40).map((x) => (prof[x.device_id] ? who(x.device_id) : { name: x.name, avatar: null, dev: x.device_id })) });
  }

  items.sort((a, b) => b.date.localeCompare(a.date) || String(b.ts || '').localeCompare(String(a.ts || '')) || ORDER[a.type] - ORDER[b.type]);
  return items.slice(0, 80);
}

export async function feedFor(device) {
  if (!cache.items || Date.now() - cache.at > 90e3) { cache.items = await buildItems(); cache.at = Date.now(); }
  const claps = await all('feed_claps').catch(() => null);
  const profiles = await all('profiles').catch(() => []);
  const first = Object.fromEntries(profiles.map((p) => [p.device_id, p.first_name]));
  const by = {};
  for (const c of claps || []) (by[c.key] ||= []).push(c);
  // device_id gaat nooit mee naar de app; 'me' en 'bh' wel
  const strip = (p) => { if (!p) return p; const { dev, ...rest } = p; return { ...rest, me: dev === device, bh: dev && dev !== device ? rest.bh : null }; };
  return {
    ready: claps !== null, // false = tabel feed_claps ontbreekt nog (039_clubfeed.sql)
    items: cache.items.map((it) => {
      const cs = (by[it.key] || []).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
      return {
        ...it, p: strip(it.p), faces: it.faces?.map(strip),
        claps: cs.length, clapped: cs.some((c) => c.device_id === device),
        clappers: cs.slice(0, 3).map((c) => (c.device_id === device ? 'jij' : first[c.device_id] || 'iemand')),
      };
    }),
  };
}

// Na een nieuw PR, uitslag of foto: de feed meteen opnieuw opbouwen
export function feedDirty() { cache.at = 0; }

export async function clap(device, key, on) {
  if (on) await upsert('feed_claps', { key, device_id: device }, ['key', 'device_id']);
  else await remove('feed_claps', { key, device_id: device });
}

// Alleen keys uit de huidige feed mogen applaus krijgen
export async function knownKey(key) {
  if (!cache.items) { cache.items = await buildItems(); cache.at = Date.now(); }
  return cache.items.some((it) => it.key === key);
}
