'use client';
// Vaste actiebalk op een evenementpagina: zolang de aanmeldknop niet in beeld is, zweeft hij boven de tabbalk.
// Hij gebruikt de echte knop op de pagina (data-primary), dus het werkt voor trainingen, specials en wedstrijden.
import { useEffect, useState } from 'react';
import { dparts } from '@/lib/content';

export default function StickyAction({ e }) {
  const [show, setShow] = useState(false);
  const [label, setLabel] = useState('');
  useEffect(() => {
    let io = null, target = null;
    const hook = () => {
      const btn = document.querySelector('[data-primary]');
      if (btn === target) return;
      io?.disconnect(); target = btn;
      if (!btn) { setShow(false); return; }
      setLabel((btn.textContent || '').replace(/\s+/g, ' ').trim());
      const panel = btn.closest('.panel') || btn;
      io = new IntersectionObserver(([en]) => setShow(!en.isIntersecting && en.boundingClientRect.top > 0), { rootMargin: '0px 0px -90px 0px' });
      io.observe(panel);
    };
    hook();
    const mo = new MutationObserver(hook); // na aanmelden verdwijnt de knop (of verandert hij)
    mo.observe(document.querySelector('main') || document.body, { childList: true, subtree: true });
    return () => { mo.disconnect(); io?.disconnect(); };
  }, [e.id]);
  if (!show) return null;
  const p = dparts(e.date);
  const go = () => {
    const btn = document.querySelector('[data-primary]');
    if (!btn) return;
    if (btn.disabled) btn.scrollIntoView({ behavior: 'smooth', block: 'center' }); // bijv. eerst een keuze maken
    else btn.click();
  };
  return (
    <div className="sticky-action" role="region" aria-label="Aanmelden">
      <span className="sa-t"><b>{e.title}</b><br /><span className="small muted">{p.w} {p.d} {p.m}{e.time ? ' · ' + e.time : ''}</span></span>
      <button className="btn btn-gold btn-sm" onClick={go}>{label.length > 22 ? 'Ik ben erbij' : label || 'Ik ben erbij'}</button>
    </div>
  );
}
