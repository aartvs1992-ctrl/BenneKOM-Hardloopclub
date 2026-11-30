'use client';
import { useEffect, useState } from 'react';
import Icon from './Icon';

// Weer bij de training: temperatuur, kans op regen en wind op het moment van de start (Open-Meteo, gratis en zonder account)
const LAT = 51.999, LON = 5.676; // Bennekom
const URL = `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&hourly=temperature_2m,apparent_temperature,precipitation_probability,wind_speed_10m,weather_code&daily=sunset&timezone=Europe%2FAmsterdam&forecast_days=16`;
const KEY = 'bk-weather';

function kind(code) {
  if (code === 0) return ['sun', 'Helder'];
  if (code <= 2) return ['cloudsun', 'Halfbewolkt'];
  if (code === 3) return ['cloud', 'Bewolkt'];
  if (code === 45 || code === 48) return ['cloud', 'Mistig'];
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return ['snow', 'Sneeuw'];
  if (code >= 95) return ['rain', 'Onweer'];
  if (code >= 51) return code <= 57 ? ['rain', 'Motregen'] : ['rain', 'Regen'];
  return ['cloud', 'Bewolkt'];
}

// Eén korte tip, de belangrijkste eerst
export function weatherTip(w) {
  if (w.code >= 95) return 'Kans op onweer: houd de app in de gaten voor een afmelding.';
  if (w.feels <= 0) return 'Koud: handschoenen en een muts maken het een stuk fijner.';
  if (w.rain >= 60) return 'Grote kans op regen: een dun regenjasje helpt.';
  if (w.wind >= 30) return 'Stevige wind: warm rustig in de luwte op.';
  if (w.feels <= 7) return 'Fris: lange mouwen of een dun jasje.';
  if (w.temp >= 22) return 'Warm: drink vooraf genoeg en doe het rustig aan.';
  if (w.dark) return 'Het is donker: draag iets reflecterends of een lampje.';
  return 'Prima loopweer!';
}

export function pickHour(j, date, time) {
  const [h, m] = (time || '19:30').split(':').map(Number);
  const hh = String(Math.min(23, h + (m >= 30 ? 1 : 0))).padStart(2, '0');
  const i = j?.hourly?.time?.indexOf(`${date}T${hh}:00`);
  if (i == null || i < 0) return null;
  const H = j.hourly;
  const sunset = j.daily?.time ? j.daily.sunset?.[j.daily.time.indexOf(date)] : null;
  return {
    temp: Math.round(H.temperature_2m[i]), feels: Math.round(H.apparent_temperature[i]),
    rain: H.precipitation_probability?.[i] ?? 0, wind: Math.round(H.wind_speed_10m[i]), code: H.weather_code[i],
    dark: sunset ? sunset.slice(11, 16) < (time || '19:30') : false,
  };
}

export default function Weather({ date, time }) {
  const [w, setW] = useState(null);
  useEffect(() => {
    let off = false;
    const days = (new Date(date + 'T12:00:00') - new Date()) / 864e5;
    if (!date || days > 15 || days < -1) return;
    (async () => {
      let j = null;
      try { const c = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (c && Date.now() - c.at < 30 * 60e3) j = c.j; } catch {}
      if (!j) {
        try {
          const r = await fetch(URL);
          if (!r.ok) return;
          j = await r.json();
          try { sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), j })); } catch {}
        } catch { return; }
      }
      if (!off) setW(pickHour(j, date, time));
    })();
    return () => { off = true; };
  }, [date, time]);
  if (!w) return null;
  const [ico, label] = kind(w.code);
  return (
    <div className="weather" aria-label={`Weer om ${time}: ${label}, ${w.temp} graden, ${w.rain}% kans op regen, wind ${w.wind} km/u`}>
      <span className="w-main"><Icon name={w.dark && ico === 'sun' ? 'moon' : ico} /><b className="num">{w.temp}°</b><span className="w-lbl">{label}{w.feels !== w.temp ? ` · voelt als ${w.feels}°` : ''}</span></span>
      <span className="w-facts"><span><Icon name="drop" />{w.rain}%</span><span><Icon name="wind" />{w.wind} km/u</span></span>
      <span className="w-tip">{weatherTip(w)}</span>
    </div>
  );
}
