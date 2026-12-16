// BenneKOM badges: de catalogus en de berekening. Werkt in de app én op de server (geen database hier).
// Een badge verdien je met een bevestigde aanwezigheid (via Strava of inchecken), niet met alleen "ik ben erbij".
import { CLUB, trainingKind } from './club';

export const TIERS = {
  brons: { name: 'Gewoon', c1: '#EDBB90', c2: '#9A5F37' },
  zilver: { name: 'Zeldzaam', c1: '#DCEBF0', c2: '#7E9EAD' },
  episch: { name: 'Episch', c1: '#CDA8FF', c2: '#6A3BB5' },
  legend: { name: 'Legendarisch', c1: '#FFE38C', c2: '#C98C14' },
};
export const TIER_ORDER = ['legend', 'episch', 'zilver', 'brons'];

export const CATEGORIES = [
  ['club', 'Clubgenoot', 'Laat zien wie je bent.'],
  ['dinsdag', 'Dinsdagstempels', 'Elke clubtraining op dinsdag telt.'],
  ['reeks', 'Training & reeksen', 'Voor wie blijft komen, ook in de kou.'],
  ['5k', '5k Challenge', 'De maandelijkse 5km Challenge.'],
  ['samen', 'Samen lopen', 'Ook buiten de dinsdag samen op pad.'],
  ['events', 'Specials', 'Eén datum, één badge. Daarna gaat hij op slot.'],
  ['diehard', 'Diehard', 'Alleen voor wie heel vaak komt.'],
];

