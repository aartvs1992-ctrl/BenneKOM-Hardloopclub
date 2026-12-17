'use client';
// Op Home: een uitgelichte training (bijv. CS-test + nieuwjaarsproost) al ruim van tevoren naar voren halen,
// ook als hij nog niet de eerstvolgende training is. Met hoeveel er komen en direct aanmelden.
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { confetti } from './Celebrate';
import { useApp } from './AppProvider';
import { AttendButton, FaceStack } from './ui';
import { dparts } from '@/lib/content';
import { workoutFor, highlighted } from '@/lib/workouts';

export default function HighlightCard({ skip }) {
  const { data, local, act } = useApp();
  const e = highlighted(data?.events);
  const ref = useRef(null);
  // eenmalig per toestel een confettiknal als het kaartje in beeld komt
  useEffect(() => {
    if (!e || !ref.current || typeof IntersectionObserver === 'undefined') return;
    const key = 'bk-hl-confetti-' + e.id;
    try { if (localStorage.getItem(key)) return; } catch { return; }
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      try { localStorage.setItem(key, '1'); } catch {}
      setTimeout(() => confetti(ref.current, { count: 120 }), 300);
    }, { threshold: 0.6 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [e?.id]);
  if (!e || e.id === skip) return null;
  const w = workoutFor(e.date);
  const p = dparts(e.date);
  const going = Boolean(data.mine?.[e.id]);
  const n = data.counts?.[e.id] || 0;
  return (
    <section className="panel hl-card" ref={ref}>
      <span className="hl-sparks" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ '--x': (i * 37) % 100 + '%', '--y': (i * 53) % 100 + '%', '--d': (i % 7) * 0.35 + 's' }} />)}</span>
      <span className="hl-ribbon" aria-hidden="true">🎆 Proost op 2027 🥂</span>
      {w.highlight.image && <Link href={'/event/' + e.id} className="hl-photo" style={{ backgroundImage: `url(${w.highlight.image})` }} aria-hidden="true" tabIndex={-1} />}
      <Link href={'/event/' + e.id} className="hl-top">
        <span className="hl-date"><span className="d">{p.d}</span><span className="m">{p.w} {p.m}</span></span>
        <span style={{ minWidth: 0 }}>
          <span className="hl-eb">{w.highlight.label} · {e.time || '19:30'}</span>
          <b className="hl-title">{w.title}</b>
        </span>
      </Link>
      <p className="hl-text">{w.highlight.teaser}</p>
      <div className="hl-foot">
        {n > 0 ? <span className="hl-count"><FaceStack list={data.names?.[e.id] || []} max={5} size={28} /><span className="small">{n} {n === 1 ? 'loper' : 'lopers'} aangemeld</span></span>
          : <span className="small muted">Wees de eerste die zich aanmeldt</span>}
        <AttendButton e={e} going={going} act={act} local={local} />
      </div>
    </section>
  );
}
