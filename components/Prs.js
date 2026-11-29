'use client';
// All-time PR's: zelf invullen op je profiel (eventueel vanuit een Strava-link), tonen op de ledenkaart.
import { useState } from 'react';
import { useApp } from './AppProvider';
import { MON } from '@/lib/content';
import { PR_DISTANCES, PR_BY_M } from '@/lib/prs';
import { timeLabel, paceLabel, parseTime } from '@/lib/raceResults';

const dLabel = (iso) => { if (!iso) return ''; const d = new Date(iso + 'T12:00:00'); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Amsterdam' });

// Alleen-lezen lijstje (ledenkaart, of je eigen kaart zoals anderen hem zien)
export function PrList({ me, h, title }) {
  const { data } = useApp();
  const list = (data?.prs?.[me ? 'me' : h] || []).slice().sort((a, b) => a.d - b.d);
  if (!list.length || (me && data?.me?.prefs?.prsHidden)) return null;
  return (
    <section className="section prs-view">
      <b>{title}</b>
      <div className="pr-grid">
        {list.map((r) => (
          <div key={r.d} className="pr-cell">
            <span className="lbl">{PR_BY_M[r.d]?.label}</span>
            <span className="num big">{timeLabel(r.s)}</span>
            <span className="small muted">{r.date ? new Date(r.date + 'T12:00:00').getFullYear() : ''}{r.url && <> · <a href={r.url} target="_blank" rel="noopener noreferrer">Strava ↗</a></>}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

// Op je eigen profiel: alle afstanden, invullen/aanpassen, zichtbaarheid
export function MyPrs() {
  const { data, local, act, toast } = useApp();
  const [edit, setEdit] = useState(null); // { d, time, date, url }
  const [busy, setBusy] = useState(false);
  if (!data?.me) return null;
  const mine = Object.fromEntries((data.prs?.me || []).map((r) => [r.d, r]));
  const hidden = Boolean(data.me.prefs?.prsHidden);
  // Sneller gelopen op een wedstrijd dan je PR? Dan stellen we hem voor.
  const evs = Object.fromEntries([...(data.past || []), ...(data.events || [])].map((e) => [e.id, e]));
  const hints = Object.entries(data.raceResults || {}).flatMap(([id, rows]) => rows.filter((r) => r.p.me && PR_BY_M[r.d] && (!mine[r.d] || r.s < mine[r.d].s)).map((r) => ({ ...r, e: evs[id] })))
    .filter((r) => r.e);

  const open = (d, preset = {}) => setEdit({ d, time: mine[d] ? timeLabel(mine[d].s) : '', date: mine[d]?.date || '', url: mine[d]?.url || '', ...preset });
  async function fromStrava() {
    setBusy(true);
    try {
      const r = await fetch('/api/strava/me', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'prFromActivity', device: local.device, url: edit.url, distance: edit.d }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Dat lukte niet.');
      setEdit((x) => ({ ...x, time: timeLabel(j.seconds), date: j.date || x.date }));
      toast(`Gevonden: ${timeLabel(j.seconds)}${j.name ? ' in "' + j.name + '"' : ''}`);
    } catch (e) { toast(e.message); } finally { setBusy(false); }
  }
  async function save(ev) {
    ev.preventDefault();
    const s = parseTime(edit.time);
    if (!s) return;
    if (await act('setPr', { distance: edit.d, seconds: s, date: edit.date, url: edit.url.trim() }, `PR op de ${PR_BY_M[edit.d].label} opgeslagen 🏆`)) setEdit(null);
  }

  return (
    <section className="section prs">
      <div className="section-head"><h2>Mijn PR&apos;s</h2></div>
      <div className="panel">
        {hints.map((r) => (
          <button key={r.e.id} className="pr-hint" onClick={() => open(r.d, { time: timeLabel(r.s), date: r.e.date, url: r.activity ? '' : (mine[r.d]?.url || '') })}>
            🏆 <b>Nieuw PR?</b> {timeLabel(r.s)} op de {r.e.title} ({PR_BY_M[r.d].label}). Tik om hem op te slaan.
          </button>
        ))}
        <div className="list pr-list">
          {PR_DISTANCES.map((d) => {
            const r = mine[d.m];
            return (
              <button key={d.m} className="row" style={{ gridTemplateColumns: '1fr auto' }} onClick={() => open(d.m)}>
                <span style={{ minWidth: 0, textAlign: 'left' }}>
                  <span className="t">{d.label}</span><br />
                  <span className="s">{r ? `${paceLabel(r.s, d.m)}${r.date ? ' · ' + dLabel(r.date) : ''}${r.src === 'strava' ? ' · uit Strava, tik om je officiële tijd in te vullen' : r.url ? ' · Strava' : ''}` : 'Nog niet ingevuld'}</span>
                </span>
                <span className={'num ' + (r ? 'race-time' : 'muted')}>{r ? timeLabel(r.s) : '+'}</span>
              </button>
            );
          })}
        </div>
        <label className="pr-toggle">
          <span><b>Zichtbaar voor clubgenoten</b><br /><span className="small muted">Op je ledenkaart. Uitzetten kan altijd.</span></span>
          <input type="checkbox" role="switch" checked={!hidden} onChange={(e) => act('prsVisible', { on: e.target.checked }, e.target.checked ? 'Je PR\'s zijn zichtbaar' : 'Je PR\'s zijn verborgen')} />
        </label>
      </div>

      {edit && (
        <div className="sheet-bg" onClick={() => setEdit(null)}>
          <form className="sheet" role="dialog" aria-modal="true" aria-label={'PR ' + PR_BY_M[edit.d].label} onClick={(e) => e.stopPropagation()} onSubmit={save}>
            <h3>PR op de {PR_BY_M[edit.d].label}</h3>
            <div className="grid2">
              <div className="field"><label htmlFor="pr-t">Tijd</label><input className="input num" id="pr-t" value={edit.time} onChange={(e) => setEdit({ ...edit, time: e.target.value })} placeholder={edit.d >= 21097 ? '1:29:30' : '18:45'} required /></div>
              <div className="field"><label htmlFor="pr-d">Datum (optioneel)</label><input className="input" id="pr-d" type="date" max={today()} value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} /></div>
            </div>
            <div className="field"><label htmlFor="pr-u">Link naar Strava (optioneel)</label>
              <input className="input" id="pr-u" value={edit.url} onChange={(e) => setEdit({ ...edit, url: e.target.value })} placeholder="https://www.strava.com/activities/…" inputMode="url" /></div>
            {edit.url.includes('strava.com/activities/') && <button type="button" className="btn btn-line btn-sm" style={{ alignSelf: 'flex-start' }} disabled={busy} onClick={fromStrava}>{busy ? 'Even zoeken…' : 'Haal tijd en datum uit Strava'}</button>}
            {parseTime(edit.time) && <p className="small muted" style={{ margin: 0 }}>Dat is {paceLabel(parseTime(edit.time), edit.d)}.</p>}
            <div className="btn-row">
              <button className="btn btn-gold" type="submit" disabled={!parseTime(edit.time)}>Opslaan</button>
              <button className="btn btn-line" type="button" onClick={() => setEdit(null)}>Annuleren</button>
              {mine[edit.d] && <button className="link small" type="button" onClick={async () => { if (await act('deletePr', { distance: edit.d }, 'PR verwijderd')) setEdit(null); }}>Verwijder</button>}
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
