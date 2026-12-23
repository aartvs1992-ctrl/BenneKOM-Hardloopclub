'use client';
import { useEffect, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { Avatar } from '@/components/ui';
import { todayISO } from '@/lib/club';
import { PACE_MIN, PACE_MAX, PACE_DEFAULT, checkLaps, clampPace, fmt, goalTime, ownPace, parseLap, pct, rank, score } from '@/lib/paceGame';

// "2 en 3", "4 t/m 6" uit de rondes waarin een straf geldt
const span = (rounds, k) => {
  const n = rounds.flatMap((r, i) => (r === k ? [i + 1] : []));
  return n.length === 1 ? `Ronde ${n[0]}` : `Ronde ${n[0]} ${n.length === 2 ? 'en' : 't/m'} ${n[n.length - 1]}`;
};

// Vooraf: je richttijd en de straffen. Na afloop: rondetijden invullen en de ranglijst.
export default function PaceGame({ game }) {
  const { data, act } = useApp();
  const key = 'bk-pacegame-' + game.id;
  const own = ownPace(data);
  const today = todayISO();
  const started = today >= game.id, closed = today > game.closes;
  const list = data.paceGame ? rank(data.paceGame[game.id] || []) : [];
  const mine = list.find((r) => r.p.me);
  const [saved, setSaved] = useState({}); // concept op dit toestel: tempo, 6/8 en ingevulde tijden
  const [edit, setEdit] = useState(false);
  const [busy, setBusy] = useState(false);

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
  const laps = rounds.map((_, i) => saved.laps?.[i] || '');
  const secs = laps.map(parseLap);
  const problem = checkLaps(secs, game);
  const setLap = (i, v) => { const l = game.rounds.map((_, n) => saved.laps?.[n] || ''); l[i] = v; update({ laps: l }); };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    if (await act('paceGame', { gameId: game.id, laps: secs }, 'Je staat op de ranglijst')) setEdit(false);
    setBusy(false);
  };
  const change = () => { update({ laps: mine.laps.map(fmt), full: mine.laps.length === game.rounds.length }); setEdit(true); };
  const remove = async () => { setBusy(true); await act('deletePaceGame', { gameId: game.id }, 'Je tijden zijn verwijderd'); setEdit(false); setBusy(false); };

  const choice = (
    <div className="seg" role="group" aria-label="Aantal rondes">
      <button type="button" aria-pressed={full} onClick={() => update({ full: true })}>{game.rounds.length} rondes</button>
      <button type="button" aria-pressed={!full} onClick={() => update({ full: false })}>{game.short.length} rondes</button>
    </div>
  );
  const penalties = [...new Set(rounds.filter(Boolean))];

  return (
    <>
      {started && (
        <section className="section" id="ranglijst">
          <h2>{closed ? 'De uitslag' : 'Ranglijst'}</h2>
          {closed && list.filter((r) => r.place === 1).map((r, i) => (
            <div className="pg-goal" key={i}>
              <Avatar name={r.p.name} src={r.p.avatar} size={72} />
              <span className="pg-win">{r.p.name}</span>
              <span>wint met {pct(r.score)} de zak oliebollen en de eer</span>
            </div>
          ))}
          <div className="panel">
            {data.paceGame === null && <p>De ranglijst is nog niet ingesteld.</p>}
            {data.paceGame && !list.length && <p>{closed ? 'Niemand heeft tijden ingevuld.' : 'Nog niemand heeft tijden ingevuld. Wees de eerste.'}</p>}
            {list.length > 0 && (
              <ol className="pg-rank">
                {list.map((r, i) => (
                  <li key={i} className={r.p.me ? 'me' : ''}>
                    <span className="pg-n">{r.place}</span>
                    <Avatar name={r.p.name} src={r.p.avatar} size={36} />
                    <span className="pg-what"><b>{r.p.name}</b><span className="small muted">{r.rounds} rondes</span></span>
                    <b className="num">{pct(r.score)}</b>
                  </li>
                ))}
              </ol>
            )}
            <p className="small muted">Gemiddelde afwijking van je ijkronde. Het laagste percentage wint.{closed ? '' : ` Invullen kan t/m ${game.closesLabel}.`}</p>
          </div>
        </section>
      )}

      {started && !closed && data.paceGame && (
        <section className="section">
          <h2>Jouw tijden</h2>
          {mine && !edit ? (
            <div className="panel">
              <p>Je staat op plek {mine.place} met <b>{pct(mine.score)}</b>.</p>
              <p className="num small">{mine.laps.map(fmt).join(' · ')}</p>
              <div className="btn-row">
                <button type="button" className="btn btn-line btn-sm" onClick={change}>Pas aan</button>
                <button type="button" className="btn btn-line btn-sm" disabled={busy} onClick={remove}>Verwijder</button>
              </div>
            </div>
          ) : (
            <form className="panel" onSubmit={submit}>
              <p>Neem je rondetijden over van je horloge of Strava. Typ 343 voor 3:43.</p>
              {choice}
              <div className="pg-laps">
                {laps.map((v, i) => (
                  <div className="field" key={i}>
                    <label htmlFor={'pg-lap' + i}>{i ? `Ronde ${i + 1}` : 'Ronde 1 (ijk)'}</label>
                    <input
                      id={'pg-lap' + i} className="input num" inputMode="numeric" maxLength={5} autoComplete="off" placeholder="m:ss" value={v}
                      onChange={(e) => setLap(i, e.target.value)}
                      onBlur={(e) => { const t = parseLap(e.target.value); if (t !== null && fmt(t) !== e.target.value) setLap(i, fmt(t)); }}
                    />
                  </div>
                ))}
              </div>
              <p aria-live="polite">{problem ? <span className="small muted">{problem}</span> : <>Jouw afwijking: <b>{pct(score(secs))}</b></>}</p>
              <button type="submit" className="btn btn-gold" disabled={busy || Boolean(problem)}>Zet op de ranglijst</button>
              <p className="small muted">Clubgenoten zien je naam, je percentage en je aantal rondes. Je rondetijden zie je alleen zelf.</p>
            </form>
          )}
        </section>
      )}

      {!closed && (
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
      )}
    </>
  );
}
