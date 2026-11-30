'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useApp } from './AppProvider';
import { Avatar, MemberSheet, FaceStack } from './ui';
import Badge from './Badge';
import Icon from './Icon';
import { PR_BY_M } from '@/lib/prs';
import { timeLabel, paceLabel } from '@/lib/raceResults';
import { thumb } from '@/lib/img';

const DAYS = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
const MON = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
const todayAms = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date());
export function whenLabel(iso) {
  const diff = Math.round((new Date(todayAms() + 'T12:00:00Z') - new Date(iso + 'T12:00:00Z')) / 864e5);
  if (diff <= 0) return 'vandaag';
  if (diff === 1) return 'gisteren';
  const d = new Date(iso + 'T12:00:00Z');
  if (diff < 7) return DAYS[d.getUTCDay()];
  return `${d.getUTCDate()} ${MON[d.getUTCMonth()]}`;
}
const first = (p) => (p?.first || p?.name || '').split(' ')[0];
const names = (list, n) => {
  const f = list.slice(0, 2).map(first);
  return n > 2 ? `${f.join(', ')} en ${n - 2} ${n - 2 === 1 ? 'ander' : 'anderen'}` : f.join(' en ');
};
const distLabel = (m) => PR_BY_M[m]?.label || (m >= 1000 ? `${+(m / 1000).toFixed(1)} km` : `${m} m`);

// Feed ophalen en applaus geven (meteen zichtbaar, daarna bevestigd door de server)
export function useFeed() {
  const { local, data } = useApp();
  const device = local?.device;
  const member = Boolean(data?.me);
  const [feed, setFeed] = useState(null);
  const load = useCallback(async () => {
    if (!device || !member) return;
    try {
      const r = await fetch('/api/feed?device=' + encodeURIComponent(device), { cache: 'no-store' });
      if (r.ok) setFeed(await r.json());
    } catch {}
  }, [device, member]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const on = () => load(); window.addEventListener('bk-refresh', on); return () => window.removeEventListener('bk-refresh', on); }, [load]);
  const clap = useCallback(async (key, on) => {
    setFeed((f) => f && { ...f, items: f.items.map((it) => it.key !== key ? it : {
      ...it, clapped: on, claps: Math.max(0, it.claps + (on ? 1 : -1)),
      clappers: on ? ['jij', ...it.clappers.filter((c) => c !== 'jij')].slice(0, 3) : it.clappers.filter((c) => c !== 'jij'),
    }) });
    try {
      const r = await fetch('/api/feed', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ device, key, on }) });
      if (r.ok) setFeed(await r.json());
    } catch {}
  }, [device]);
  return { feed, clap, member };
}

function ClapButton({ it, onClap }) {
  const [burst, setBurst] = useState(0);
  const who = it.claps ? (it.claps > it.clappers.length
    ? `${it.clappers.join(', ')} en ${it.claps - it.clappers.length} ${it.claps - it.clappers.length === 1 ? 'ander' : 'anderen'}`
    : it.clappers.join(' en ').replace(/^jij/, 'Jij')) : '';
  return (
    <div className="feed-foot">
      <button type="button" className={'clap' + (it.clapped ? ' on' : '')} aria-pressed={it.clapped}
        aria-label={it.clapped ? 'Applaus intrekken' : 'Geef applaus'}
        onClick={() => { if (!it.clapped) setBurst((b) => b + 1); onClap(it.key, !it.clapped); }}>
        <span className="clap-ico" key={burst}>
          <Icon name="clap" />
          {burst > 0 && <span className="clap-burst" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <i key={i} style={{ '--a': i * 45 + 'deg' }} />)}</span>}
        </span>
        <span>{it.clapped ? 'Applaus!' : 'Applaus'}</span>
        {it.claps > 0 && <b className="num">{it.claps}</b>}
      </button>
      {who && <span className="small muted feed-who">{who}</span>}
    </div>
  );
}

function Head({ p, date, onOpen, children }) {
  return (
    <div className="feed-head">
      <button type="button" className="feed-av" onClick={() => onOpen(p)} aria-label={'Bekijk ' + p.name}><Avatar name={p.name} src={p.avatar} size={42} /></button>
      <span className="feed-line"><b>{p.me ? 'Jij' : first(p)}</b> {children}<span className="feed-when"> · {whenLabel(date)}</span></span>
    </div>
  );
}

