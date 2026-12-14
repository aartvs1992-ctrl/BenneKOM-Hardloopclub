'use client';
// Korte melding op Home: de race singlet is binnen. Weg te tikken, en vanzelf weg na `until`.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useApp } from './AppProvider';
import { thumb } from '@/lib/img';
import { todayISO } from '@/lib/club';

const KEY = 'bk-singlet-binnen';
const UNTIL = '2027-01-31';

export default function SingletNews() {
  const { data } = useApp();
  const [hide, setHide] = useState(true);
  useEffect(() => { try { setHide(Boolean(localStorage.getItem(KEY))); } catch { setHide(false); } }, []);
  if (hide || !data?.me || todayISO() > UNTIL) return null;
  const mine = data.singlet?.mine;
  const close = (ev) => { ev.preventDefault(); ev.stopPropagation(); try { localStorage.setItem(KEY, '1'); } catch {} setHide(true); };
  return (
    <Link className="panel singlet-news" href="/singlet">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={thumb('/club/singlet-rug.jpg', 256)} alt="" />
      <span style={{ minWidth: 0 }}>
        <span className="sn-tag">Binnen!</span>
        <b>{mine ? `Jouw race singlet (maat ${mine.size}) is binnen` : 'De race singlet is binnen'}</b>
        <span className="small muted">{mine ? 'Hij ligt voor je klaar.' : 'Je route naar succes is al uitgestippeld.'} Bekijk ›</span>
      </span>
      <button type="button" className="sn-x" aria-label="Verbergen" onClick={close}>×</button>
    </Link>
  );
}
