'use client';
import { useEffect, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { PACE_MIN, PACE_MAX, PACE_DEFAULT, clampPace, fmt, goalTime, judge, ownPace, parseLap } from '@/lib/paceGame';

// Rondes op gevoel: kies je drempeltempo, vul na elke ronde je tijd in en zie je straf.
// Tijden blijven alleen op dit toestel staan.
export default function PaceGame({ game }) {
  const { data } = useApp();
  const key = 'bk-pacegame-' + game.id;
  const own = ownPace(data);
  const [saved, setSaved] = useState({});
  const [old, setOld] = useState(null); // gewiste tijden, om terug te zetten

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(key));
      if (s && typeof s === 'object') setSaved(s);
    } catch { /* geen opslag beschikbaar */ }
  }, [key]);

  const pace = clampPace(Number(saved.pace) || own || PACE_DEFAULT);
  const full = saved.full ?? pace < 300; // vanaf 5:00/km standaard de korte variant
  const rounds = full ? game.rounds : game.short;
  const laps = Array.isArray(saved.laps) ? saved.laps : [];
  const goal = goalTime(pace, game.meters);

  const update = (patch) => {
    const next = { ...saved, ...patch };
    setSaved(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* dan alleen in beeld */ }
  };
  const setLap = (i, v) => {
    const next = Array.from({ length: game.rounds.length }, (_, n) => laps[n] || '');
    next[i] = v;
    setOld(null);
    update({ laps: next });
  };
  const wipe = () => {
    if (old) { update({ laps: old }); setOld(null); } else { setOld(laps); update({ laps: [] }); }
  };

  const results = rounds.map((r, i) => {
    const lap = parseLap(laps[i]);
    return lap === null ? null : judge({ lap, goal, penalty: game.penalties[r], last: i === rounds.length - 1 });
  });
  const blind = results.slice(1).filter(Boolean);
  const total = blind.reduce((a, r) => a + r.off, 0);

  return (
    <section className="section">
      <h2>Jouw rondes</h2>
      <div className="panel">
        <div className="field">
          <label htmlFor="pg-pace">Jouw drempeltempo: <span className="num">{fmt(pace)}</span> per km</label>
          <div className="pg-pace">
            <button type="button" className="btn btn-line" aria-label="5 seconden per km sneller" onClick={() => update({ pace: clampPace(pace - 5) })}>−</button>
            <input id="pg-pace" type="range" min={PACE_MIN} max={PACE_MAX} step="5" value={pace} aria-valuetext={fmt(pace) + ' per km'} onChange={(e) => update({ pace: Number(e.target.value) })} />
            <button type="button" className="btn btn-line" aria-label="5 seconden per km langzamer" onClick={() => update({ pace: clampPace(pace + 5) })}>+</button>
          </div>
          {own && !saved.pace && <span className="small muted">Uit je laatste test. Pas het gerust aan.</span>}
        </div>
        <div className="pg-goal" aria-live="polite">
          <span className="small">Doeltijd per ronde van {game.meters} m</span>
          <b className="num">{fmt(goal)}</b>
          <span className="small">Vrijuit van {fmt(goal - 4)} tot {fmt(goal + 4)}</span>
        </div>
        <div className="seg" role="group" aria-label="Aantal rondes">
          <button type="button" aria-pressed={full} onClick={() => update({ full: true })}>{game.rounds.length} rondes</button>
          <button type="button" aria-pressed={!full} onClick={() => update({ full: false })}>{game.short.length} rondes</button>
        </div>
        <p className="small muted">Drempel van 5:00 per km of rustiger? Dan zijn {game.short.length} rondes genoeg. Vul je tijden in als 343 voor 3:43.</p>
        <ol className="pg-rounds">
          {rounds.map((r, i) => {
            const pen = game.penalties[r];
            const res = results[i];
            return (
              <li key={i}>
                <span className="pg-n" aria-hidden="true">{i + 1}</span>
                <span className="pg-what">
                  <b>{pen ? pen.name : 'IJken met horloge'}</b>
                  {pen
                    ? <span className="small muted">5 t/m 10 sec ernaast: {pen.light}<br />Meer dan 10 sec: {pen.heavy}</span>
                    : <span className="small muted">Voel hoe drempel voelt. Geen straf.</span>}
                </span>
                <input
                  className="input num" inputMode="numeric" maxLength={5} autoComplete="off" placeholder="m:ss"
                  aria-label={`Tijd ronde ${i + 1}`} value={laps[i] || ''}
                  onChange={(e) => setLap(i, e.target.value)}
                  onBlur={(e) => { const t = parseLap(e.target.value); if (t !== null && fmt(t) !== e.target.value) setLap(i, fmt(t)); }}
                />
                <span className={'pg-res' + (res?.hit ? ' hit' : '')} role="status">{res?.text}</span>
              </li>
            );
          })}
        </ol>
        <div className="pg-total">
          <span><span className="small muted">Gemiddeld ernaast, vanaf ronde 2</span><b className="num">{blind.length ? `${(total / blind.length).toFixed(1).replace('.', ',')} sec` : 'Nog geen tijden'}</b></span>
          {(old || laps.some(Boolean)) && <button type="button" className="btn btn-line btn-sm" onClick={wipe}>{old ? 'Zet terug' : 'Wis tijden'}</button>}
        </div>
      </div>
      <div className="panel">
        {game.rules.map(([t, x]) => <div key={t}><h3>{t}</h3><p>{x}</p></div>)}
      </div>
    </section>
  );
}