// shape: medal | hex | diamond | shield. need = aantal voor de voortgangsbalk.
export const BADGES = [
  { id: 'gezicht-van-de-club', name: 'Gezicht van de Club', cat: 'club', tier: 'zilver', shape: 'hex', icon: 'users', tag: 'PROFIEL', need: 6, crit: 'Je profiel helemaal ingevuld: een profielfoto en alle vijf de kennismakingsvragen.' },
  { id: 'eerste-dinsdag', name: 'Eerste Dinsdag', cat: 'dinsdag', tier: 'brons', shape: 'medal', num: '1', tag: 'DINSDAG', need: 1, crit: 'Aangesloten bij BenneKOM en je eerste dinsdag met clubgenoten gelopen.' },
  { id: 'vaste-prik', name: 'Vaste Prik', cat: 'dinsdag', tier: 'brons', shape: 'medal', num: '10', tag: 'DINSDAG', need: 10, crit: '10 dinsdagtrainingen gelopen.' },
  { id: 'dinsdagdier', name: 'Dinsdagdier', cat: 'dinsdag', tier: 'zilver', shape: 'medal', num: '25', tag: 'DINSDAG', need: 25, crit: '25 dinsdagtrainingen gelopen.' },
  { id: 'clubicoon', name: 'Clubicoon', cat: 'dinsdag', tier: 'episch', shape: 'medal', num: '50', tag: 'DINSDAG', need: 50, crit: '50 dinsdagtrainingen gelopen.' },
  { id: 'legende', name: 'BenneKOM Legende', cat: 'dinsdag', tier: 'legend', shape: 'medal', num: '100', tag: 'DINSDAG', need: 100, crit: '100 dinsdagtrainingen. Hall of fame.' },
  { id: 'mythe', name: 'BenneKOM Mythe', cat: 'dinsdag', tier: 'legend', shape: 'medal', num: '200', tag: 'DINSDAG', need: 200, crit: '200 dinsdagtrainingen. Daar wordt over verteld.' },

  { id: 'intervaltijger', name: 'Intervaltijger', cat: 'reeks', tier: 'brons', shape: 'hex', icon: 'bolt', tag: 'INTERVAL', need: 10, crit: '10 intervaltrainingen op dinsdag.' },
  { id: 'ijzeren-reeks', name: 'IJzeren Reeks', cat: 'reeks', tier: 'zilver', shape: 'hex', icon: 'flame', tag: '8 OP RIJ', need: 8, crit: '8 dinsdagtrainingen op rij, geen enkele gemist.' },
  { id: 'winterhard', name: 'Winterhard', cat: 'reeks', tier: 'zilver', shape: 'hex', icon: 'snow', tag: 'WINTER', need: 10, crit: '10 dinsdagtrainingen in één winter (november tot en met februari).' },
  { id: 'jaarrond', name: 'Jaarrond', cat: 'reeks', tier: 'episch', shape: 'hex', icon: 'star', tag: '12 MND', need: 12, crit: '12 maanden op rij minstens één clubtraining.' },

  { id: 'zes-5k', name: 'Vaste Challenger', cat: '5k', tier: 'zilver', shape: 'diamond', icon: 'flag', tag: '6 / JAAR', need: 6, crit: 'Bij 6 maandelijkse 5km Challenges in één kalenderjaar aanwezig.' },
  { id: 'acht-5k', name: 'Challenge-Fanaat', cat: '5k', tier: 'legend', shape: 'diamond', icon: 'crown', tag: '8 / JAAR', need: 8, crit: 'Bij 8 maandelijkse 5km Challenges in één kalenderjaar aanwezig.' },
  { id: 'pr-jager', name: 'PR-Jager', cat: '5k', tier: 'zilver', shape: 'diamond', icon: 'mountain', tag: 'PR', crit: 'Op de 5km Challenge sneller dan je beste tijd op alle 5km Challenges daarvoor.' },
  { id: 'haas', name: 'Haas', cat: '5k', tier: 'zilver', shape: 'diamond', icon: 'heart', tag: 'HAAS', crit: 'Iemand binnen de BenneKOM community naar een strakke tijd op de 5km Challenge geholpen. Toegekend door de club.' },

  // Samen lopen buiten de dinsdag (loopjes uit de agenda, tab Samen lopen)
  { id: 'gangmaker', name: 'Gangmaker', cat: 'samen', tier: 'zilver', shape: 'hex', icon: 'pin', tag: 'GEPLAND', crit: 'Zelf een loopje buiten de dinsdag georganiseerd in de app, en het samen met minstens één clubgenoot gelopen.' },
  { id: 'aanhaker', name: 'Aanhaker', cat: 'samen', tier: 'brons', shape: 'hex', icon: 'users', tag: 'SAMEN', crit: 'Aangehaakt bij een loopje buiten de dinsdag dat een clubgenoot in de app organiseerde.' },

  // Diehard: zwaar te halen, met een eigen vorm (rozet)
  { id: 'onbreekbaar', name: 'Onbreekbaar', cat: 'diehard', tier: 'legend', shape: 'burst', icon: 'chain', tag: '25 OP RIJ', need: 25, crit: '25 dinsdagen op rij met de club gelopen. Een half jaar lang elke week.' },
  { id: 'volle-jaargang', name: 'Volle Jaargang', cat: 'diehard', tier: 'episch', shape: 'burst', icon: 'calendar', tag: '40 / JAAR', need: 40, crit: '40 dinsdagen in één kalenderjaar.' },
  { id: 'ijstijd', name: 'IJstijd', cat: 'diehard', tier: 'episch', shape: 'burst', icon: 'snow', tag: 'NOV–FEB', need: 17, crit: 'In één winter alle dinsdagen van november tot en met februari gelopen.' },
  { id: 'km-500', name: '500 Clubkilometers', cat: 'diehard', tier: 'zilver', shape: 'burst', icon: 'road', tag: '500 KM', need: 500, unit: 'km', crit: '500 kilometer gelopen op clubdinsdagen.' },
  { id: 'km-1000', name: '1000 Clubkilometers', cat: 'diehard', tier: 'legend', shape: 'burst', icon: 'road', tag: '1000 KM', need: 1000, unit: 'km', crit: '1000 kilometer gelopen op clubdinsdagen.' },
  { id: 'pr-machine', name: 'PR-Machine', cat: '5k', tier: 'legend', shape: 'burst', icon: 'rocket', tag: '3× PR', need: 3, crit: '3 keer achter elkaar op de 5km Challenge een nieuw PR. De zwaarste van allemaal.' },

  { id: 'backyard-2026', name: 'Backyard Run 2026', cat: 'events', tier: 'legend', shape: 'shield', icon: 'loop', tag: '2026', crit: 'Meegelopen op het 1-jarig jubileum, 31 oktober 2026.' },
  { id: 'kerstboomloop-2025', name: 'Kerstboomloop 2025', cat: 'events', tier: 'episch', shape: 'shield', icon: 'tree', tag: 'KERST 2025', crit: 'Kerstboomloop, 23 december 2025. Start en finish aan de Selterskampweg.' },
  { id: 'carbo-loader', name: 'Carbo Loader', cat: 'events', tier: 'episch', shape: 'shield', icon: 'pasta', tag: 'PASTA RUN', crit: 'Run Pasta Run, 17 november 2026. Eerst lopen, dan eten.' },
  { id: 'kersttrui-2026', name: 'Kerst-Challenger', cat: 'events', tier: 'episch', shape: 'shield', icon: 'sweater', tag: 'KERST 2026', crit: 'De Kerst-editie van de 5km Challenge gelopen, op Tweede Kerstdag 2026. Het liefst in een foute kersttrui!' },
  // verborgen: de Run-Dip-Run van 19 december gaat niet door (zie CANCELLED). Nieuwe datum? Pas de datum aan en haal 'secret' weg.
  { id: 'ijsbeer', name: 'IJsbeer', cat: 'events', tier: 'episch', shape: 'shield', icon: 'drop', tag: 'DIP 2026', secret: true, crit: 'Run-Dip-Run, 19 december 2026. Rennen, Rijn in, terugrennen.' },
  // secret: wie hem niet heeft, ziet hem niet (hij is niet meer te halen)
  { id: 'founding-member', name: 'Van het Eerste Uur', cat: 'events', tier: 'legend', shape: 'shield', icon: 'star', tag: 'EST. 2025', secret: true, crit: 'Liep al met de club vóór oktober 2025. Deze krijgt niemand meer.' },
];
export const BADGE = Object.fromEntries(BADGES.map((b) => [b.id, b]));
// Wat telt voor 'Gezicht van de Club': profielfoto + de vijf kennismakingsvragen
export const PROFILE_FIELDS = ['photo_path', 'member_since', 'best_run', 'song', 'work', 'fun_fact'];
export const profileFilled = (p) => (p ? PROFILE_FIELDS.filter((k) => String(p[k] || '').trim()).length : 0);

