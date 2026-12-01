'use client';
import Link from 'next/link';
import { useApp } from '@/components/AppProvider';
import { Loading, PhotoHeader, Avatar } from '@/components/ui';
import { CLUB } from '@/lib/club';
import Icon from '@/components/Icon';

// Het menu, in groepjes zodat leden sneller vinden wat ze zoeken
const GROUPS = [
  ['Mijn BenneKOM', [
    ['/badges', 'Mijn badges', 'Verdien badges met trainingen, Challenges en events', 'medal', '#C98C14'],
    ['/challenge', 'Challenges', 'Jouw 5 km-tijden en je CS-test met tempo\'s', 'stopwatch', '#2E8B57'],
    ['/tools', 'Training & tempo', "Jouw tempo's, uitleg, voorspeller en splits", 'gauge', '#2F6FD6'],
    ['/berichten', 'Berichten', 'Stuur clubgenoten een bericht', 'chat', '#1E9BD7'],
    ['/meldingen', 'Meldingen', 'Pushmeldingen instellen', 'bell', '#E0533D'],
  ]],
  ['Club', [
    ['/kaartjes', 'Kaartjes', 'Startbewijs over of zoek je er een?', 'ticket', '#2F6FD6'],
    ['/leden', 'Clubgenoten', 'Bekijk profielen, antwoorden en badges van andere lopers', 'users', '#7B5BD6'],
    ['/nieuws', 'Nieuws & media', 'Van de club en BenneKOM in de media', 'news', '#5A6B85'],
    ['/partners', 'Partners', 'Korting bij Runners World Ede, Fitsynergy en Thrive', 'tag', '#D9822B'],
    ['/verhaal', 'Het ontstaan van BenneKOM', 'Hoe Bennekom een loopclub kreeg', 'book', '#071E3E'],
  ]],
  ['Clubkleding', [
    ['/shirt', 'Clubshirt', 'Besteld · levering rond de derde week van januari', 'shirt', '#1F4FA0'],
    ['/singlet', 'Race singlet', 'Beperkte oplage: claim de jouwe', 'singlet', '#C98C14'],
  ]],
  ['Volg ons', [
    [CLUB.strava, 'Strava-club', '', 'route', '#FC4C02'],
    [CLUB.instagram, 'Instagram', 'Foto\'s en impressies', 'camera', '#D6336C'],
  ]],
];

export default function Meer() {
  const { local, data } = useApp();
  if (!local) return <Loading />;

  return (
    <>
      <PhotoHeader src="/club/karikaturenwand.jpg" title="Meer" sub="Hardloopclub BenneKOM · sinds 2025 · iedereen welkom" pos="center 30%" />
      <Link className="panel join-card" href="/profiel">
        <Avatar name={data?.me?.name || local.name || '?'} src={data?.me?.avatar} size={56} />
        <span style={{ minWidth: 0 }}><b>{data?.me ? data.me.name : 'Meld je aan'}</b><br /><span className="small muted">{data?.me ? 'Mijn profiel: naam, foto en code voor een ander toestel' : 'Naam en e-mail, dan krijg je de kortingscodes van onze partners'}</span></span>
        <span className="chev">›</span>
      </Link>
      <Link className="panel join-card physio-card" href="/fysio">
        <span className="physio-ico" aria-hidden="true">+</span>
        <span style={{ minWidth: 0 }}><b>Pijntje of blessure?</b><br /><span className="small muted">Neem contact op met fysiotherapeut {CLUB.physio.name}</span></span>
        <span className="chev">›</span>
      </Link>
      {GROUPS.map(([kop, items]) => (
        <section className="section" key={kop}>
          <h2>{kop}</h2>
          <div className="list">
            {items.filter(([h]) => h !== '/kaartjes' || (data?.tickets != null)).map(([h, t, sub, icon, color]) => {
              const ext = h.startsWith('http');
              const inner = <>
                <span className="mi" style={{ background: color }}><Icon name={icon} /></span>
                <span style={{ minWidth: 0 }}><span className="t">{t}</span>{sub && <><br /><span className="s">{sub}</span></>}</span>
                <span className="chev">{ext ? <Icon name="external" size="0.9em" /> : '›'}</span>
              </>;
              return ext
                ? <a key={h} className="row mrow" href={h} target="_blank" rel="noopener noreferrer">{inner}</a>
                : <Link key={h} className="row mrow" href={h}>{inner}</Link>;
            })}
          </div>
        </section>
      ))}
      <p className="proto">Hardloopclub BenneKOM · sinds 2025 · meedoen is gratis · <Link href="/beheer">Beheer</Link></p>
    </>
  );
}
