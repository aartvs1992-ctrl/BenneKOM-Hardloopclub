'use client';
import { useEffect, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { PACE_MIN, PACE_MAX, PACE_DEFAULT, clampPace, fmt, goalTime, ownPace } from '@/lib/paceGame';

// "2 en 3", "4 t/m 6" uit de rondes waarin een straf geldt
const span = (rounds, k) => {
  const n = rounds.flatMap((r, i) => (r === k ? [i + 1] : []));
  return n.length === 1 ? `Ronde ${n[0]}` : `Ronde ${n[0]} ${n.length === 2 ? 'en' : 't/m'} ${n[n.length - 1]}`;
};

// Je richttijd voor de ijkronde, de spelregels en de straffen.
export default function PaceGame({ game }) {
  const { data } = useApp();
  const key = 'bk-pacegame-' + game.id;
  const own = ownPace(data);
  const [saved, setSaved] = useState({}); // eigen keuze op dit toestel: tempo en 6 of 8 rondes

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(key));
      if (s && typeof s === 'object') setSaved(s);
    } catch { /* geen opslag beschikbaar */ }
  }, [key]);
  const update = (patch) => {
    const next = { ...saved, ...patch };
    setSaved(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* dan alleen in beeld */ }
  };

  const pace = clampPace(Number(saved.pace) || own || PACE_DEFAULT);
  const full = saved.full ?? pace < 300; // vanaf 5:00/km standaard de korte variant
  const rounds = full ? game.rounds : game.short;
  const goal = goalTime(pace, game.meters);

  const choice = (
    <div className="seg" role="group" aria-label="Aantal rondes">
      <button type="button" aria-pressed={full} onClick={() => update({ full: true })}>{game.rounds.length} rondes</button>
      <button type="button" aria-pressed={!full} onClick={() => update({ full: false })}>{game.short.length} rondes</button>
    </div>
  );
  const penalties = [...new Set(rounds.filter(Boolean))];

  return (
    <section className="section">
      <h2>Zo werkt het</h2>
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
          <span className="small">Loop je ijkronde van {game.meters} m in ongeveer</span>
          <b className="num">{fmt(goal)}</b>
          <span className="small">Onthoud daarna alleen de tijd die je echt liep</span>
        </div>
        {game.rules.map(([t, x]) => <div key={t}><h3>{t}</h3><p>{x}</p></div>)}
      </div>
      <h2>De straffen</h2>
      <div className="panel">
        {choice}
        <p className="small muted">Drempel van 5:00 per km of rustiger? Dan zijn {game.short.length} rondes genoeg.</p>
        <ul className="pg-pens">
          {penalties.map((k) => {
            const q = game.penalties[k];
            return (
              <li key={k}>
                <span className="eyebrow">{span(rounds, k)}</span>
                <h3>{q.name}</h3>
                <span>5 t/m 10 sec ernaast: <b>{q.light}</b></span>
                <span>Meer dan 10 sec, of 5 sec te hard: <b>{q.heavy}</b></span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
