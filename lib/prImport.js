// All-time PR's automatisch uit Strava overnemen, als startwaarde.
// De publieke Strava-koppeling geeft geen lijst met je beste tijden. Daarom zoeken we in je wedstrijden,
// en alleen naar de afstand die je die keer echt liep:
// loopjes die je in Strava als wedstrijd markeerde, plus de wedstrijden die al in de app staan.
// Per keer een beperkt aantal, zodat we ruim binnen de Strava-limiet blijven; de volgende keer gaan we verder.
// Zelf ingevulde of aangepaste PR's (source 'manual') blijven altijd staan.
import { all, find, update, upsertMany } from './db';
import { get } from './strava';
import { PR_DISTANCES } from './prs';

const LIST_PAGES = 3;   // per keer hooguit 3 × 200 loopjes doorbladeren
const DETAILS = 10;     // en hooguit 10 wedstrijden in detail bekijken

export async function importPrs(device, token, getFn = get) {
  const prof = (await find('profiles', { device_id: device }))[0];
  if (!prof) return 0;
  const st = { before: null, seen: [], todo: [], done: false, ...(prof.prefs?.prImport || {}) };
  // 1. Doorbladeren (van nieuw naar oud) en wedstrijden verzamelen
  if (!st.done) {
    for (let i = 0; i < LIST_PAGES; i++) {
      const page = await getFn(token, `/athlete/activities?per_page=200${st.before ? '&before=' + st.before : ''}`);
      for (const a of page) if (a.workout_type === 1 && /run/i.test(a.sport_type || '') && !st.seen.includes(a.id) && !st.todo.includes(a.id)) st.todo.push(a.id);
      if (page.length < 200) { st.done = true; break; }
      st.before = Math.floor(new Date(page[page.length - 1].start_date).getTime() / 1000);
    }
  }
  // wedstrijden uit de app tellen ook mee
  for (const r of await find('race_results', { device_id: device }).catch(() => [])) {
    if (r.activity_id && !st.seen.includes(+r.activity_id) && !st.todo.includes(+r.activity_id)) st.todo.push(+r.activity_id);
  }
  // 2. Een paar wedstrijden in detail: Strava's 'best efforts' per afstand
  const best = {};
  for (const id of st.todo.splice(0, DETAILS)) {
    st.seen.push(id);
    let a;
    try { a = await getFn(token, `/activities/${id}`); } catch { continue; }
    for (const d of PR_DISTANCES) {
      // Alleen als de hele loop ongeveer deze afstand was (5 km-tijd uit een loop van 5 tot 5,75 km).
      // Zo wordt je snelste kilometer tijdens een 15 km of je halve marathon-tussentijd in een marathon geen 'PR'.
      if (!(a.distance >= d.m * 0.97 && a.distance <= d.m * 1.15)) continue;
      const be = (a.best_efforts || []).find((x) => x.name === d.strava);
      if (be && (!best[d.m] || be.elapsed_time < best[d.m].s)) best[d.m] = { s: be.elapsed_time, date: String(a.start_date_local || '').slice(0, 10), id };
    }
  }
  // 3. Opslaan waar het sneller is, zonder zelf ingevulde PR's aan te raken
  const have = Object.fromEntries((await find('personal_records', { device_id: device }).catch(() => [])).map((r) => [r.distance, r]));
  const rows = Object.entries(best)
    .filter(([m, b]) => !have[m] || (have[m].source === 'strava' && b.s < have[m].seconds))
    .map(([m, b]) => ({ device_id: device, distance: +m, seconds: b.s, run_date: b.date || null, strava_url: 'https://www.strava.com/activities/' + b.id, source: 'strava', updated_at: new Date().toISOString() }));
  if (rows.length) await upsertMany('personal_records', rows, ['device_id', 'distance']);
  st.seen = st.seen.slice(-2000);
  await update('profiles', { device_id: device }, { prefs: { ...(prof.prefs || {}), prImport: st } });
  return rows.length;
}
