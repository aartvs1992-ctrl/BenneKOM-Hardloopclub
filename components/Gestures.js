'use client';
// iPhone-gebaren voor de app op het beginscherm:
//  - vensters (bottom sheets) naar beneden vegen om te sluiten
//  - vanaf de linkerrand naar rechts vegen om terug te gaan (alleen als losse app; in Safari doet de browser dat zelf)
//  - bovenaan de pagina omlaag trekken om te verversen (met een draaiend kroontje)
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';

const ROOTS = ['/', '/agenda', '/fotos', '/meer'];

export default function Gestures() {
  const router = useRouter();
  const path = usePathname();

  useEffect(() => {
    const standalone = window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
    let g = null, busy = false;
    // het kroontje dat verschijnt bij omlaag trekken
    const ptr = () => {
      let el = document.getElementById('ptr');
      if (!el) {
        el = document.createElement('div'); el.id = 'ptr'; el.className = 'ptr'; el.setAttribute('aria-hidden', 'true');
        el.innerHTML = '<svg viewBox="0 0 24 24"><path d="M3.5 8l4.3 3.5L12 5l4.2 6.5L20.5 8l-1.8 10.5H5.3z"/></svg>';
        document.body.appendChild(el);
      }
      return el;
    };

    const start = (e) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      const sheet = e.target.closest?.('.sheet');
      if (sheet) {
        // alleen slepen als niets in het venster al naar beneden gescrold is
        for (let el = e.target; el && el !== sheet.parentElement; el = el.parentElement) if (el.scrollTop > 0) return;
        g = { kind: 'sheet', el: sheet, bg: sheet.parentElement, x: t.clientX, y: t.clientY, t: Date.now(), dy: 0, on: false };
        return;
      }
      // bovenaan de pagina naar beneden trekken: verversen (niet in vensters, de lightbox of het welkomstscherm)
      if (window.scrollY <= 0 && t.clientX >= 24 && !document.querySelector('.sheet-bg, .lightbox, .welcome') && !busy) {
        g = { kind: 'ptr', el: ptr(), x: t.clientX, y: t.clientY, t: Date.now(), dy: 0, on: false };
        return;
      }
      if (standalone && t.clientX < 24 && !ROOTS.includes(location.pathname) && !document.querySelector('.sheet-bg, .lightbox')) {
        g = { kind: 'back', el: document.querySelector('main'), x: t.clientX, y: t.clientY, t: Date.now(), dx: 0, on: false };
      }
    };

    const move = (e) => {
      if (!g) return;
      const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
      if (!g.on) {
        // pas beginnen als het duidelijk een veeg in de goede richting is
        if ((g.kind === 'sheet' || g.kind === 'ptr') && dy > 8 && dy > Math.abs(dx)) g.on = true;
        else if (g.kind === 'back' && dx > 8 && dx > Math.abs(dy)) g.on = true;
        else if (Math.abs(dx) > 10 || Math.abs(dy) > 10) { g = null; return; }
        else return;
        g.el.style.transition = 'none';
      }
      e.preventDefault();
      if (g.kind === 'ptr') {
        if (window.scrollY > 0) { g = null; return; }
        g.dy = Math.max(0, dy);
        const pull = Math.min(110, g.dy * 0.5); // weerstand, zoals op de iPhone
        g.el.style.transform = `translate(-50%, ${pull - 50}px) rotate(${pull * 3}deg)`;
        g.el.style.opacity = String(Math.min(1, pull / 60));
        g.el.classList.toggle('ready', pull >= 70);
      } else if (g.kind === 'sheet') {
        g.dy = Math.max(0, dy);
        g.el.style.transform = `translateY(${g.dy}px)`;
        if (g.bg) g.bg.style.backgroundColor = `rgba(3,10,22,${Math.max(0.1, 0.6 - g.dy / 600)})`;
      } else {
        g.dx = Math.max(0, dx);
        g.el.style.transform = `translateX(${g.dx}px)`;
        g.el.style.opacity = String(1 - Math.min(0.4, g.dx / 800));
      }
    };

    const end = () => {
      if (!g) return;
      const cur = g; g = null;
      if (!cur.on) return;
      const fast = Date.now() - cur.t < 250;
      cur.el.style.transition = 'transform .22s ease, opacity .22s ease';
      if (cur.kind === 'ptr') {
        if (cur.el.classList.contains('ready')) {
          busy = true;
          cur.el.style.transform = 'translate(-50%, 24px)';
          cur.el.classList.add('spin');
          const done = () => { cur.el.classList.remove('spin', 'ready'); cur.el.style.transform = 'translate(-50%, -50px)'; cur.el.style.opacity = '0'; busy = false; };
          window.dispatchEvent(new Event('bk-refresh'));
          Promise.all([window.__bkRefresh?.(), new Promise((r) => setTimeout(r, 700))]).then(done, done);
        } else {
          cur.el.style.transform = 'translate(-50%, -50px)'; cur.el.style.opacity = '0';
        }
        return;
      }
      if (cur.kind === 'sheet') {
        if (cur.dy > 110 || (fast && cur.dy > 40)) {
          cur.el.style.transform = 'translateY(110%)';
          setTimeout(() => {
            cur.bg?.click(); // het venster sluit zoals bij tikken naast het venster
            // sloot hij niet (bijv. tijdens opslaan)? dan terugzetten
            setTimeout(() => { if (cur.el.isConnected) { cur.el.style.transform = ''; if (cur.bg) cur.bg.style.backgroundColor = ''; } }, 60);
          }, 180);
        } else {
          cur.el.style.transform = '';
          if (cur.bg) cur.bg.style.backgroundColor = '';
        }
      } else {
        if (cur.dx > 90 || (fast && cur.dx > 40)) {
          cur.el.style.transform = 'translateX(100%)';
          cur.el.style.opacity = '0';
          setTimeout(() => { history.length > 1 ? router.back() : router.push('/'); }, 160);
        } else {
          cur.el.style.transform = ''; cur.el.style.opacity = '';
        }
      }
    };

    document.addEventListener('touchstart', start, { passive: true });
    document.addEventListener('touchmove', move, { passive: false });
    document.addEventListener('touchend', end);
    document.addEventListener('touchcancel', end);
    return () => {
      document.removeEventListener('touchstart', start);
      document.removeEventListener('touchmove', move);
      document.removeEventListener('touchend', end);
      document.removeEventListener('touchcancel', end);
    };
  }, [router]);

  // na terugvegen: de nieuwe pagina netjes laten verschijnen
  useEffect(() => {
    const m = document.querySelector('main');
    if (!m || !m.style.transform) return;
    m.style.transition = 'none'; m.style.transform = 'translateX(-24px)'; m.style.opacity = '0';
    requestAnimationFrame(() => { m.style.transition = 'transform .25s ease, opacity .25s ease'; m.style.transform = ''; m.style.opacity = ''; });
  }, [path]);

  return null;
}
