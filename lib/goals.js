// Afstanden en richttijden bij wedstrijden (gedeeld door de kaartjesmarkt en de richttijden)

// '8 · 16,1 · 25 km (5–7 feb)' → ['8 km', '16,1 km', '25 km']; '5 km, 10 km en halve marathon' → ['5 km', '10 km', 'halve marathon']
export function distOptions(str) {
  if (!str) return [];
  const s = String(str).replace(/\([^)]*\)/g, ' ');
  const km = /km/i.test(s);
  return s.split(/\s*[·•\/;]\s*|,\s+|\s+en\s+/i).map((x) => x.trim()).filter(Boolean)
    .map((x) => (km && /^\d+([.,]\d+)?$/.test(x) ? x + ' km' : x))
    .map((x) => (/^42[.,]2|^42[.,]195/.test(x) ? 'Marathon' : /^21[.,]1|^21[.,]0975/.test(x) ? 'Halve marathon' : x)).slice(0, 8);
}

// 'Marathon' → 42195, 'halve marathon' → 21097, '16,1 km' → 16100, '10 EM' → 16093; onbekend → null
export function distMeters(label) {
  const s = String(label || '').toLowerCase();
  if (/halve/.test(s)) return 21097;
  if (/marathon/.test(s)) return 42195;
  const n = parseFloat((/(\d+(?:[.,]\d+)?)/.exec(s) || [])[1]?.replace(',', '.'));
  if (!Number.isFinite(n)) return null;
  if (/\bem\b|mijl|mile/.test(s)) return Math.round(n * 1609.34);
  if (/\bm\b/.test(s) && !/km/.test(s) && n >= 100) return Math.round(n);
  return Math.round(n * 1000);
}

// Richttijd intypen: '3:30' bij een marathon = 3 uur 30; bij een 10 km = 3 min 30 zou onzin zijn, dus 'mm:ss'
// alleen bij korte afstanden. '1:45:00' en '45:00' werken altijd.
export function parseGoal(str, meters) {
  const p = String(str || '').trim().replace(/[.,]/g, ':').split(':').filter((x) => x !== '').map((x) => parseInt(x, 10));
  if (!p.length || p.some((x) => !Number.isFinite(x) || x < 0)) return null;
  let s = null;
  if (p.length === 3) s = p[0] * 3600 + p[1] * 60 + p[2];
  else if (p.length === 2) s = (meters >= 15000 && p[0] < 10) ? p[0] * 3600 + p[1] * 60 : p[0] * 60 + p[1];
  else if (p.length === 1 && meters >= 15000 && p[0] < 10) s = p[0] * 3600;
  else if (p.length === 1) s = p[0] * 60;
  if (!s) return null;
  // grenzen: sneller dan 2:30/km of trager dan 12:00/km is vrijwel zeker een typfout
  if (meters) { const pace = s / (meters / 1000); if (pace < 150 || pace > 720) return null; }
  return s;
}

// Past een tijd (seconden) bij een afstand? Sneller dan 2:30/km of trager dan 12:00/km is vrijwel zeker een typfout
export function goalOk(s, meters) {
  if (!(s >= 60)) return false;
  if (!meters) return true;
  const pace = s / (meters / 1000);
  return pace >= 150 && pace <= 720;
}