// Badges die alleen Beheer kan toekennen (Strava kan dit niet zien)
export const MANUAL_ONLY = ['haas'];

// Events met een eigen badge. Telt via Strava (loopje op die dag, in dat tijdvak, in de buurt van Bennekom)
// of via inchecken bij het event in de app (eventIds). Nieuw event met badge? Voeg hem hier en in BADGES toe.
export const BADGE_EVENTS = [
  { key: 'backyard-2026', date: '2026-10-31', from: '07:00', to: '21:00', eventIds: [], badges: ['backyard-2026'] },
  { key: 'kerstboomloop-2025', date: '2025-12-23', from: '19:30', to: '21:30', eventIds: [], badges: ['kerstboomloop-2025'], replacesTraining: true },
  { key: 'pasta-run', date: '2026-11-17', from: '17:15', to: '19:45', eventIds: ['pasta-run'], badges: ['carbo-loader'], replacesTraining: true },
  { key: 'run-dip-run', date: '2026-12-19', from: '06:00', to: '21:00', eventIds: ['run-dip-run'], badges: ['ijsbeer'] },
  // Kerst-editie van de 5km Challenge (start rond 9:00): via Strava, of door Beheer toegekend
  { key: 'kerst-challenge-2026', date: '2026-12-26', from: '08:30', to: '12:00', eventIds: ['challenge-2026-12'], badges: ['kersttrui-2026'] },
];

export const CLUB_START = '2025-07-01'; // vanaf hier zoekt de app naar clubtrainingen
// Dinsdagen zonder clubtraining (bijv. kerst). Die breken geen reeks en tellen niet mee voor IJstijd.
export const NO_TRAINING = [];
// 5km Challenges die zijn doorgegaan (vóór ze als event in de app stonden). Leeg = alleen de Challenges uit de app
// en die waar je zelf was; vul aan voor een eerlijke Challenge-Reeks.
export const PAST_CHALLENGES = ['2025-10-25', '2026-06-20', '2026-07-25', '2026-09-26', '2026-10-24'];
// Intervaltrainingen van vóór het vaste wisselschema (vanaf 10 november 2026 gaat het om de week vanzelf).
// Uit de Strava-beschrijvingen van de trainer. Mist er een? Zet de datum erbij.
export const INTERVAL_DATES = [
  '2025-09-30', '2025-10-14', '2025-11-04', '2025-11-18', '2025-12-02', '2025-12-16',
  '2026-01-13', '2026-01-27', '2026-02-10', '2026-02-24', '2026-04-14', '2026-04-28',
  '2026-05-12', '2026-06-30', '2026-07-14', '2026-08-25', '2026-09-08', '2026-10-20',
];

