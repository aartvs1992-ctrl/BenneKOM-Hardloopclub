// Wedstrijduitslagen: afstanden lezen, de wedstrijd in je Strava-loopjes vinden en tijden netjes tonen.

// "5 · 10 · 16 km" → [5000, 10000, 16000]; "42,195 km (+ 10 km …)" → [42195, 10000]
export function parseDistances(s) {
  const out = [];
  for (const m of String(s || '').matchAll(/(\d+(?:[.,]\d+)?)/g)) {
    const v = Math.round(parseFloat(m[1].replace(',', '.')) * 1000);
    if (v >= 1000 && v <= 100000 && !out.includes(v)) out.push(v);
  }
  return out;
}

// Gps meet nooit precies: kies de officiële afstand die er het dichtst bij ligt (binnen 12%), anders afgerond op 100 m
export function snapDistance(meters, official = []) {
  let best = null;
  for (const d of official) if (Math.abs(meters - d) / d <= 0.12 && (!best || Math.abs(meters - d) < Math.abs(meters - best))) best = d;
  return best || Math.round(meters / 100) * 100;
}

// Welke loop op de wedstrijddag was de wedstrijd? De langste van minstens 2,5 km: inlopen en uitlopen zijn korter.
// (De snelste kiezen ging mis als iemand die dag ook een kort, snel loopje had.)
// Een loop die je in Strava als wedstrijd markeerde (workout_type 1) gaat altijd voor. Handmatig ingevoerde
// activiteiten (zonder gps) tellen niet mee.
export function pickRace(runs) {
  const ok = runs.filter((a) => /run/i.test(a.sport_type || a.type || '') && !/virtual/i.test(a.sport_type || '') && !a.manual && (a.distance || 0) >= 2500);
  const tagged = ok.filter((a) => a.workout_type === 1);
  const pool = tagged.length ? tagged : ok;
  return pool.sort((a, b) => b.distance - a.distance)[0] || null;
}

// Wedstrijdtijd uit Strava: normaal de totale tijd. Maar wie zijn horloge al in het startvak aanzet (of na de
// finish vergeet te stoppen), heeft veel stilstaan in die tijd. Is de totale tijd meer dan 5% langer dan de
// bewegingstijd, dan nemen we de bewegingstijd.
export function raceSeconds(a) {
  const el = a.elapsed_time || 0, mv = a.moving_time || 0;
  return mv && el > mv * 1.05 ? mv : el;
}

export const distLabel = (m) => (m === 42195 ? 'Marathon' : m === 21097 || m === 21100 ? 'Halve marathon' : (m / 1000).toLocaleString('nl-NL', { maximumFractionDigits: 3 }) + ' km');

export function timeLabel(s) {
  s = Math.round(s);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
}

export function paceLabel(s, meters) {
  const p = Math.round(s / (meters / 1000));
  return `${Math.floor(p / 60)}:${String(p % 60).padStart(2, '0')}/km`;
}

// "33:09" of "1:02:15" → seconden
export function parseTime(str) {
  const parts = String(str || '').trim().split(/[:.]/).map((x) => parseInt(x, 10));
  if (!parts.length || parts.some((x) => !Number.isFinite(x) || x < 0)) return null;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return null;
}
