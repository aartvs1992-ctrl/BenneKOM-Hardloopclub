// All-time PR's: de afstanden en hoe we ze uit een Strava-activiteit halen.
export const PR_DISTANCES = [
  { m: 1000, label: '1 km', short: '1 km', strava: '1K' },
  { m: 1609, label: '1 Engelse mijl', short: '1 mijl', strava: '1 mile' },
  { m: 5000, label: '5 km', short: '5 km', strava: '5K' },
  { m: 10000, label: '10 km', short: '10 km', strava: '10K' },
  { m: 15000, label: '15 km', short: '15 km', strava: '15K' },
  { m: 16093, label: '10 Engelse mijl', short: '10 mijl', strava: '10 mile' },
  { m: 21097, label: 'Halve marathon', short: 'Halve', strava: 'Half-Marathon' },
  { m: 42195, label: 'Marathon', short: 'Marathon', strava: 'Marathon' },
];
export const PR_BY_M = Object.fromEntries(PR_DISTANCES.map((d) => [d.m, d]));

// "https://www.strava.com/activities/123456789" (ook strava.app.link of met /overview erachter) → 123456789
export const stravaActivityId = (url) => (/strava\.com\/activities\/(\d+)/.exec(String(url || '')) || [])[1] || null;

// De tijd voor deze afstand uit een (gedetailleerde) Strava-activiteit:
// eerst Strava's eigen 'best effort' voor die afstand, anders de hele loop als die ongeveer zo lang was.
export function timeFromActivity(a, distance) {
  const d = PR_BY_M[distance];
  const be = (a.best_efforts || []).find((x) => x.name === d?.strava);
  if (be) return be.elapsed_time;
  if (a.distance && Math.abs(a.distance - distance) / distance <= 0.05) {
    const el = a.elapsed_time || 0, mv = a.moving_time || 0;
    return mv && el > mv * 1.05 ? mv : el; // horloge in het startvak aangezet: bewegingstijd
  }
  return null;
}