export function FeedItem({ it, onClap, onOpen }) {
  let body;
  if (it.type === 'race' || it.type === 'pr') {
    body = <>
      <Head p={it.p} date={it.date} onOpen={onOpen}>{it.type === 'race' ? <>liep de <Link href={'/event/' + it.eventId}>{it.title}</Link></> : <>heeft een nieuw PR op de {distLabel(it.d)}</>}</Head>
      <div className={'feed-time' + (it.type === 'pr' || it.pr ? ' is-pr' : '')}>
        <span className="lbl">{it.type === 'race' ? distLabel(it.d) : 'Persoonlijk record'}</span>
        <span className="big num">{timeLabel(it.s)}</span>
        <span className="small muted">{paceLabel(it.s, it.d)}</span>
        {(it.type === 'pr' || it.pr) && <span className="feed-pr"><Icon name="trophy" /> {it.type === 'race' ? 'Nieuw PR' : 'PR'}</span>}
      </div>
      {it.url && <a className="link small" href={it.url} target="_blank" rel="noopener noreferrer">Bekijk op Strava ›</a>}
    </>;
  } else if (it.type === 'badge') {
    const one = it.badges.length === 1;
    body = <>
      <Head p={it.p} date={it.date} onOpen={onOpen}>{one ? <>verdiende de badge <b>{it.badges[0].name}</b></> : <>verdiende {it.badges.length} badges</>}</Head>
      <div className="feed-badges">{it.badges.slice(0, 4).map((b) => (
        <span key={b.id} className="feed-badge"><Badge b={b} size={one ? 84 : 62} />{!one && <span>{b.name}</span>}</span>
      ))}</div>
      {one && it.badges[0].crit && <p className="small muted" style={{ margin: 0, textAlign: 'center' }}>{it.badges[0].crit}</p>}
    </>;
  } else if (it.type === 'photos') {
    body = <>
      <Head p={it.p} date={it.date} onOpen={onOpen}>plaatste {it.n === 1 ? 'een foto' : `${it.n} foto's`}</Head>
      <div className={'feed-photos n' + Math.min(it.photos.length, 4)}>
        {it.photos.map((ph) => (
          <Link key={ph.id} href={'/fotos?foto=' + ph.id} aria-label={ph.caption || 'Bekijk foto'}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumb(ph.url, 480)} alt={ph.caption} loading="lazy" />
          </Link>
        ))}
      </div>
    </>;
  } else if (it.type === 'event') {
    body = <>
      <div className="feed-head">
        <span className="feed-ico"><Icon name={it.kind === 'samenloop' ? 'route' : 'calendar'} /></span>
        <span className="feed-line"><b>{it.n} lopers</b> waren bij <Link href={'/event/' + it.eventId}>{it.kind === 'training' ? 'de ' + it.title.toLowerCase() : it.title}</Link><span className="feed-when"> · {whenLabel(it.date)}</span></span>
      </div>
      <Link href={'/event/' + it.eventId} className="feed-faces"><FaceStack list={it.faces} max={9} size={32} /></Link>
    </>;
  } else if (it.type === 'join') {
    body = <>
      <div className="feed-head">
        <span className="feed-ico gold"><Icon name="sparkle" /></span>
        <span className="feed-line">{it.n === 1 ? <><b>{first(it.faces[0])}</b> is nieuw bij BenneKOM. Welkom!</> : <><b>{it.n} nieuwe leden</b>: welkom {names(it.faces, it.n)}!</>}<span className="feed-when"> · {whenLabel(it.date)}</span></span>
      </div>
      <div className="feed-faces"><FaceStack list={it.faces} max={9} size={32} /></div>
    </>;
  } else return null;
  return (
    <article className={'panel feed-item t-' + it.type}>
      {body}
      <ClapButton it={it} onClap={onClap} />
    </article>
  );
}

export default function Feed({ limit, compact }) {
  const { feed, clap, member } = useFeed();
  const [open, setOpen] = useState(null);
  if (!member) return compact ? null : <p className="panel">De clubfeed is er voor leden met een profiel. <Link href="/profiel">Maak je profiel aan ›</Link></p>;
  if (!feed) return <div className="feed">{(compact ? [0] : [0, 1, 2]).map((i) => <div key={i} className="skeleton" style={{ minHeight: 150 }} />)}</div>;
  const items = limit ? feed.items.slice(0, limit) : feed.items;
  if (!items.length) return compact ? null : <p className="panel muted">Nog even rustig. Zodra er PR&apos;s, uitslagen of foto&apos;s zijn, zie je ze hier.</p>;
  return (
    <>
      <div className="feed">{items.map((it) => <FeedItem key={it.key} it={it} onClap={clap} onOpen={setOpen} />)}</div>
      {open && <MemberSheet p={open} onClose={() => setOpen(null)} />}
    </>
  );
}
