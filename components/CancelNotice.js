'use client';
// Eenmalige melding bij het openen van de app voor wie zich had aangemeld voor een evenement dat niet doorgaat (zie CANCELLED in lib/content.js)
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useApp } from './AppProvider';
import { CANCELLED } from '@/lib/content';
import Icon from './Icon';

const KEY = 'bk-afgelast-gezien';
const seen = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };

export default function CancelNotice() {
  const { data } = useApp();
  const [show, setShow] = useState(null); // { eventId, c }
  useEffect(() => {
    if (!data?.mine) return;
    const done = seen();
    const hit = Object.entries(CANCELLED).find(([id, c]) => data.mine[id] && !done.includes(c.id));
    if (!hit) return;
    const t = setTimeout(() => setShow({ eventId: hit[0], c: hit[1] }), 900);
    return () => clearTimeout(t);
  }, [data?.mine]);
  if (!show) return null;
  const close = () => { try { localStorage.setItem(KEY, JSON.stringify([...seen(), show.c.id])); } catch {} setShow(null); };
  return (
    <div className="sheet-bg" onClick={close}>
      <div className="sheet cancel-sheet" role="dialog" aria-modal="true" aria-label={show.c.title} onClick={(e) => e.stopPropagation()}>
        <span className="cancel-ico" aria-hidden="true"><Icon name="warn" /></span>
        <h3>{show.c.title}</h3>
        {show.c.text.map((t, i) => <p key={i} style={{ margin: 0 }}>{t}</p>)}
        <button className="btn btn-gold" onClick={close}>Oké, duidelijk</button>
        <Link className="btn btn-line" href={'/event/' + show.eventId} onClick={close}>Bekijk het evenement</Link>
      </div>
    </div>
  );
}

// Banner bovenaan de evenementpagina
export function CancelBanner({ id }) {
  const c = CANCELLED[id];
  if (!c) return null;
  return (
    <div className="cancel-banner" role="status">
      <Icon name="warn" />
      <span><b>Gaat niet door</b><br />{c.text.join(' ')}</span>
    </div>
  );
}