const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const weekday = (iso) => new Date(iso + 'T12:00:00Z').getUTCDay();
const lastSaturday = (iso) => weekday(iso) === 6 && addDays(iso, 7).slice(0, 7) !== iso.slice(0, 7);

// Is dit een clubtrainingsdag (dinsdag)?
export const isClubDay = (iso) => iso >= CLUB_START && weekday(iso) === CLUB.trainingDay;

// Alle dagen met een clubtraining, van de start van de club t/m `today`
export function trainingDates(today) {
  const out = [];
  for (let d = CLUB_START; d <= today; d = addDays(d, 1)) if (isClubDay(d) && !NO_TRAINING.includes(d)) out.push(d);
  return out;
}
// Interval of duurloop: vanaf intervalFrom om de week, daarvoor volgens INTERVAL_DATES.
export const kindOf = (iso) => (iso >= CLUB.intervalFrom ? trainingKind(iso) : INTERVAL_DATES.includes(iso) ? 'interval' : 'duurloop');

/**
 * Bereken alle badges voor één lid.
 * log: [{ key, date, source }]  — key 'training-JJJJ-MM-DD', 'event:<key>' of 'award:<badgeId>'
 * challenges: [{ date: 'JJJJ-MM-DD', seconds }] — 5km Challenge-tijden (Strava + zelf ingevuld)
 * memberSince: niet meer gebruikt (Van het Eerste Uur gaat op aanwezigheid)
 */
