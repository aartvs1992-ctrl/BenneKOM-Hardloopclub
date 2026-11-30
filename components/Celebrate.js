'use client';
import { useEffect, useRef, useState } from 'react';

const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const COLORS = ['#E2B74A', '#F4D27A', '#C99A1E', '#071E3E', '#FFFFFF', '#5CC892', '#3B6CB5'];

// Confetti-knal vanuit een punt op het scherm (of vanuit het midden van een element). Doet niets bij 'minder beweging'.
export function confetti(at, { count = 110, spread = 1 } = {}) {
  if (typeof document === 'undefined' || calm()) return;
  let x = innerWidth / 2, y = innerHeight / 3;
  if (at?.getBoundingClientRect) { const r = at.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
  else if (at && typeof at.x === 'number') ({ x, y } = at);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const c = document.createElement('canvas');
  c.className = 'confetti';
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  document.body.appendChild(c);
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);
  const parts = Array.from({ length: count }, () => {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1 * spread;
    const v = 7 + Math.random() * 9;
    return {
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2,
      w: 6 + Math.random() * 6, h: 4 + Math.random() * 5, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
      f: Math.random() * 6, color: COLORS[(Math.random() * COLORS.length) | 0], round: Math.random() < 0.25,
    };
  });
  const t0 = performance.now();
  const step = (now) => {
    const t = now - t0;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const fade = Math.max(0, Math.min(1, (2200 - t) / 500));
    for (const p of parts) {
      p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.32; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.f += 0.12;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.scale(1, Math.cos(p.f)); // draaiend papiertje
      ctx.fillStyle = p.color;
      if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.h / 2, 0, Math.PI * 2); ctx.fill(); }
      else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (t < 2200) requestAnimationFrame(step); else c.remove();
  };
  requestAnimationFrame(step);
}

// Getal dat naar zijn waarde toe telt (bijv. een nieuwe PR-tijd). fmt maakt er tekst van.
export function CountUp({ from = 0, to, fmt = (n) => String(Math.round(n)), ms = 1100, delay = 0 }) {
  const [v, setV] = useState(() => (calm() ? to : from));
  const raf = useRef(0);
  useEffect(() => {
    if (calm()) { setV(to); return; }
    let t0 = 0;
    const tick = (now) => {
      if (!t0) t0 = now;
      const k = Math.min(1, Math.max(0, (now - t0 - delay) / ms));
      const e = 1 - Math.pow(1 - k, 3);
      setV(from + (to - from) * e);
      if (k < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [from, to, ms, delay]);
  return <>{fmt(v)}</>;
}
