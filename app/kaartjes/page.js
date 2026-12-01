'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/components/AppProvider';
import { Loading, Avatar, MemberSheet } from '@/components/ui';
import { MON, euro } from '@/lib/content';
import Icon from '@/components/Icon';
import Empty from '@/components/Empty';
import FadeImg from '@/components/FadeImg';
import { usePhotos } from '@/lib/usePhotos';

// Foto bij een kaartje: een eigen foto van leden uit het album van die wedstrijd, anders een vaste wedstrijdfoto van de club
const RACE_PHOTOS = ['race-rein', 'race-rob', 'klaar-voor-de-start', 'start-runners-world', 'door-de-boog', 'binnenkomst-onder-de-boog', 'finish-felicitaties', 'juichen',
  'supporters-bij-de-boog', 'vuist-omhoog', 'vol-focus', 'voorop-lopen', 'groep-met-tempo', 'verhaal-aart-wedstrijd'].map((n) => `/club/${n}.jpg`);
// Waar het gezicht zit, zodat de uitsnede op een smal kaartje goed valt
const FOCUS = { '/club/race-rob.jpg': 'center top', '/club/race-rein.jpg': 'center 34%' };
const norm = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
function raceImage(t, photos) {
  const k = norm(t.title);
  const own = (photos || []).find((p) => !p.video && p.album && k && (norm(p.album).includes(k) || k.includes(norm(p.album))));
  if (own) return own.url;
  // eigen clubfoto's van een bepaalde wedstrijd
  if (k.includes('zevenheuvel')) return t.id.charCodeAt(0) % 2 ? '/club/race-rob.jpg' : '/club/race-rein.jpg';
  let h = 0;
  for (const c of k || t.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return RACE_PHOTOS[h % RACE_PHOTOS.length];
}

const DAYS = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
const dLabel = (iso) => { if (!iso) return ''; const d = new Date(iso + 'T12:00:00Z'); return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MON[d.getUTCMonth()]}`; };
// '8 · 16,1 · 25 km (5–7 feb)' → ['8 km', '16,1 km', '25 km']; '5 km, 10 km en halve marathon' → ['5 km', '10 km', 'halve marathon']
function distOptions(str) {
  if (!str) return [];
  const s = String(str).replace(/\([^)]*\)/g, ' ');
  const km = /km/i.test(s);
  return s.split(/\s*[·•\/;]\s*|,\s+|\s+en\s+/i).map((x) => x.trim()).filter(Boolean)
    .map((x) => (km && /^\d+([.,]\d+)?$/.test(x) ? x + ' km' : x)).slice(0, 8);
}
const EMPTY = { kind: 'offer', eventId: '', title: '', date: '', distance: '', price: '', note: '', fair: false };

export default function Kaartjes() {
  const { data, local, act } = useApp();
  const { photos } = usePhotos();
  const [tab, setTab] = useState('offer');
  const [form, setForm] = useState(null); // open formulier
  const [busy, setBusy] = useState(false);
  const [who, setWho] = useState(null);
  const [sure, setSure] = useState(null);
  // ?race=<eventId>: vanaf een wedstrijdpagina meteen het formulier met die wedstrijd, of het lijstje gefilterd
  const [race, setRace] = useState('');
  useEffect(() => { setRace(new URLSearchParams(location.search).get('race') || ''); }, []);

  const races = useMemo(() => (data?.events || []).filter((e) => e.type === 'wedstrijd'), [data]);
  if (!local || !data) return <Loading />;
  if (!data.me) return (
    <>
      <h1>Kaartjes</h1>
      <Empty art="calendar" title="Alleen voor leden" action={<Link className="btn btn-gold" href="/profiel">Maak je profiel aan</Link>}>Bied een startbewijs aan of zoek er een voor een uitverkochte wedstrijd. Daarvoor heb je een profiel nodig.</Empty>
    </>
  );
  // tabel nog niet aangemaakt (supabase/040_kaartjes.sql): voor leden gewoon 'binnenkort'
  if (data.tickets === null) return <><h1>Kaartjes</h1><Empty art="calendar" title="Binnenkort">Hier kun je straks een startbewijs aanbieden of er een zoeken.</Empty></>;

  const all = data.tickets || [];
  const raceTitle = race && (races.find((e) => e.id === race)?.title || all.find((t) => t.eventId === race)?.title);
  const list = all.filter((t) => t.kind === tab && (!race || t.eventId === race));
  const count = (k) => all.filter((t) => t.kind === k && (!race || t.eventId === race)).length;
  // past bij iets van mezelf? (ik zoek en dit is een aanbod voor dezelfde wedstrijd, of andersom)
  const key = (t) => t.eventId || (t.title.toLowerCase().replace(/[^a-z0-9]/g, '') + '|' + (t.date || ''));
  const myKeys = { offer: new Set(all.filter((t) => t.mine && t.kind === 'offer').map(key)), want: new Set(all.filter((t) => t.mine && t.kind === 'want').map(key)) };
  const isMatch = (t) => !t.mine && myKeys[t.kind === 'offer' ? 'want' : 'offer'].has(key(t));

  const open = (kind) => {
    const ev = races.find((e) => e.id === race);
    setForm({ ...EMPTY, kind, eventId: ev ? ev.id : '', distance: '' });
  };
  const ev = form?.eventId ? races.find((e) => e.id === form.eventId) : null;
  const dists = distOptions(ev?.distances);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    const ok = await act('ticketPost', { ticket: { ...form, eventId: form.eventId === 'anders' ? '' : form.eventId } },
      form.kind === 'offer' ? 'Je kaartje staat erop. Zoekers krijgen een seintje.' : 'Je zoekoproep staat erop. Je krijgt een seintje als er een kaartje komt.');
    setBusy(false);
    if (ok) { setTab(form.kind); setForm(null); }
  }

  return (
    <>
      {/* Bovenaan: BenneKOM'ers op de Zevenheuvelenloop, rustig wisselend */}
      <header className="photo-header tk-hero">
        <span className="tk-slide" style={{ backgroundImage: 'url("/club/race-rein.jpg")', backgroundPosition: 'center 30%' }} aria-hidden="true" />
        <span className="tk-slide b" style={{ backgroundImage: 'url("/club/race-rob.jpg")', backgroundPosition: 'center top' }} aria-hidden="true" />
        <h1>Kaartjes</h1>
        <p>Kun je niet lopen? Bied je startbewijs aan. Wedstrijd uitverkocht? Laat weten dat je er een zoekt.</p>
      </header>
      {race && <p className="note">Alleen voor <b>{raceTitle || 'deze wedstrijd'}</b>. <button className="link" onClick={() => setRace('')}>Alle wedstrijden ›</button></p>}

      <div className="btn-row">
        <button className="btn btn-gold" onClick={() => open('offer')}><Icon name="ticket" /> Kaartje aanbieden</button>
        <button className="btn btn-line" onClick={() => open('want')}>Ik zoek een kaartje</button>
      </div>

      <div className="seg agenda-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'offer'} aria-pressed={tab === 'offer'} onClick={() => setTab('offer')}>Aangeboden <span className="cnt">{count('offer')}</span></button>
        <button role="tab" aria-selected={tab === 'want'} aria-pressed={tab === 'want'} onClick={() => setTab('want')}>Gezocht <span className="cnt">{count('want')}</span></button>
      </div>

      {list.length ? (
        <div className="tickets">
          {list.map((t) => (
            <article key={t.id} className={'panel ticket' + (t.kind === 'offer' ? ' offer' : ' want') + (isMatch(t) ? ' match' : '')}>
              <div className="ticket-photo">
                <FadeImg src={raceImage(t, photos)} width={640} alt="" style={{ objectPosition: FOCUS[raceImage(t, photos)] || "center 35%" }} />
                <span className="ticket-kind">{t.kind === 'offer' ? 'Aangeboden' : 'Gezocht'}</span>
                {t.price != null && <span className="ticket-price num">{t.price === 0 ? 'Gratis' : euro(t.price)}</span>}
                {isMatch(t) && <span className="ticket-match"><Icon name="sparkle" /> {t.kind === 'offer' ? 'Jij zocht deze!' : 'Jij biedt deze aan!'}</span>}
              </div>
              <h3 className="ticket-title">{t.eventId ? <Link href={'/event/' + t.eventId}>{t.title}</Link> : t.title}</h3>
              <p className="small muted" style={{ margin: 0 }}>{[dLabel(t.date), t.distance].filter(Boolean).join(' · ') || 'Datum onbekend'}</p>
              {t.note && <p className="ticket-note">{t.note}</p>}
              <div className="ticket-foot">
                <button type="button" className="ticket-who" onClick={() => setWho(t.p)}>
                  <Avatar name={t.p.name} src={t.p.avatar} size={30} /><span>{t.mine ? 'Jij' : (t.p.name || '').split(' ')[0]}</span>
                </button>
                {t.mine ? (
                  sure === t.id
                    ? <span className="btn-row"><button className="btn btn-sm btn-gold" onClick={async () => { await act('ticketDone', { id: t.id }, t.kind === 'offer' ? 'Top, je kaartje is weg!' : 'Fijn dat je een kaartje hebt!'); setSure(null); }}>{t.kind === 'offer' ? 'Ja, hij is weg' : 'Ja, gevonden'}</button><button className="btn btn-sm btn-ghost" onClick={() => setSure(null)}>Nee</button></span>
                    : <span className="btn-row"><button className="btn btn-sm btn-line" onClick={() => setSure(t.id)}>{t.kind === 'offer' ? 'Weg' : 'Gevonden'}</button><button className="link small" onClick={() => act('ticketDone', { id: t.id, remove: true }, 'Oproep verwijderd')}>Verwijderen</button></span>
                ) : t.p.dm
                  ? <Link className="btn btn-sm btn-gold" href={'/berichten/' + t.p.dm}><Icon name="chat" /> Stuur bericht</Link>
                  : <span className="small muted">Ontvangt geen berichten</span>}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Empty art="calendar" title={tab === 'offer' ? 'Geen kaartjes aangeboden' : 'Niemand zoekt nu een kaartje'}
          action={<button className="btn btn-gold" onClick={() => open(tab)}>{tab === 'offer' ? 'Bied een kaartje aan' : 'Ik zoek een kaartje'}</button>}>
          {tab === 'offer' ? 'Kun je zelf niet lopen? Zet je startbewijs hier, dan vindt een clubgenoot het snel.' : 'Zoek je een kaartje voor een uitverkochte wedstrijd? Zet een oproep, dan krijg je een seintje als er een komt.'}
        </Empty>
      )}

      <p className="small muted">Afrekenen regel je samen, bijvoorbeeld met een Tikkie. Bij de meeste wedstrijden moet het startbewijs officieel worden overgeschreven via de organisatie, anders loopt de nieuwe loper op jouw naam.</p>

      {form && (
        <div className="sheet-bg" onClick={() => setForm(null)}>
          <form className="sheet" role="dialog" aria-modal="true" aria-label={form.kind === 'offer' ? 'Kaartje aanbieden' : 'Kaartje zoeken'} onClick={(e) => e.stopPropagation()} onSubmit={submit}>
            <h3>{form.kind === 'offer' ? 'Kaartje aanbieden' : 'Ik zoek een kaartje'}</h3>
            <div className="seg">
              <button type="button" aria-pressed={form.kind === 'offer'} onClick={() => setForm({ ...form, kind: 'offer' })}>Aanbieden</button>
              <button type="button" aria-pressed={form.kind === 'want'} onClick={() => setForm({ ...form, kind: 'want' })}>Zoeken</button>
            </div>
            <div className="field">
              <label htmlFor="tk-race">Wedstrijd</label>
              <select className="input" id="tk-race" value={form.eventId} onChange={(e) => setForm({ ...form, eventId: e.target.value, distance: '' })} required>
                <option value="">Kies een wedstrijd</option>
                {races.map((e) => <option key={e.id} value={e.id}>{e.title} · {dLabel(e.date)}</option>)}
                <option value="anders">Een andere wedstrijd…</option>
              </select>
            </div>
            {form.eventId === 'anders' && (
              <div className="grid2">
                <div className="field"><label htmlFor="tk-title">Naam</label><input className="input" id="tk-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Bijv. Dam tot Damloop" required /></div>
                <div className="field"><label htmlFor="tk-date">Datum</label><input className="input" id="tk-date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
              </div>
            )}
            <div className="field">
              <label htmlFor="tk-dist">Afstand {form.kind === 'want' && <span className="muted">(optioneel)</span>}</label>
              {dists.length > 1
                ? <div className="chips">{dists.map((d) => <button type="button" key={d} className={'chip' + (form.distance === d ? ' on' : '')} aria-pressed={form.distance === d} onClick={() => setForm({ ...form, distance: form.distance === d ? '' : d })}>{d}</button>)}</div>
                : <input className="input" id="tk-dist" value={form.distance} onChange={(e) => setForm({ ...form, distance: e.target.value })} placeholder="Bijv. 10 km" />}
            </div>
            {form.kind === 'offer' && (
              <div className="field">
                <label htmlFor="tk-price">Prijs in euro</label>
                <input className="input" id="tk-price" inputMode="decimal" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="Wat je zelf betaalde, of minder" />
              </div>
            )}
            <div className="field">
              <label htmlFor="tk-note">Toelichting <span className="muted">(optioneel)</span></label>
              <textarea className="input" id="tk-note" rows="2" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder={form.kind === 'offer' ? 'Bijv. startvak C, overschrijven kan tot 1 november' : 'Bijv. liefst de 10 km'} />
            </div>
            {form.kind === 'offer' && (
              <label className="tk-fair">
                <input type="checkbox" checked={form.fair} onChange={(e) => setForm({ ...form, fair: e.target.checked })} required />
                <span>Ik vraag niet meer dan ik zelf betaalde</span>
              </label>
            )}
            <button className="btn btn-gold" type="submit" disabled={busy}>{busy ? 'Even geduld…' : form.kind === 'offer' ? 'Kaartje aanbieden' : 'Zoekoproep plaatsen'}</button>
            <button className="btn btn-ghost" type="button" onClick={() => setForm(null)}>Annuleren</button>
          </form>
        </div>
      )}
      {who && <MemberSheet p={who} onClose={() => setWho(null)} />}
    </>
  );
}
