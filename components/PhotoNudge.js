'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useApp } from './AppProvider';
import Icon from './Icon';

// Kaartje op Home voor leden zonder profielfoto. 'Later' verbergt het een week; met een foto verdwijnt het vanzelf.
const KEY = 'bk-foto-later';
const WEEK = 7 * 864e5;

export default function PhotoNudge() {
  const { data } = useApp();
  const [show, setShow] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const need = Boolean(data?.me && !data.me.avatar);
  useEffect(() => {
    if (!need) { setShow(false); return; }
    let later = 0;
    try { later = +localStorage.getItem(KEY) || 0; } catch {}
    setShow(Date.now() - later > WEEK);
  }, [need]);
  if (!need || !show) return null;
  const snooze = () => {
    try { localStorage.setItem(KEY, String(Date.now())); } catch {}
    setLeaving(true);
    setTimeout(() => setShow(false), 280);
  };
  return (
    <section className={'panel photo-nudge' + (leaving ? ' out' : '')} aria-label="Profielfoto toevoegen">
      <span className="pn-ico" aria-hidden="true"><Icon name="camera" /></span>
      <span className="pn-body">
        <b>Laat je gezicht zien!</b>
        <span className="small">Voeg een profielfoto toe, dan herkennen clubgenoten je bij de training.</span>
        <span className="btn-row">
          <Link className="btn btn-gold btn-sm" href="/profiel?foto=1">Foto toevoegen</Link>
          <button type="button" className="btn btn-line btn-sm" onClick={snooze}>Later</button>
        </span>
      </span>
    </section>
  );
}
