'use client';
// Wedstrijduitslagen: je eigen lijstje op je profiel, en per wedstrijd hoe alle BenneKOM'ers het deden.
import { useState } from 'react';
import ShareCard from './ShareCard';
import Icon from './Icon';
import { PR_BY_M } from '@/lib/prs';
import Link from 'next/link';
import { useApp } from './AppProvider';
import { MON } from '@/lib/content';
import { distLabel, timeLabel, paceLabel, parseDistances, parseTime } from '@/lib/raceResults';

const dLabel = (iso) => { const d = new Date(iso + 'T12:00:00'); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
const eventsById = (data) => Object.fromEntries([...(data.past || []), ...(data.events || [])].map((e) => [e.id, e]));

// Alle uitslagen van één persoon (jij: me, een ander: zijn handle), nieuwste eerst, met PR per afstand
export function MyRaces({ me, h, title, sub }) {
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
      {sub && <p className="small muted" style={{ margin: '-6px 0 0' }}>{sub}</p>}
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

// Op de wedstrijdpagina (na afloop): alleen je eigen tijd, invullen of aanpassen.
// Bewust geen ranglijst: het gaat om je eigen prestatie. Je uitslagen staan op je profiel, ook voor clubgenoten.
export function RaceResultsBlock({ e }) {
  const { data, act } = useApp();
  const mine = (data.raceResults?.[e.id] || []).find((r) => r.p.me);
  const opts = parseDistances(e.distances);
  const [edit, setEdit] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [dist, setDist] = useState(mine?.d || opts[0] || 10000);
  const [time, setTime] = useState(mine ? timeLabel(mine.s) : '');
  if (!data.mine?.[e.id] && !mine) return null;
  const save = async (ev) => {
    ev.preventDefault();
    const s = parseTime(time);
    if (!s) return;
    if (await act('setRace', { eventId: e.id, distance: dist, seconds: s }, 'Je tijd staat erin')) setEdit(false);
  };
  return (
    <section className="panel race-results">
      <h3>Jouw uitslag</h3>
      {mine && !edit && (
        <div className="rr-mine">
          <span><b>{distLabel(mine.d)}</b><br /><span className="small muted">{paceLabel(mine.s, mine.d)}{mine.src === 'strava' ? ' · via Strava' : ''}</span></span>
          <span className="num race-time">{timeLabel(mine.s)}</span>
        </div>
      )}
      {mine && !edit && <button className="btn btn-gold btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setSharing(true)}><Icon name="send" />Deel je prestatie</button>}
      {sharing && mine && (() => {
        const pr = (data.prs?.me || []).find((r) => r.d === mine.d);
        const isPr = PR_BY_M[mine.d] && (!pr || mine.s <= pr.s);
        const me = data.me || {};
        return <ShareCard onClose={() => setSharing(false)} card={{
          slug: e.id, label: isPr ? 'Persoonlijk record' : 'Mijn uitslag', title: e.title, time: timeLabel(mine.s),
          sub: `${distLabel(mine.d)} · ${paceLabel(mine.s, mine.d)}`, date: dLabel(e.date), photo: e.details?.image, album: e.title,
          avatar: me.avatar, name: me.name || '', initials: (me.name || '?').split(' ').map((x) => x[0]).slice(0, 2).join('').toUpperCase(),
          text: `${e.title}: ${timeLabel(mine.s)} op de ${distLabel(mine.d)} 🏃 #BenneKOM`,
        }} />;
      })()}
      {!mine && !edit && <p className="small muted" style={{ margin: 0 }}>Nog geen tijd. Vul hem in, of koppel Strava: dan komt hij er vanzelf in. Je uitslagen staan op je profiel.</p>}
      {!edit ? (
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
      )}
    </section>
  );
}
