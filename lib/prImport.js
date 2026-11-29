// All-time PR's automatisch uit Strava overnemen, als startwaarde.
// De publieke Strava-koppeling geeft geen lijst met je beste tijden, en om de beste tijden binnen een loop te zien
// moet elke loop apart worden opgevraagd. Daarom:
//  1. bladeren we door al je loopjes (goedkoop: 200 per keer) en onthouden per afstandsgroep alleen de snelste
//     kandidaten (plus alles wat je als wedstrijd markeerde);
//  2. bekijken we die kandidaten in detail, een paar per keer, en nemen per afstand Strava's snelste 'best effort'.
// Zo blijven we ruim binnen de Strava-limiet; de volgende keer (app openen of de dagelijkse ronde) gaan we verder.
// Zelf ingevulde of aangepaste PR's (source 'manual') blijven altijd staan.
import { find, update, upsertMany } from './db';
import { get } from './strava';
import { PR_DISTANCES } from './prs';

const LIST_PAGES = 4;   // per keer hooguit 4 × 200 loopjes doorbladeren
const DETAILS = 8;      // en hooguit 8 loopjes in detail bekijken
// afstandsgroepen: minimale lengte van de loop en hoeveel snelste loopjes we per groep bekijken
const BUCKETS = [['s5', 4900, 25], ['s10', 9900, 12], ['r', 0, 30], ['s21', 21000, 8], ['s1', 1000, 15]];

const isRun = (a) => /run/i.test(a.sport_type || a.type || '') && !/virtual/i.test(a.sport_type || '') && !a.manual && !a.trainer;

export async function importPrs(device, token, getFn = get) {
  const prof = (await find('profiles', { device_id: device }))[0];
  if (!prof) return 0;
  const st = { v: 2, before: null, listed: false, top: {}, todo: [], seen: [], ...(prof.prefs?.prImport?.v === 2 ? prof.prefs.prImport : {}) };

  // 1. Doorbladeren, van nieuw naar oud, en per groep de snelste kandidaten bijhouden
  if (!st.listed) {
    for (let i = 0; i < LIST_PAGES; i++) {
      const page = await getFn(token, `/athlete/activities?per_page=200${st.before ? '&before=' + st.before : ''}`);
      for (const a of page) {
        if (!isRun(a) || !(a.distance >= 1000) || !(a.moving_time > 0)) continue;
        const speed = a.distance / a.moving_time;
        for (const [k, min, cap] of BUCKETS) {
          if (k === 'r' ? a.workout_type !== 1 : a.distance < min) continue;
          const list = (st.top[k] ||= []);
          if (list.some(([id]) => id === a.id)) continue;
          list.push([a.id, Math.round(speed * 1000) / 1000]);
          list.sort((x, y) => y[1] - x[1]);
          if (list.length > cap) list.length = cap;
        }
      }
      if (page.length < 200) { st.listed = true; break; }
      st.before = Math.floor(new Date(page[page.length - 1].start_date).getTime() / 1000);
    }
    if (st.listed) {
      const ids = [];
      for (const [k] of BUCKETS) for (const [id] of st.top[k] || []) if (!ids.includes(id) && !st.seen.includes(id)) ids.push(id);
      st.todo = ids;
      // per groep de langzaamste snelheid die nog meedeed: nieuwe loopjes die sneller zijn, bekijken we later ook
      st.min = Object.fromEntries(BUCKETS.filter(([k]) => k !== 'r').map(([k, , cap]) => { const l = st.top[k] || []; return [k, l.length >= cap ? l[l.length - 1][1] : 0]; }));
      st.top = {}; // niet meer nodig
      st.newest = Math.floor(Date.now() / 1000);
    }
  } else {
    // Al eens alles doorgebladerd: alleen de nieuwe loopjes sinds de vorige keer (1 aanroep)
    const page = await getFn(token, `/athlete/activities?per_page=100&after=${st.newest || 0}`);
    for (const a of page) {
      st.newest = Math.max(st.newest || 0, Math.floor(new Date(a.start_date).getTime() / 1000));
      if (!isRun(a) || !(a.distance >= 1000) || !(a.moving_time > 0) || st.seen.includes(a.id) || st.todo.includes(a.id)) continue;
      const speed = a.distance / a.moving_time;
      const fast = a.workout_type === 1 || BUCKETS.some(([k, min]) => k !== 'r' && a.distance >= min && speed >= (st.min?.[k] || 0));
      if (fast) st.todo.push(a.id);
    }
  }
  // wedstrijden uit de app tellen ook mee
  for (const r of await find('race_results', { device_id: device }).catch(() => [])) {
    const id = +r.activity_id;
    if (id && !st.seen.includes(id) && !st.todo.includes(id)) st.todo.push(id);
  }

  // 2. Een paar kandidaten in detail: Strava's 'best efforts' per afstand (zoals Strava zelf je PR's bepaalt)
  const best = {};
  for (const id of st.todo.splice(0, DETAILS)) {
    st.seen.push(id);
    let a;
    try { a = await getFn(token, `/activities/${id}`); } catch (e) { if (/429|druk/.test(String(e.message))) { st.todo.unshift(id); st.seen.pop(); break; } continue; }
    for (const d of PR_DISTANCES) {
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
  st.seen = st.seen.slice(-300);
  await update('profiles', { device_id: device }, { prefs: { ...(prof.prefs || {}), prImport: st } });
  return rows.length;
}
