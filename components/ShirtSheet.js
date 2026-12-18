'use client';
// Pop-up 'je shirt ligt klaar' voor wie een clubshirt heeft besteld (zie SHIRT_POPUP in lib/content.js).
// Nog niet betaald: hooguit één keer per dag, met een knop naar betalen. Wel betaald (of gemeld): één keer, als ophaalbericht.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useApp } from './AppProvider';
import { SHIRT_POPUP, SHIRT_ROUND, SHIRTS, euro } from '@/lib/content';
import { todayISO } from '@/lib/club';
import Icon from './Icon';

const KEY = 'bk-shirt-popup';
const DAY = 24 * 60 * 60 * 1000;
const seenAt = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return null; } };
const mark = (k) => { try { localStorage.setItem(KEY, JSON.stringify({ ...(seenAt() || {}), [k]: Date.now() })); } catch {} };

export default function ShirtSheet() {
  const { data } = useApp();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const p = SHIRT_POPUP;
  const mine = data?.shirts || [];
  const open$ = mine.filter((s) => !s.paid && !s.paidReported);
  const toPay = open$.reduce((n, s) => n + (SHIRTS.find((x) => x.id === s.item)?.price || 0) * (s.qty || 1), 0);
  const demo = typeof window !== 'undefined' && new URLSearchParams(location.search).has('shirtpopup');

  useEffect(() => {
    if (!p || !mine.length || !data?.me) return;
    if (!demo) {
      if (todayISO() > p.until || path.startsWith('/shirt')) return;
      const m = seenAt(); if (m === null) return;
      // betaald: één keer; nog te betalen: één keer per dag
      const k = toPay > 0 ? p.id + ':pay' : p.id + ':done';
      if (toPay > 0 ? Date.now() - (m[k] || 0) < DAY : m[k]) return;
    }
    let tries = 0;
    const t = setInterval(() => {
      // niet tegelijk met een badge-scherm of een andere pop-up
      if (document.querySelector('.unlock-bg, .sheet-bg') && tries++ < 20) return;
      clearInterval(t);
      mark(toPay > 0 ? p.id + ':pay' : p.id + ':done');
      setOpen(true);
    }, 2500);
    return () => clearInterval(t);
  }, [p, mine.length, data?.me, toPay, path, demo]);

  if (!open) return null;
  const close = () => setOpen(false);
  const many = mine.reduce((n, s) => n + (s.qty || 1), 0) > 1;
  const name = (s) => (SHIRTS.find((x) => x.id === s.item)?.name || 'Clubshirt');

  return (
    <div className="sheet-bg unlock-bg" onClick={close}>
      <div className="unlock popup shirt-pop" role="dialog" aria-modal="true" aria-label="Je shirt ligt klaar" onClick={(e) => e.stopPropagation()}>
        <button className="promo-x" onClick={close} aria-label="Sluiten">×</button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="shirt-pop-img" src={p.image} alt="" />
        <p className="unlock-eyebrow">De shirts zijn binnen 🎉</p>
        <h2 className="unlock-title promo-title">{many ? 'Je shirts liggen klaar!' : 'Je shirt ligt klaar!'}</h2>
        <ul className="shirt-pop-list">
          {mine.map((s, i) => (
            <li key={i}><span>{(s.qty > 1 ? s.qty + '× ' : '') + name(s)} · {s.size}</span>
              {s.paid || s.paidReported ? <b className="ok"><Icon name="check" /> Betaald</b> : <b>{euro((SHIRTS.find((x) => x.id === s.item)?.price || 0) * (s.qty || 1))}</b>}</li>
          ))}
        </ul>
        <p className="unlock-text promo-text">Ophalen: <b>{SHIRT_ROUND.pickup}</b>. Kun je dan niet? Laat het Aart even weten.</p>
        <div className="unlock-actions">
          {toPay > 0
            ? <><Link className="btn btn-gold" href="/shirt" onClick={close}>Betaal {euro(toPay)} in de app</Link>
                <button className="btn btn-line" onClick={close}>Later</button></>
            : <button className="btn btn-gold" onClick={close}>Top, tot dinsdag!</button>}
        </div>
      </div>
    </div>
  );
}
