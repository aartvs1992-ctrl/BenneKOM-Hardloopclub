'use client';
// All-time PR's: zelf invullen op je profiel (eventueel vanuit een Strava-link), tonen op de ledenkaart.
import { useEffect, useState } from 'react';
import ShareCard from './ShareCard';
import { useApp } from './AppProvider';
import { MON } from '@/lib/content';
import { PR_DISTANCES, PR_BY_M } from '@/lib/prs';
import { timeLabel, paceLabel, parseTime } from '@/lib/raceResults';
import Icon from './Icon';
import { confetti, CountUp } from './Celebrate';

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
            <span className="lbl">{PR_BY_M[r.d]?.short}</span>
            <span className="num big">{timeLabel(r.s)}</span>
            <span className="small muted">{r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer">{r.date ? new Date(r.date + 'T12:00:00').getFullYear() : 'Strava'} ↗</a> : r.date ? new Date(r.date + 'T12:00:00').getFullYear() : ''}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

// Op je eigen profiel: compact overzicht van je ingevulde PR's; alle afstanden en zichtbaarheid onder 'PR's bewerken'
export function MyPrs() {
  const { data, local, act, toast } = useApp();
  const [mode, setMode] = useState(null); // null | 'list' | { d, time, date, url }
  const [busy, setBusy] = useState(false);
  const [sharing, setSharing] = useState(null);
  const [fresh, setFresh] = useState(null); // net verbeterd PR: { d, from } — telt af naar de nieuwe tijd met confetti
  useEffect(() => {
    if (!fresh) return;
    const cell = document.querySelector(`.pr-cell[data-d="${fresh.d}"]`);
    cell?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const a = setTimeout(() => confetti(cell), 280);
    const b = setTimeout(() => setFresh(null), 4000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [fresh]);
  if (!data?.me) return null;
  const mine = Object.fromEntries((data.prs?.me || []).map((r) => [r.d, r]));
  const filled = PR_DISTANCES.filter((d) => mine[d.m]);
  const hidden = Boolean(data.me.prefs?.prsHidden);
  // Sneller gelopen op een wedstrijd dan je PR? Dan stellen we hem voor.
  const evs = Object.fromEntries([...(data.past || []), ...(data.events || [])].map((e) => [e.id, e]));
  const hints = Object.entries(data.raceResults || {}).flatMap(([id, rows]) => rows.filter((r) => r.p.me && PR_BY_M[r.d] && (!mine[r.d] || r.s < mine[r.d].s)).map((r) => ({ ...r, e: evs[id] })))
    .filter((r) => r.e);
  const edit = typeof mode === 'object' && mode ? mode : null;
  const setEdit = (v) => setMode(v);
  const open = (d, preset = {}) => setMode({ d, time: mine[d] ? timeLabel(mine[d].s) : '', date: mine[d]?.date || '', url: mine[d]?.url || '', ...preset });

  async function fromStrava() {
    setBusy(true);
    try {
      const r = await fetch('/api/strava/me', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'prFromActivity', device: local.device, url: edit.url, distance: edit.d }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Dat lukte niet.');
      setEdit({ ...edit, time: timeLabel(j.seconds), date: j.date || edit.date });
      toast(`Gevonden: ${timeLabel(j.seconds)}${j.name ? ' in "' + j.name + '"' : ''}`);
    } catch (e) { toast(e.message); } finally { setBusy(false); }
  }
  async function save(ev) {
    ev.preventDefault();
    const s = parseTime(edit.time);
    if (!s) return;
    const prev = mine[edit.d]?.s;
    const better = !prev || s < prev;
    const gain = prev && s < prev ? prev - s : 0;
    const msg = gain ? `Nieuw PR op de ${PR_BY_M[edit.d].label}! ${gain < 60 ? gain + ' sec' : timeLabel(gain)} sneller` : `PR op de ${PR_BY_M[edit.d].label} opgeslagen`;
    if (await act('setPr', { distance: edit.d, seconds: s, date: edit.date, url: edit.url.trim() }, msg)) {
      if (better) { setMode(null); setFresh({ d: edit.d, from: prev || 0 }); } else setMode('list');
    }
  }

  return (
    <section className="section prs">
      <div className="section-head"><h3>Mijn PR&apos;s</h3><button className="link" onClick={() => setMode('list')}>{filled.length ? 'PR\'s bewerken' : '+ PR\'s invullen'}</button></div>
      {hints.map((r) => (
        <button key={r.e.id} className="pr-hint" onClick={() => open(r.d, { time: timeLabel(r.s), date: r.e.date })}>
          <Icon name="trophy" /> <b>Nieuw PR?</b> {timeLabel(r.s)} op de {r.e.title} ({PR_BY_M[r.d].label}). Tik om hem op te slaan.
        </button>
      ))}
      {filled.length ? (
        <div className="pr-grid">
          {filled.map((d) => (
            <button key={d.m} data-d={d.m} className={'pr-cell' + (fresh?.d === d.m ? ' fresh' : '')} onClick={() => open(d.m)}>
              <span className="lbl">{d.short}</span>
              <span className="num big">{fresh?.d === d.m ? <CountUp from={fresh.from} to={mine[d.m].s} fmt={(n) => timeLabel(Math.round(n))} delay={250} /> : timeLabel(mine[d.m].s)}</span>
            </button>
          ))}
        </div>
      ) : <p className="small muted" style={{ margin: 0 }}>Vul je beste tijden in, van 1 km tot de marathon.</p>}
      {filled.length > 0 && <p className="small muted" style={{ margin: 0 }}>{hidden ? <><Icon name="lock" /> Alleen voor jou zichtbaar</> : 'Zichtbaar voor clubgenoten'}{filled.some((d) => mine[d.m].src === 'strava') ? ' · tijden uit Strava kun je aanpassen naar je officiële tijd' : ''}</p>}

      {mode === 'list' && (
        <div className="sheet-bg" onClick={() => setMode(null)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label="PR's bewerken" onClick={(e) => e.stopPropagation()}>
            <h3>PR&apos;s bewerken</h3>
            <p className="note" style={{ margin: 0 }}>Je beste tijden staan in de Strava-app onder <b>Jij → Profiel → Beste pogingen</b>. Klopt een tijd hier niet, neem hem daar dan over.</p>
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
            <button className="btn btn-line" onClick={() => setMode(null)}>Klaar</button>
          </div>
        </div>
      )}

      {edit && (
        <div className="sheet-bg" onClick={() => setMode('list')}>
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
              <button className="btn btn-line" type="button" onClick={() => setMode('list')}>Terug</button>
              {mine[edit.d] && <button className="link small" type="button" onClick={async () => { if (await act('deletePr', { distance: edit.d }, 'PR verwijderd')) setMode('list'); }}>Verwijder</button>}
            </div>
            {mine[edit.d] && <button className="btn btn-line btn-sm" type="button" style={{ alignSelf: 'flex-start' }} onClick={() => { setSharing(mine[edit.d]); setMode(null); }}><Icon name="send" />Deel dit PR</button>}
            <div hidden>
            </div>
          </form>
        </div>
      )}
      {sharing && (
        <ShareCard onClose={() => setSharing(null)} card={{
          slug: 'pr-' + sharing.d, label: 'Persoonlijk record', title: PR_BY_M[sharing.d].label, time: timeLabel(sharing.s),
          sub: paceLabel(sharing.s, sharing.d), date: sharing.date ? dLabel(sharing.date) : '', photo: '/club/finish-felicitaties.jpg',
          avatar: data.me.avatar, name: data.me.name || '', initials: (data.me.name || '?').split(' ').map((x) => x[0]).slice(0, 2).join('').toUpperCase(),
          text: `Mijn PR op de ${PR_BY_M[sharing.d].label}: ${timeLabel(sharing.s)} 🏆 #BenneKOM`,
        }} />
      )}
    </section>
  );
}
