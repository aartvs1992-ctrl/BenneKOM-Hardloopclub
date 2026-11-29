'use client';
// Wedstrijduitslagen: je eigen lijstje op je profiel, en per wedstrijd hoe alle BenneKOM'ers het deden.
import { useState } from 'react';
import Link from 'next/link';
import { useApp } from './AppProvider';
import { Avatar } from './ui';
import { MON } from '@/lib/content';
import { distLabel, timeLabel, paceLabel, parseDistances, parseTime } from '@/lib/raceResults';

const dLabel = (iso) => { const d = new Date(iso + 'T12:00:00'); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
const eventsById = (data) => Object.fromEntries([...(data.past || []), ...(data.events || [])].map((e) => [e.id, e]));

// Alle uitslagen van één persoon (jij: me, een ander: zijn handle), nieuwste eerst, met PR per afstand
export function MyRaces({ me, h, title }) {
  const { data } = useApp();
  if (!data?.raceResults) return null;
  const evs = eventsById(data);
  const list = Object.entries(data.raceResults)
    .flatMap(([id, rows]) => rows.filter((r) => (me ? r.p.me : h && r.p.bh === h)).map((r) => ({ ...r, e: evs[id], id })))
    .filter((r) => r.e)
    .sort((a, b) => b.e.date.localeCompare(a.e.date));
  if (!list.length) return null;
  const best = {};
  for (const r of list) if (!best[r.d] || r.s < best[r.d]) best[r.d] = r.s;
  return (
    <section className="section races-mine">
      <div className="section-head"><b>{title}</b><span className="small muted">{list.length}</span></div>
      <div className="list">
        {list.map((r) => (
          <Link key={r.id} className="row race-row" href={'/event/' + r.id}>
            <span style={{ minWidth: 0 }}>
              <span className="t">{r.e.title}{best[r.d] === r.s && list.filter((x) => x.d === r.d).length > 1 && <span className="tag special" style={{ marginLeft: 8 }}>PR</span>}</span><br />
              <span className="s">{dLabel(r.e.date)} · {distLabel(r.d)} · {paceLabel(r.s, r.d)}{r.src === 'strava' ? ' · via Strava' : ''}</span>
            </span>
            <span className="num race-time">{timeLabel(r.s)}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

// Op de wedstrijdpagina (na afloop): alle BenneKOM-tijden per afstand, en je eigen tijd invullen of aanpassen
export function RaceResultsBlock({ e }) {
  const { data, act } = useApp();
  const [edit, setEdit] = useState(false);
  const opts = parseDistances(e.distances);
  const rows = (data.raceResults?.[e.id] || []).slice();
  const mine = rows.find((r) => r.p.me);
  const signed = Boolean(data.mine?.[e.id]);
  const [dist, setDist] = useState(mine?.d || opts[0] || 10000);
  const [time, setTime] = useState(mine ? timeLabel(mine.s) : '');
  if (!rows.length && !signed) return null;
  const byDist = {};
  for (const r of rows) (byDist[r.d] ||= []).push(r);
  const save = async (ev) => {
    ev.preventDefault();
    const s = parseTime(time);
    if (!s) return;
    if (await act('setRace', { eventId: e.id, distance: dist, seconds: s }, 'Je tijd staat erin 🏁')) setEdit(false);
  };
  return (
    <section className="panel race-results">
      <h3>BenneKOM-uitslagen</h3>
      {Object.keys(byDist).sort((a, b) => b - a).map((d) => (
        <div key={d} className="rr-group">
          <span className="eyebrow">{distLabel(+d)}</span>
          <ol className="rr-list">
            {byDist[d].sort((a, b) => a.s - b.s).map((r, i) => (
              <li key={i} className={r.p.me ? 'me' : ''}>
                <span className="rr-pos num">{i + 1}</span>
                <Avatar name={r.p.name} src={r.p.avatar} size={30} />
                <span className="rr-name">{r.p.me ? 'Jij' : r.p.name}</span>
                <span className="rr-time num">{timeLabel(r.s)}<small>{paceLabel(r.s, r.d)}</small></span>
              </li>
            ))}
          </ol>
        </div>
      ))}
      {!rows.length && <p className="small muted" style={{ margin: 0 }}>Nog geen tijden. Vul de jouwe in, of koppel Strava: dan komt hij er vanzelf in.</p>}
      {signed && (!edit ? (
        <button className="link" style={{ alignSelf: 'flex-start' }} onClick={() => setEdit(true)}>{mine ? 'Je tijd aanpassen' : '+ Vul je tijd in'}</button>
      ) : (
        <form className="rr-form" onSubmit={save}>
          <div className="grid2">
            <div className="field"><label htmlFor="rr-d">Afstand</label>
              <select className="input" id="rr-d" value={dist} onChange={(x) => setDist(+x.target.value)}>
                {[...new Set([...opts, ...(mine ? [mine.d] : [])])].map((d) => <option key={d} value={d}>{distLabel(d)}</option>)}
              </select></div>
            <div className="field"><label htmlFor="rr-t">Tijd</label><input className="input num" id="rr-t" value={time} onChange={(x) => setTime(x.target.value)} placeholder="47:12" inputMode="numeric" required /></div>
          </div>
          <div className="btn-row">
            <button className="btn btn-gold btn-sm" type="submit" disabled={!parseTime(time)}>Opslaan</button>
            <button className="btn btn-line btn-sm" type="button" onClick={() => setEdit(false)}>Annuleren</button>
            {mine && <button className="link small" type="button" onClick={() => act('deleteRace', { eventId: e.id }, 'Tijd verwijderd')}>Verwijder</button>}
          </div>
        </form>
      ))}
    </section>
  );
}
