'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useApp } from './AppProvider';
import { Avatar, MemberSheet } from './ui';
import Icon from './Icon';
import { distOptions, distMeters, goalOk } from '@/lib/goals';
import { timeLabel, paceLabel } from '@/lib/raceResults';

const short = (s) => { const t = timeLabel(s); return t.endsWith(':00') && t.split(':').length === 3 ? t.slice(0, -3) : t; }; // 3:30:00 → 3:30
const first = (p) => (p.me ? 'Jij' : (p.name || '').split(' ')[0]);
// seconden ↔ vakjes uur / min / sec
const split = (s) => (s ? { h: String(Math.floor(s / 3600)), m: String(Math.floor((s % 3600) / 60)).padStart(2, '0'), s: String(s % 60).padStart(2, '0') } : { h: '', m: '', s: '' });
const num = (v) => (v === '' ? 0 : parseInt(v, 10));
const near = (a, b) => a && b && Math.abs(a - b) / b <= 0.05; // binnen 5%: ongeveer hetzelfde tempo

// Richttijden bij een wedstrijd: je eigen afstand en doeltijd, en wie er rond jouw tempo loopt
export default function RaceGoals({ e }) {
  const { data, act } = useApp();
  const going = Boolean(data?.mine?.[e.id]);
  const list = data?.goals?.[e.id] || [];
  const me = list.find((g) => g.p.me);
  const opts = distOptions(e.distances);
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({ d: '', h: '', m: '', s: '' });
  const [who, setWho] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(''); // 'dist' = nog geen afstand gekozen, 'time' = geen geldige tijd

  // Formulier vooraf invullen: je opgeslagen keuze, anders je marathondoel uit 'Op weg naar Rotterdam'
  useEffect(() => {
    if (me) { setF({ d: me.d, ...split(me.s) }); return; }
    const mg = data?.me?.prefs?.marathonGoal;
    const mar = opts.find((o) => distMeters(o) === 42195) || (/marathon/i.test(e.title) && !opts.length ? 'Marathon' : '');
    if (/rotterdam/i.test(e.title) && mg && mar) setF({ d: mar, ...split(mg * 60) });
    else setF({ d: opts.length === 1 ? opts[0] : '', h: '', m: '', s: '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me?.d, me?.s, e.id]);

  if (!data?.me || !data.goalsReady) return null;
  if (!going && !list.length) return null;

  const meters = distMeters(f.d);
  const filled = f.h !== '' || f.m !== '' || f.s !== '';
  const badPart = num(f.m) > 59 || num(f.s) > 59 || [f.h, f.m, f.s].some((v) => v !== '' && !/^\d+$/.test(v));
  const raw = num(f.h) * 3600 + num(f.m) * 60 + num(f.s);
  const secs = filled && !badPart && goalOk(raw, meters) ? raw : null;
  // naar het volgende vakje springen als dit vol is
  const field = (k, max, next) => (ev) => {
    const v = ev.target.value.replace(/\D/g, '').slice(0, max);
    setF((o) => ({ ...o, [k]: v }));
    setErr((x) => (x === 'time' ? '' : x));
    if (v.length === max && next) ev.target.parentElement.parentElement.querySelector(`[data-k="${next}"]`)?.focus();
  };
  const save = async (unknown) => {
    if (!f.d) { setErr('dist'); return; }
    if (!unknown && !secs) { setErr('time'); return; }
    setErr('');
    setBusy(true);
    const ok = await act('raceGoal', { eventId: e.id, distance: f.d, seconds: unknown ? null : secs }, unknown ? 'Afstand opgeslagen. Je tijd kun je later nog invullen.' : 'Richttijd opgeslagen. Zo vinden lopers met jouw tempo je.');
    setBusy(false);
    if (ok) setEdit(false);
  };

  // per afstand, snelste eerst; zonder tijd achteraan
  const groups = [...new Set(list.map((g) => g.d))].map((d) => ({ d, rows: list.filter((g) => g.d === d).sort((a, b) => (a.s || 1e9) - (b.s || 1e9)) }));
  const buddies = me?.s ? list.filter((g) => !g.p.me && g.d === me.d && near(g.s, me.s)) : [];

  return (
    <section className="panel race-goals">
      <div className="section-head"><h3>Richttijden</h3>{list.length > 0 && <span className="small muted">{list.length} {list.length === 1 ? 'loper' : 'lopers'}</span>}</div>

      {going && (me && !edit ? (
        <div className="rg-mine">
          <span className="rg-mine-body">
            <span className="small muted">Jouw doel</span>
            <b className="num">{me.d}{me.s ? ' · ' + short(me.s) : ''}</b>
            {me.s && distMeters(me.d) ? <span className="small muted">{paceLabel(me.s, distMeters(me.d))}</span> : <span className="small muted">Tijd volgt</span>}
          </span>
          <button className="btn btn-sm btn-line" onClick={() => setEdit(true)}>Aanpassen</button>
        </div>
      ) : (
        <div className="rg-form">
          <b>Op welke tijd mik je?</b>
          <span className="small muted">Dan zie je wie er rond jouw tempo loopt, om samen te lopen of te trainen.</span>
          {opts.length > 1 ? (
            <div className={'chips' + (err === 'dist' ? ' rg-need' : '')}>{opts.map((o) => <button type="button" key={o} className={'chip' + (f.d === o ? ' on' : '')} aria-pressed={f.d === o} onClick={() => { setF({ ...f, d: o }); setErr(''); }}>{o}</button>)}</div>
          ) : !opts.length && (
            <input className={'input' + (err === 'dist' ? ' rg-need' : '')} value={f.d} onChange={(ev) => { setF({ ...f, d: ev.target.value }); setErr(''); }} placeholder="Afstand, bijv. 10 km" aria-label="Afstand" />
          )}
          <div className="rg-time">
            <div className="rg-hms" role="group" aria-label="Richttijd">
              <label><input className="input num" data-k="h" inputMode="numeric" value={f.h} onChange={field('h', 1, 'm')} placeholder="0" aria-label="Uren" /><span>uur</span></label>
              <b>:</b>
              <label><input className="input num" data-k="m" inputMode="numeric" value={f.m} onChange={field('m', 2, 's')} placeholder="00" aria-label="Minuten" /><span>min</span></label>
              <b>:</b>
              <label><input className="input num" data-k="s" inputMode="numeric" value={f.s} onChange={field('s', 2)} placeholder="00" aria-label="Seconden" /><span>sec</span></label>
            </div>
            <span className="small muted">{secs && meters ? `${short(secs)} · ${paceLabel(secs, meters)}` : badPart ? 'Minuten en seconden gaan tot 59.' : filled && raw && meters ? 'Deze tijd past niet bij deze afstand.' : ''}</span>
          </div>
          {err && <p className="rg-err" role="alert"><Icon name="warn" /> {err === 'dist' ? 'Kies eerst je afstand.' : 'Vul je richttijd in (uur, min, sec), of kies "Weet ik nog niet".'}</p>}
          <div className="btn-row">
            <button className="btn btn-gold btn-sm" disabled={busy} onClick={() => save(false)}>Opslaan</button>
            <button className="btn btn-line btn-sm" disabled={busy} onClick={() => save(true)}>Weet ik nog niet</button>
            {me && <button className="link small" onClick={() => setEdit(false)}>Annuleren</button>}
          </div>
          {me && <button className="link small" style={{ alignSelf: 'flex-start' }} onClick={async () => { await act('raceGoal', { eventId: e.id, distance: '' }, 'Richttijd weggehaald'); setEdit(false); }}>Richttijd weghalen</button>}
        </div>
      ))}

      {buddies.length > 0 && (
        <p className="rg-buddies"><Icon name="users" /> {buddies.length === 1 ? `${first(buddies[0].p)} loopt rond jouw tempo.` : `${buddies.length} BenneKOM'ers lopen rond jouw tempo.`} Samen lopen of trainen?</p>
      )}

      {groups.map(({ d, rows }) => (
        <div key={d} className="rg-group">
          {groups.length > 1 && <span className="rg-dist">{d}</span>}
          <ul className="rg-list">
            {rows.map((g, i) => {
              const m = distMeters(g.d);
              const buddy = !g.p.me && me?.s && g.d === me.d && near(g.s, me.s);
              return (
                <li key={i} className={(g.p.me ? 'me' : '') + (buddy ? ' buddy' : '')}>
                  <button type="button" className="rg-who" onClick={() => !g.p.me && setWho(g.p)}><Avatar name={g.p.name} src={g.p.avatar} size={34} /><span>{first(g.p)}</span></button>
                  {buddy && <span className="rg-tag">Jouw tempo</span>}
                  <span className="rg-time-lbl"><b className="num">{g.s ? short(g.s) : 'tijd volgt'}</b>{g.s && m ? <span className="small muted">{paceLabel(g.s, m)}</span> : null}</span>
                  {buddy && g.p.dm && <Link className="rg-msg" href={'/berichten/' + g.p.dm} aria-label={'Stuur ' + first(g.p) + ' een bericht'}><Icon name="chat" /></Link>}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {!list.length && !going && null}
      {who && <MemberSheet p={who} onClose={() => setWho(null)} />}
    </section>
  );
}
