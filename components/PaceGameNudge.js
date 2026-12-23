'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { todayISO } from '@/lib/club';
import { WORKOUTS } from '@/lib/workouts';
import { rank, pct } from '@/lib/paceGame';

// Op Home, vanaf de trainingsavond: tijden invullen, en na de sluiting twee dagen lang de winnaar.
export default function PaceGameNudge() {
  const { data } = useApp();
  const [now, setNow] = useState(null);
  useEffect(() => { setNow({ day: todayISO(), hour: Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', hour: '2-digit', hourCycle: 'h23' }).format(new Date())) }); }, []);
  if (!now || !data?.paceGame) return null;
  const game = Object.values(WORKOUTS).map((w) => w.game).find((g) => g && (now.day > g.id || (now.day === g.id && now.hour >= 20)) && now.day <= g.showUntil);
  const id = game && 'training-' + game.id;
  if (!game || ![...data.events, ...(data.past || [])].some((e) => e.id === id)) return null;
  const list = rank(data.paceGame[game.id] || []);
  const mine = list.find((r) => r.p.me);
  const closed = now.day > game.closes;
  if (closed && !list.length) return null;
  const winners = list.filter((r) => r.place === 1).map((r) => r.p.name).join(' en ');
  return (
    <section className="panel callout">
      <b>{closed ? `${winners} wint de Blinde drempel` : 'Blinde drempel: hoe goed was jouw gevoel?'}</b>
      <p>{closed ? `Met een afwijking van ${pct(list[0].score)}. De oliebollen zijn verdiend.` : mine ? `Je staat op plek ${mine.place} van ${list.length}. Invullen kan t/m ${game.closesLabel}.` : `Vul je rondetijden in t/m ${game.closesLabel} en maak kans op een zak oliebollen.`}</p>
      <Link className="link" href={`/event/${id}`}>{closed || mine ? 'Bekijk de ranglijst ›' : 'Vul je tijden in ›'}</Link>
    </section>
  );
}
