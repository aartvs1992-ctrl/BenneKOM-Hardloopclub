'use client';
import CancelNotice from './CancelNotice';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useApp } from './AppProvider';
import { Avatar } from './ui';
import Welcome from './Welcome';
import { BadgeWatcher } from './BadgeUnlock';
import PromoSheet from './PromoSheet';
import ShirtSheet from './ShirtSheet';
import Gestures from './Gestures';
import SegSlider from './SegSlider';

// Pagina's die ook zonder aanmelding open zijn
const OPEN = ['/beheer'];

const TABS = [
  ['/', 'Home', <path key="h" d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />],
  ['/agenda', 'Agenda', <g key="a"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></g>],
  ['/fotos', "Foto's", <g key="f"><rect x="3" y="5" width="18" height="15" rx="2" /><circle cx="9" cy="10" r="2" /><path d="M21 16l-5-5-9 9" /></g>],
  ['/meer', 'Meer', <path key="m" d="M4 6h16M4 12h16M4 18h16" />],
];

// Welke tab licht op bij subpagina's
function activeTab(path) {
  if (path === '/') return '/';
  if (path.startsWith('/agenda') || path.startsWith('/event')) return '/agenda';
  if (path.startsWith('/challenge')) return '/meer';
  if (path.startsWith('/fotos')) return '/fotos';
  return '/meer';
}

export default function Shell({ children }) {
  const path = usePathname();
  const router = useRouter();
  const tab = activeTab(path);
  const isRoot = TABS.some(([href]) => href === path);
  const { data } = useApp();
  const me = data?.me;
  // Bij scrollen: de tabbalk krimpt (naar beneden) en komt terug (omhoog);
  // de bovenbalk wordt compact en toont de paginatitel zodra de grote titel uit beeld is (zoals op de iPhone)
  const [compact, setCompact] = useState(false);
  const [topSmall, setTopSmall] = useState(false);
  const [title, setTitle] = useState('');
  useEffect(() => {
    let last = window.scrollY, raf = 0;
    const titleCheck = () => {
      raf = 0;
      const y = window.scrollY;
      setTopSmall(y > 8);
      const h = document.querySelector('.view h1');
      const bar = document.querySelector('.top');
      if (!h || !bar) { setTitle(''); return; }
      const hb = h.getBoundingClientRect(), bb = bar.getBoundingClientRect().bottom;
      // iOS-effect: de grote titel wordt kleiner en vager in de laatste 70px voordat hij onder de balk verdwijnt
      const p = Math.min(1, Math.max(0, (bb + 70 - hb.bottom) / 70));
      h.style.transformOrigin = 'left bottom';
      h.style.transform = p ? `scale(${1 - p * 0.12})` : '';
      h.style.opacity = p ? String(1 - p * 0.85) : '';
      const gone = hb.bottom < bb + 4;
      setTitle(gone ? (h.textContent || '').trim().slice(0, 40) : '');
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(titleCheck);
      const y = window.scrollY, d = y - last;
      if (Math.abs(d) < 6) return;
      setCompact(d > 0 && y > 80);
      last = y;
    };
    window.addEventListener('scroll', on, { passive: true });
    return () => { window.removeEventListener('scroll', on); if (raf) cancelAnimationFrame(raf); };
  }, []);
  useEffect(() => { setCompact(false); setTitle(''); setTopSmall(window.scrollY > 8); }, [path]);
  // Hoogte van de bovenbalk als CSS-variabele, zodat plakkende koppen (zoals de maanden in de agenda) er netjes onder hangen
  useEffect(() => {
    const bar = document.querySelector('.top');
    if (!bar || typeof ResizeObserver === 'undefined') return;
    const set = () => document.documentElement.style.setProperty('--top-h', bar.offsetHeight + 'px');
    const ro = new ResizeObserver(set); ro.observe(bar); set();
    return () => ro.disconnect();
  }, [data?.me]);

  // Nog niet aangemeld: eerst het beginscherm, daarna de hele app
  if (data && !me && !OPEN.some((p) => path.startsWith(p))) return <Welcome />;

  return (
    <>
      <header className={'top' + (topSmall ? ' small' : '') + (title ? ' titled' : '')}>
        <div className="wrap">
          {!isRoot && (
            <button className="back" aria-label="Terug" onClick={() => (history.length > 1 ? router.back() : router.push('/'))}>‹</button>
          )}
          <Link className="brand" href="/">Benne<b>KOM</b></Link>
          <span className="top-title" aria-hidden={!title}>{title}</span>
          {me && (
            <Link className="dm-link" href="/berichten" aria-label={data.unread ? `Berichten, ${data.unread} ongelezen` : 'Berichten'}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4V6a1 1 0 0 1 1-1z" /></svg>
              {data.unread > 0 && <span className="badge">{data.unread > 9 ? '9+' : data.unread}</span>}
            </Link>
          )}
          <Link className="me-link" href="/profiel" aria-label={me ? 'Mijn profiel' : 'Profiel aanmaken'}>
            {me ? <><span>{me.first}</span><Avatar name={me.name} src={me.avatar} size={32} /></> : <span className="sub" style={{ marginLeft: 0 }}>Profiel aanmaken ›</span>}
          </Link>
        </div>
      </header>
      <main className="wrap"><div className="view" key={path}>{children}</div></main>
      {me && <BadgeWatcher />}
      {me && <PromoSheet />}
      {me && <CancelNotice />}
      {me && <ShirtSheet />}
      <Gestures />
      <SegSlider />
      <nav className={'tabbar' + (compact ? ' compact' : '')} aria-label="Hoofdmenu">
        <div className="in">
          {TABS.map(([href, label, icon]) => (
            <Link key={href} href={href} aria-current={tab === href ? 'page' : undefined}>
              <svg viewBox="0 0 24 24" aria-hidden="true">{icon}</svg>
              <span>{label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
