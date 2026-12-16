'use client';
import { workoutFor } from '@/lib/workouts';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useApp } from './AppProvider';
import { dparts, TYPE_LABEL, CANCELLED } from '@/lib/content';
import { CHALLENGE_EXTRA } from '@/lib/challenge';
import Checkin from './Checkin';
import MemberBadges from './MemberBadges';
import TaggedPhotos from './TaggedPhotos';
import { usePhotos } from '@/lib/usePhotos';
import { MyRaces } from './RaceResults';
import { PrList } from './Prs';
import { thumb } from '@/lib/img';
import Icon from './Icon';

// Laadscherm: een 'skelet' in de vorm van een pagina (fotoblok, titel, rijen), met een glans eroverheen
export function Loading() {
  return (
    <div className="sk" aria-busy="true" aria-label="Laden">
      <div className="sk-b sk-hero" />
      <div className="sk-b sk-line" style={{ width: '45%', height: 22 }} />
      <div className="sk-list">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="sk-row">
            <div className="sk-b sk-dot" />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="sk-b sk-line" style={{ width: ['70%', '55%', '80%', '60%'][i] }} />
              <div className="sk-b sk-line" style={{ width: ['40%', '50%', '35%', '45%'][i], height: 10 }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ErrorNote() {
  const { error } = useApp();
  return error ? <p className="err">{error}</p> : null;
}

// Wacht tot de gegevens er zijn
export function useReady() {
  const { data, local } = useApp();
  return Boolean(data && local);
}

// Gezichtjes van wie er gaan, over elkaar heen; een nieuw gezicht (jij na aanmelden) springt erbij
export function FaceStack({ list, max = 4, size = 26 }) {
  const ready = useRef(false);
  useEffect(() => { const t = setTimeout(() => { ready.current = true; }, 400); return () => clearTimeout(t); }, []);
  if (!list?.length) return null;
  const shown = [...list].sort((a, b) => Number(Boolean(b.me)) - Number(Boolean(a.me))).slice(0, max);
  return (
    <span className="fstack" aria-label={list.length + (list.length === 1 ? ' loper' : ' lopers')}>
      {shown.map((p, i) => <StackFace key={(p.me ? 'me:' : '') + (p.bh || p.name || i)} p={p} size={size} isNew={ready.current} />)}
      {list.length > max && <span className="fstack-more" style={{ height: size, minWidth: size }}>+{list.length - max}</span>}
    </span>
  );
}
function StackFace({ p, size, isNew }) {
  const [fresh] = useState(isNew);
  return <span className={'fstack-face' + (p.me ? ' me' : '') + (fresh ? ' pop' : '')}><Avatar name={p.name} src={p.avatar} size={size} /></span>;
}

// Waar je vandaan tikte, zodat de evenementpagina daaruit kan openen
function rememberFrom(ev, id) {
  const row = ev.currentTarget;
  const date = row.querySelector('.date');
  window.__bkFrom = { id, at: Date.now(), row: row.getBoundingClientRect(), date: date?.getBoundingClientRect(), dateHtml: date?.outerHTML };
}

export function EventRow({ e, noTag }) {
  const { data, act, local } = useApp();
  const p = dparts(e.date);
  const hl = e.type === 'training' && !e.past ? (workoutFor(e.date)?.highlight ? workoutFor(e.date) : null) : null;
  const going = Boolean(data?.mine?.[e.id]);
  const n = data?.counts?.[e.id] || 0;
  const rides = (data?.rides?.[e.id] || []).length;
  const faces = !e.past ? data?.names?.[e.id] : null;
  // Naar links vegen = aanmelden (of afmelden) zonder de pagina te openen
  const canSwipe = !e.past && (e.type === 'training' || e.type === 'samenloop') && act && local;
  const [dx, setDx] = useState(0);
  const sw = useRef({});
  const W = 104;
  const onStart = (ev) => { const t = ev.touches[0]; sw.current = { x: t.clientX, y: t.clientY, axis: null, moved: false }; };
  const onMove = (ev) => {
    const s = sw.current, t = ev.touches[0];
    const mx = t.clientX - s.x, my = t.clientY - s.y;
    if (!s.axis && Math.hypot(mx, my) > 8) s.axis = Math.abs(mx) > Math.abs(my) * 1.2 ? 'x' : 'y';
    if (s.axis !== 'x') return;
    s.moved = true;
    const v = Math.min(0, mx);
    setDx(v < -W ? -W - (-v - W) * 0.3 : v); // voorbij de knop gaat het zwaarder
  };
  const onEnd = () => {
    const s = sw.current;
    if (s.axis === 'x' && dx <= -W * 0.85) {
      if (!going && !local.name) { location.href = '/profiel?terug=1'; return; }
      act('participate', { eventId: e.id, on: !going }, going ? 'Afgemeld' : 'Je staat op de lijst. Tot dan!');
      if (!going) window.dispatchEvent(new CustomEvent('bk-joined', { detail: e.id }));
    }
    setDx(0);
  };
  return (
    <Link className={'row' + ((e.featured && !e.past) || hl ? ' featured' : '') + (canSwipe ? ' swipe' : '') + (dx ? ' swiping' : '')} href={'/event/' + e.id}
      style={dx ? { transform: `translateX(${dx}px)` } : undefined}
      onClick={(ev) => { if (sw.current.moved) { ev.preventDefault(); sw.current.moved = false; return; } rememberFrom(ev, e.id); }}
      {...(canSwipe ? { onTouchStart: onStart, onTouchMove: onMove, onTouchEnd: onEnd, onTouchCancel: () => setDx(0) } : {})}>
      <span className="date"><span className="d">{p.d}</span><span className="m">{p.w} {p.m}</span></span>
      <span style={{ minWidth: 0 }}>
        {e.featured && !e.past && <span className="feat"><Icon name="star" /> {e.featured}</span>}
        {CHALLENGE_EXTRA[e.id] && !e.past && <span className="feat">{CHALLENGE_EXTRA[e.id].label}</span>}
        {hl && <span className="feat">🥂 {hl.highlight.label}</span>}
        <span className="t">{!noTag && <span className={'tag ' + e.type}>{TYPE_LABEL[e.type]}</span>}{CANCELLED[e.id] && <span className="tag cancelled">Gaat niet door</span>}{hl ? hl.title : e.title}{CHALLENGE_EXTRA[e.id]?.emoji && !e.past ? ' ' + CHALLENGE_EXTRA[e.id].emoji : ''}</span><br />
        <span className="s">
          {e.type === 'wedstrijd'
            ? <><Icon name="pin" /> {e.place}{e.km != null ? ` (${e.km} km)` : ''}{e.distances ? <><br /><Icon name="route" /> {e.distances}</> : ''}</>
            : e.type === 'samenloop'
            ? <>{e.time} · {(e.place || '').split(',')[0]}<br /><span className="run-tags"><span>{e.distances}</span><span>{e.details?.pace}</span></span> door {e.organizer?.name?.split(' ')[0]}</>
            : <>{e.time ? e.time + ' · ' : ''}{(e.place || '').split(',')[0]}{!e.time && e.type === 'special' && !e.past ? (e.place === 'Bennekom' ? ' · tijd en startplek volgen' : ' · tijd volgt') : ''}</>}
          {e.past ? (n > 0 ? <>{' · '}{going ? <b style={{ color: 'var(--ok)' }}>{n > 1 ? `jij + ${n - 1} ${n - 1 === 1 ? 'ander' : 'anderen'} waren erbij` : 'jij was erbij'}</b> : `${n} ${e.type === 'wedstrijd' ? (n === 1 ? 'BenneKOM\'er deed mee' : 'BenneKOM\'ers deden mee') : n === 1 ? 'loper was erbij' : 'lopers waren erbij'}`}</> : null)
            : going ? <b style={{ color: 'var(--ok)' }}> · {e.type === 'wedstrijd' ? (n > 1 ? `jij + ${n - 1} doen mee` : 'je doet mee') : 'je bent erbij'}</b> : n > 0 ? ` · ${n} ${e.type === 'training' || e.type === 'samenloop' ? (n === 1 ? 'loper' : 'lopers') : e.type === 'wedstrijd' ? (n === 1 ? 'doet mee' : 'doen mee') : 'aangemeld'}` : null}
          {rides > 0 && !e.past ? ` · ${rides} ${rides === 1 ? 'rit' : 'ritten'}` : null}
        </span>
      </span>
      <span className="row-end">{faces?.length ? <FaceStack list={faces} /> : null}<span className="chev">›</span></span>
      {canSwipe && <span className={'swipe-act' + (going ? ' off' : '') + (dx <= -W * 0.85 ? ' ready' : '')} aria-hidden="true"><Icon name={going ? 'flag' : 'check'} />{going ? 'Afmelden' : 'Ik ben erbij'}</span>}
    </Link>
  );
}

export function Switch({ id, checked, onChange, label }) {
  return (
    <label className="switch">
      <input type="checkbox" id={id} checked={checked} onChange={(e) => onChange(e.target.checked)} aria-label={label} />
      <span />
    </label>
  );
}

export function AttendButton({ e, going, act, local, long }) {
  const label = going ? <><Icon name="check" />{long ? 'Je bent erbij · tik om af te melden' : 'Je bent erbij'}</> : 'Ik ben erbij';
  return (
    <button
      data-primary={going ? undefined : ''}
      className={'btn ' + (going ? 'btn-done' : 'btn-gold')}
      onClick={() => {
        if (!going && !local.name) { location.href = '/profiel?terug=1'; return; }
        act('participate', { eventId: e.id, on: !going }, going ? 'Afgemeld' : 'Je staat op de lijst. Tot dan!');
      }}
    >{label}</button>
  );
}

// Aanmelden + (op de dag zelf) inchecken voor de badges
export function AttendWithCheckin(props) {
  return <><AttendButton {...props} /><Checkin e={props.e} going={props.going} /></>;
}

// Foto bovenaan een pagina met de titel erop
export function PhotoHeader({ src, title, sub, pos = 'center 40%' }) {
  return (
    <header className="photo-header" style={{ backgroundImage: `url("${src}")`, backgroundPosition: pos }}>
      <h1>{title}</h1>
      {sub && <p>{sub}</p>}
    </header>
  );
}

// Ronde profielfoto, of de beginletters als er geen foto is
export function Avatar({ name = '', src, size = 36, className = '' }) {
  const initials = name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
  return src
    // eslint-disable-next-line @next/next/no-img-element
    ? <img className={'avatar ' + className} src={thumb(src, size * 2)} alt="" width={size} height={size} style={{ width: size, height: size }} loading="lazy" />
    : <span className={'avatar initials ' + className} style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden="true">{initials}</span>;
}

// Rij gezichten met naam; tik op een gezicht voor de ledenkaart
export function People({ list }) {
  const [open, setOpen] = useState(null);
  // na de eerste weergave krijgen nieuwe gezichten (bijv. jij na aanmelden) een kleine animatie
  const ready = useRef(false);
  useEffect(() => { const t = setTimeout(() => { ready.current = true; }, 400); return () => clearTimeout(t); }, []);
  if (!list?.length) return null;
  return (
    <>
      <ul className="faces">
        {list.map((p, i) => (
          <Face key={(p.me ? 'me:' : '') + (p.bh || p.name || i)} p={p} isNew={ready.current} onOpen={setOpen} />
        ))}
      </ul>
      {open && <MemberSheet p={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function Face({ p, isNew, onOpen }) {
  const [fresh] = useState(isNew); // alleen bij de allereerste weergave van dit gezicht
  return (
    <li className={(p.me ? 'me' : '') + (fresh ? ' face-new' : '')}>
      <button type="button" onClick={() => onOpen(p)} aria-label={'Bekijk ' + p.name}>
        <Avatar name={p.name} src={p.avatar} size={52} />
        <span>{(p.name || '').split(' ')[0]}</span>
      </button>
    </li>
  );
}

const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
export const sinceLabel = (v) => (/^\d{4}-\d{2}$/.test(v || '') ? `${MONTHS[+v.slice(5) - 1]} ${v.slice(0, 4)}` : '');

export const QUESTIONS = [
  ['since', 'Lid sinds'],
  ['best', 'Mooiste hardloopervaring'],
  ['song', 'Favoriete hardloopnummer'],
  ['work', 'Werk'],
  ['fact', 'Wat mensen over me zou verbazen'],
];

// Ledenkaart: grote foto en antwoorden op de vragen
export function MemberSheet({ p, onClose }) {
  const { data } = useApp();
  const { photos } = usePhotos();
  const [tab, setTab] = useState('over');
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  const answers = QUESTIONS.map(([k, q]) => [q, k === 'since' ? sinceLabel(p.since) : p[k]]).filter(([, a]) => a);
  const first = (p.name || '').split(' ')[0];
  // Tabbladen alleen tonen als er iets in staat
  const hasRun = (p.me ? (data?.prs?.me || []).length && !data?.me?.prefs?.prsHidden : (data?.prs?.[p.bh] || []).length)
    || Object.values(data?.raceResults || {}).some((rows) => rows.some((r) => (p.me ? r.p.me : p.bh && r.p.bh === p.bh)));
  const hasPhotos = (photos || []).some((x) => (x.tags || []).some((t) => (p.me ? t.me : p.bh && t.h === p.bh)));
  const tabs = [['over', 'Over'], hasPhotos && ['fotos', "Foto's"], hasRun && ['run', 'Tijden']].filter(Boolean);
  const cur = tabs.some(([k]) => k === tab) ? tab : 'over';
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={p.name} onClick={(e) => e.stopPropagation()}>
        <div className="who">
          <Avatar name={p.name} src={p.avatar} size={tabs.length > 1 ? 120 : 220} />
          <h2>{p.name}</h2>
        </div>
        {tabs.length > 1 && (
          <div className="seg sheet-tabs" role="tablist">
            {tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={cur === k} aria-pressed={cur === k} onClick={() => setTab(k)}>{l}</button>)}
          </div>
        )}
        {cur === 'over' && <>
          {answers.length
            ? <dl className="qa">{answers.map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}</dl>
            : <p className="muted" style={{ textAlign: 'center' }}>{p.me ? 'Vul de vragen in bij je profiel, dan leren anderen je kennen.' : 'Nog geen antwoorden ingevuld.'}</p>}
          <MemberBadges p={p} />
        </>}
        {cur === 'run' && <>
          <PrList me={p.me} h={p.bh} title={p.me ? 'Jouw PR\'s' : 'PR\'s van ' + first} />
          <MyRaces me={p.me} h={p.bh} title="Met BenneKOM gelopen" />
        </>}
        {cur === 'fotos' && <TaggedPhotos me={p.me} h={p.bh} title={p.me ? 'Jij op de foto' : first + ' op de foto'} />}
        {p.dm && <Link className="btn btn-gold" href={'/berichten/' + p.dm}>Stuur {first} een bericht</Link>}
        <button className="btn btn-line" onClick={onClose}>Sluiten</button>
      </div>
    </div>
  );
}
