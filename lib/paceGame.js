// Blinde drempel: rondes op gevoel. Ronde 1 (met horloge) is je ijkronde; daarna telt hoe dicht je daarbij blijft.
// Tijdens de training heeft niemand een telefoon nodig: tijden vul je na afloop in.
// De instellingen (rondes, straffen, sluitdatum) staan per training in lib/workouts.js onder `game`.
import { cooperPaces } from './cooper';
import { csPaces } from './cs';

export const PACE_MIN = 190, PACE_MAX = 420, PACE_DEFAULT = 270; // sec/km

export const fmt = (s) => { const t = Math.round(s); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
export const clampPace = (p) => Math.min(PACE_MAX, Math.max(PACE_MIN, p));
export const goalTime = (pace, meters) => Math.round((pace * meters) / 1000);
export const pct = (x) => x.toFixed(2).replace('.', ',') + '%';

// "343", "3:43" of "3.43" → 223 seconden; onvolledig of ongeldig → null
export function parseLap(v) {
  const d = String(v || '').replace(/\D/g, '');
  if (d.length < 3 || d.length > 4) return null;
  const sec = Number(d.slice(-2));
  return sec > 59 ? null : Number(d.slice(0, -2)) * 60 + sec;
}

// Drempeltempo uit de nieuwste coopertest of CS-test van dit lid (op 5 sec afgerond), of null
export function ownPace(data) {
  const tests = [
    ...(data?.cooper || []).map((r) => ({ date: r.date, t: () => cooperPaces(r.meters).threshold })),
    ...(data?.cs || []).map((r) => ({ date: r.date, t: () => csPaces(r.d3, r.d12).threshold })),
  ].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  for (const x of tests) {
    const t = x.t();
    if (t && Number.isFinite(t[0] + t[1])) return clampPace(Math.round((t[0] + t[1]) / 10) * 5);
  }
  return null;
}

// Gemiddelde afwijking van de blinde rondes, als percentage van de ijkronde.
// Een gemiddelde en een percentage: zo zijn 6 en 8 rondes, en snel en langzaam, eerlijk te vergelijken.
export function score(laps) {
  const [ref, ...blind] = laps;
  return (blind.reduce((a, l) => a + Math.abs(l - ref), 0) / blind.length / ref) * 100;
}

// Klopt de invoer? Geeft een foutmelding terug, of null als alles goed is.
export function checkLaps(laps, game) {
  if (!Array.isArray(laps) || ![game.rounds.length, game.short.length].includes(laps.length)) return `Vul alle ${game.rounds.length} of ${game.short.length} rondes in.`;
  for (let i = 0; i < laps.length; i++) {
    if (!Number.isInteger(laps[i]) || laps[i] < 120 || laps[i] > 720) return `Vul bij ronde ${i + 1} een tijd in, bijvoorbeeld 3:43.`;
    if (Math.abs(laps[i] - laps[0]) / laps[0] > 0.3) return `Ronde ${i + 1} wijkt wel heel veel af van ronde 1. Klopt die tijd?`;
  }
  return null;
}

// Ranglijst: laagste percentage eerst. Precies gelijk = gedeelde plek.
export function rank(rows) {
  const s = [...rows].sort((a, b) => a.score - b.score);
  return s.map((r) => ({ ...r, place: s.findIndex((x) => Math.abs(x.score - r.score) < 1e-9) + 1 }));
}
