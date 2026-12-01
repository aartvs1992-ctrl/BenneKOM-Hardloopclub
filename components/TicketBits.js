'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useApp } from './AppProvider';
import Icon from './Icon';

const key = (t) => t.eventId || (String(t.title).toLowerCase().replace(/[^a-z0-9]/g, '') + '|' + (t.date || ''));
const SEEN = 'bk-tk-seen';
const readSeen = () => { try { return JSON.parse(localStorage.getItem(SEEN) || '[]'); } catch { return []; } };

// Balk bovenaan Agenda → Wedstrijden
export function TicketBar() {
  const { data } = useApp();
  const list = data?.tickets;
  if (!data?.me || !list) return null;
  const offer = list.filter((t) => t.kind === 'offer').length, want = list.filter((t) => t.kind === 'want').length;
  return (
    <Link className="panel ticket-bar" href="/kaartjes">
      <span className="mi" style={{ background: '#2F6FD6' }}><Icon name="ticket" /></span>
      <span style={{ minWidth: 0 }}>
        <b>Kaartjes</b><br />
        <span className="small muted">{offer || want
          ? [offer && `${offer} aangeboden`, want && `${want} gezocht`].filter(Boolean).join(' · ')
          : 'Startbewijs over, of zoek je er een?'}</span>
      </span>
      <span className="chev">›</span>
    </Link>
  );
}

// Kaartje op Home, alleen als het jou aangaat: een match met jouw oproep,
// of een nieuw aangeboden kaartje voor een wedstrijd waarvoor je je hebt aangemeld. Wegtikken = niet meer tonen.
export function TicketNudge() {
  const { data } = useApp();
  const [seen, setSeen] = useState(null);
  useEffect(() => { setSeen(readSeen()); }, []);
  const list = data?.tickets;
  if (!data?.me || !list || !seen) return null;
  const mine = list.filter((t) => t.mine);
  const myWant = new Set(mine.filter((t) => t.kind === 'want').map(key));
  const myOffer = new Set(mine.filter((t) => t.kind === 'offer').map(key));
  const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();
  const items = list.filter((t) => !t.mine && !seen.includes(t.id)).map((t) => {
    if (t.kind === 'offer' && myWant.has(key(t))) return { t, why: 'match', text: <>Er is een kaartje voor de <b>{t.title}</b>{t.distance ? ` (${t.distance})` : ''}. Jij zocht er een!</> };
    if (t.kind === 'want' && myOffer.has(key(t))) return { t, why: 'match', text: <><b>{(t.p.name || '').split(' ')[0]}</b> zoekt een kaartje voor de <b>{t.title}</b>. Jij biedt er een aan!</> };
    if (t.kind === 'offer' && t.eventId && data.mine?.[t.eventId] && String(t.created) >= weekAgo) return { t, why: 'race', text: <>Nieuw kaartje aangeboden voor de <b>{t.title}</b>, waar jij ook meedoet.</> };
    return null;
  }).filter(Boolean).slice(0, 2);
  if (!items.length) return null;
  const hide = (ids) => { const next = [...new Set([...seen, ...ids])].slice(-200); try { localStorage.setItem(SEEN, JSON.stringify(next)); } catch {} setSeen(next); };
  return (
    <section className="panel ticket-nudge" aria-label="Kaartjes voor jou">
      <span className="tn-head"><span className="mi" style={{ background: '#2F6FD6' }}><Icon name="ticket" /></span><b>Kaartjes voor jou</b>
        <button type="button" className="tn-x" aria-label="Verbergen" onClick={() => hide(items.map((i) => i.t.id))}>×</button></span>
      {items.map(({ t, why, text }) => (
        <Link key={t.id} className={'tn-item' + (why === 'match' ? ' match' : '')} href={'/kaartjes' + (t.eventId ? '?race=' + encodeURIComponent(t.eventId) : '')}>
          {why === 'match' && <span className="ticket-match"><Icon name="sparkle" /> Match</span>}
          <span className="small">{text}</span>
          <span className="link small">Bekijk ›</span>
        </Link>
      ))}
    </section>
  );
}
