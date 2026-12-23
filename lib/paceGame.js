// Blinde drempel: rondes op gevoel. Ronde 1 (met horloge) is je ijkronde; daarna probeer je die tijd steeds te herhalen.
// De instellingen (rondes, straffen) staan per training in lib/workouts.js onder `game`.
import { cooperPaces } from './cooper';
import { csPaces } from './cs';

export const PACE_MIN = 190, PACE_MAX = 420, PACE_DEFAULT = 270; // sec/km

export const fmt = (s) => { const t = Math.round(s); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
export const clampPace = (p) => Math.min(PACE_MAX, Math.max(PACE_MIN, p));
export const goalTime = (pace, meters) => Math.round((pace * meters) / 1000);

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