export function computeBadges({ log = [], challenges = [], challengeDays = [], memberSince = '', profile = null, today }) {
  const trainings = [...new Set(log.filter((l) => l.key.startsWith('training-')).map((l) => l.key.slice(9)))].sort();
  const firstSource = {};
  for (const l of log) if (!firstSource[l.key] || l.source === 'strava') firstSource[l.key] = l.source;
  const events = Object.fromEntries(log.filter((l) => l.key.startsWith('event:')).map((l) => [l.key.slice(6), l.date]));
  const awards = Object.fromEntries(log.filter((l) => l.key.startsWith('award:')).map((l) => [l.key.slice(6), l.date]));
  const res = {};
  // from: begin van de periode waarin je hem haalde (reeksen, winters, jaren)
  const set = (id, date, have, need, from) => { res[id] = { earned: Boolean(date), date: date || null, have: have ?? null, ...(need ? { need } : {}), ...(date && from ? { from } : {}) }; };
  const nth = (list, n) => (list.length >= n ? list[n - 1] : null);

  // Dinsdagstempels
  for (const b of BADGES.filter((x) => x.cat === 'dinsdag')) set(b.id, nth(trainings, b.need), Math.min(trainings.length, b.need));

  // Interval / duur
  const intervals = trainings.filter((d) => kindOf(d) === 'interval');
  set('intervaltijger', nth(intervals, 10), Math.min(intervals.length, 10));

  // Reeks: opeenvolgende clubdinsdagen
  const all = trainingDates(today);
  const went = new Set(trainings);
  // eerste reeks van n dinsdagen op rij: [begin, eind], plus de lopende reeks
  const streak = (n) => {
    let r = 0, start = null, hit = null;
    for (const d of all) {
      if (went.has(d)) { if (r === 0) start = d; r++; if (r === n && !hit) hit = [start, d]; }
      else if (d < today) r = 0; // vandaag nog niet geweest breekt de reeks niet
    }
    return { hit, cur: r };
  };
  const s8 = streak(8);
  set('ijzeren-reeks', s8.hit?.[1], Math.min(s8.hit ? 8 : s8.cur, 8), null, s8.hit?.[0]);
  // Onbreekbaar: 25 op rij
  const s25 = streak(25);
  set('onbreekbaar', s25.hit?.[1], Math.min(s25.hit ? 25 : s25.cur, 25), null, s25.hit?.[0]);

  // Volle Jaargang: 40 in één kalenderjaar
  const perYear = {};
  for (const d of trainings) (perYear[d.slice(0, 4)] ||= []).push(d);
  const fullJaar = Object.values(perYear).find((l) => l.length >= 40);
  set('volle-jaargang', fullJaar ? fullJaar[39] : null, Math.min((perYear[today.slice(0, 4)] || []).length, 40), null, fullJaar?.[0]);

  // IJstijd: een hele winter (nov t/m feb) geen dinsdag gemist
  const seasonOf = (d) => { const m = +d.slice(5, 7); return m >= 11 ? +d.slice(0, 4) : m <= 2 ? +d.slice(0, 4) - 1 : null; };
  const seasons = {};
  for (const d of all) { const y = seasonOf(d); if (y != null) (seasons[y] ||= []).push(d); }
  let iceDate = null, iceFrom = null;
  for (const [y, days] of Object.entries(seasons)) {
    const over = today > `${+y + 1}-02-28`;
    if (over && days.length && days.every((d) => went.has(d)) && !iceDate) { iceDate = days[days.length - 1]; iceFrom = days[0]; }
  }
  const curSeason = seasonOf(today) ?? (+today.slice(5, 7) >= 3 ? +today.slice(0, 4) : null);
  const curDays = (seasons[curSeason] || []);
  const allCur = [];
  for (let d = `${curSeason}-11-01`; d <= `${curSeason + 1}-02-29`.replace('-02-29', '-02-28'); d = addDays(d, 1)) if (isClubDay(d) && !NO_TRAINING.includes(d)) allCur.push(d);
  set('ijstijd', iceDate, curDays.every((d) => went.has(d)) ? curDays.length : 0, iceDate ? null : allCur.length || 17, iceFrom);

  // Clubkilometers: afstand van alle clubdinsdagen
  const kmByKey = {};
  for (const l of log) if (l.key.startsWith('training-') && l.distance) kmByKey[l.key] = Math.max(kmByKey[l.key] || 0, l.distance / 1000);
  let kmSum = 0, km500 = null, km1000 = null;
  for (const d of trainings) {
    kmSum += kmByKey['training-' + d] || 0;
    if (kmSum >= 500 && !km500) km500 = d;
    if (kmSum >= 1000 && !km1000) km1000 = d;
  }
  set('km-500', km500, Math.min(Math.floor(kmSum), 500));
  set('km-1000', km1000, Math.min(Math.floor(kmSum), 1000));

  // Winterhard: 10 dinsdagen binnen één winter (nov t/m feb); elke winter begint de teller opnieuw
  const winterOf = (d) => { const m = +d.slice(5, 7), y = +d.slice(0, 4); return m >= 11 ? y : m <= 2 ? y - 1 : null; };
  const winters = {};
  for (const d of trainings) { const w = winterOf(d); if (w != null) (winters[w] ||= []).push(d); }
  const hardWinter = Object.keys(winters).sort().find((w) => winters[w].length >= 10);
  const nowWinter = winterOf(today) ?? +today.slice(0, 4); // buiten de winter: de komende winter
  set('winterhard', hardWinter ? winters[hardWinter][9] : null, Math.min((winters[nowWinter] || []).length, 10), null, hardWinter ? winters[hardWinter][0] : null);

  // Jaarrond: 12 maanden op rij
  const months = [...new Set(trainings.map((d) => d.slice(0, 7)))].sort();
  let mRun = 0, mBest = 0, yearDate = null, prev = null, mStart = null, yearFrom = null;
  for (const m of months) {
    const next = prev && addDays(prev + '-15', 31).slice(0, 7);
    mRun = prev && next === m ? mRun + 1 : 1;
    if (mRun === 1) mStart = m;
    if (mRun > mBest) mBest = mRun;
    if (mRun === 12 && !yearDate) { yearDate = trainings.find((d) => d.startsWith(m)); yearFrom = trainings.find((d) => d.startsWith(mStart)); }
    prev = m;
  }
  const thisMonth = today.slice(0, 7);
  const curMonths = months.length && (months[months.length - 1] === thisMonth || addDays(months[months.length - 1] + '-15', 31).slice(0, 7) === thisMonth) ? mRun : 0;
  set('jaarrond', yearDate, Math.min(yearDate ? 12 : curMonths, 12), null, yearFrom);

  // 5km Challenge: alleen Challenges waar je echt was (in een groep op de Challenge-zaterdag over het segment)
  const chDates = [...new Set(log.filter((l) => l.key.startsWith('challenge-')).map((l) => l.key.slice(10)))].sort();
  // 6 en 8 Challenges binnen één kalenderjaar
  const chYear = {};
  for (const d of chDates) (chYear[d.slice(0, 4)] ||= []).push(d);
  const inYear = (n) => { const y = Object.keys(chYear).sort().find((k) => chYear[k].length >= n); return y ? [chYear[y][0], chYear[y][n - 1]] : [null, null]; };
  const thisYearCh = (chYear[today.slice(0, 4)] || []).length;
  const [f6, d6] = inYear(6), [f8, d8] = inYear(8);
  set('zes-5k', d6, Math.min(thisYearCh, 6), null, f6);
  set('acht-5k', d8, Math.min(thisYearCh, 8), null, f8);
  // PR: per Challenge je beste tijd op het segment die dag
  const bestOn = {};
  for (const c of challenges) if (chDates.includes(c.date) && (!bestOn[c.date] || c.seconds < bestOn[c.date])) bestOn[c.date] = c.seconds;
  let fastest = Infinity, prDate = null, n = 0;
  for (const d of chDates) {
    if (bestOn[d] == null) continue;
    if (n > 0 && bestOn[d] < fastest && !prDate) prDate = d;
    fastest = Math.min(fastest, bestOn[d]); n++;
  }
  set('pr-jager', prDate);
  // PR-Machine: 3 Challenges achter elkaar (waar je liep) telkens een nieuw PR
  let fast = Infinity, prRun = 0, machine = null, k = 0, prStart = null, machineFrom = null;
  for (const d of chDates) {
    if (bestOn[d] == null) continue;
    if (k > 0 && bestOn[d] < fast) { prRun++; if (prRun === 1) prStart = d; if (prRun === 3 && !machine) { machine = d; machineFrom = prStart; } } else if (k > 0) prRun = 0;
    fast = Math.min(fast, bestOn[d]); k++;
  }
  set('pr-machine', machine, Math.min(machine ? 3 : prRun, 3), null, machineFrom);

  // Samen lopen: 'samenorg:<id>' = zelf georganiseerd en gelopen, 'samen:<id>' = aangehaakt
  const firstOf = (prefix) => log.filter((l) => l.key.startsWith(prefix)).map((l) => l.date).sort()[0] || null;
  set('gangmaker', firstOf('samenorg:'));
  set('aanhaker', firstOf('samen:'));

  // Events
  for (const ev of BADGE_EVENTS) for (const id of ev.badges) set(id, events[ev.key] || null);
  // Van het Eerste Uur: met de club gelopen t/m september 2025
  set('founding-member', trainings.find((d) => d < '2025-10-01') || null);

  // Profiel: profiel = { filled, date } (aantal ingevulde onderdelen, datum van de laatste wijziging)
  const filled = profile?.filled || 0;
  set('gezicht-van-de-club', filled >= PROFILE_FIELDS.length ? (profile.date || today) : null, filled);

  // Handmatig toegekend door Beheer gaat altijd voor
  for (const [id, date] of Object.entries(awards)) if (BADGE[id]) res[id] = { ...res[id], earned: true, date: res[id]?.date || date, have: res[id]?.have ?? null };
  set('haas', awards.haas || null);

  return BADGES
    .map((b) => ({ ...b, ...(res[b.id] || { earned: false, date: null, have: null }) }))
    .filter((b) => b.earned || !b.secret); // geheime badges alleen tonen aan wie ze heeft
}

// Laatste 10 clubdinsdagen voor de reeks-weergave
export function recentTuesdays(log, today, n = 10) {
  const went = new Set(log.filter((l) => l.key.startsWith('training-')).map((l) => l.key.slice(9)));
  return trainingDates(today).slice(-n).map((d) => ({ date: d, went: went.has(d), kind: kindOf(d) }));
}

// Volgende badge om naartoe te werken: die met de meeste voortgang
export function nextBadge(list) {
  // Profiel nog niet af? Dan is dat de makkelijkste volgende badge
  const prof = list.find((b) => b.id === 'gezicht-van-de-club' && !b.earned);
  if (prof) return prof;
  return list
    .filter((b) => !b.earned && b.need > 1 && b.have != null)
    .sort((a, b) => b.have / b.need - a.have / a.need || (a.cat === 'dinsdag' ? -1 : 0) - (b.cat === 'dinsdag' ? -1 : 0) || a.need - b.need)[0] || null;
}

export const isLastSaturday = lastSaturday;
