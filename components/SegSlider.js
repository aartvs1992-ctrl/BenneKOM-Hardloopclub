'use client';
// Schuivende tabbladknoppen: het witte blokje van elke .seg schuift soepel naar het gekozen tabblad (zoals op iOS).
// Werkt via CSS-variabelen op de .seg (zie globals.css: .seg.slid::before).
import { useEffect } from 'react';

const ACTIVE = '[aria-pressed="true"],[aria-current="page"],[aria-selected="true"]';

export default function SegSlider() {
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      for (const seg of document.querySelectorAll('.seg')) {
        const a = seg.querySelector(ACTIVE);
        if (!a || a.classList.contains('tab-marathon')) { seg.classList.remove('slid'); continue; }
        const sr = seg.getBoundingClientRect(), ar = a.getBoundingClientRect();
        seg.style.setProperty('--sx', `${ar.left - sr.left - seg.clientLeft}px`);
        seg.style.setProperty('--sy', `${ar.top - sr.top - seg.clientTop}px`);
        seg.style.setProperty('--sw', `${ar.width}px`);
        seg.style.setProperty('--sh', `${ar.height}px`);
        if (!seg.classList.contains('slid')) requestAnimationFrame(() => seg.classList.add('slid')); // eerste keer zonder animatie
      }
    };
    const later = () => { if (!raf) raf = requestAnimationFrame(update); };
    later();
    const mo = new MutationObserver(later);
    mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-current', 'aria-selected'] });
    window.addEventListener('resize', later);
    return () => { mo.disconnect(); window.removeEventListener('resize', later); if (raf) cancelAnimationFrame(raf); };
  }, []);
  return null;
}
