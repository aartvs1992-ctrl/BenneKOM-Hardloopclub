// Blinde drempel: rondes op gevoel, met een straf als je te ver van je doeltijd zit.
// De instellingen (rondes, straffen) staan per training in lib/workouts.js onder `game`.
import { cooperPaces } from './cooper';
import { csPaces } from './cs';

export const PACE_MIN = 190, PACE_MAX = 420, PACE_DEFAULT = 270; // sec/km

export const fmt = (s) => Math.floor(s / 60) + ':' + String(Math.round(s) % 60).padStart(2, '0');
export const clampPace = (p) => Math.min(PACE_MAX, Math.max(PACE_MIN, p));

// "343", "3:43" of "3.43" → 223 seconden; onvolledig of ongeldig → null
export function parseLap(v) {
  const d = String(v || '').replace(/\D/g, '');
  if (d.length < 3 || d.length > 4) return null;
  const sec = Number(d.slice(-2));
  return sec > 59 ? null : Number(d.slice(0, -2)) * 60 + sec;
}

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

// Uitslag van één ronde. Vanaf 5 sec te hard krijg je meteen de zware straf.
export function judge({ lap, goal, penalty, last }) {
  const diff = lap - goal, off = Math.abs(diff);
  const text = diff === 0 ? 'Precies raak' : `${off} sec te ${diff < 0 ? 'hard' : 'langzaam'}`;
  if (!penalty) return { off: 0, text: `${text}. Geijkt, geen straf.`, hit: false };
  if (off < 5) return { off, text: `${text}. ${last && off <= 2 ? 'Deel 10 burpees uit!' : 'Vrijuit!'}`, hit: false };
  return { off, text: `${text}: ${off > 10 || diff < 0 ? penalty.heavy : penalty.light}`, hit: true };
}
