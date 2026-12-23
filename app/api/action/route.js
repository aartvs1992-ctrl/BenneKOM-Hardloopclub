// Alle acties van leden. Geen account nodig: een apparaat-id + naam, net als op de website.
import { after } from 'next/server';
import { all, find, insert, update, upsert, remove, claimSinglet } from '@/lib/db';
import { SINGLET, SHIRTS, SHIRT_ROUND } from '@/lib/content';
import { buildState } from '@/lib/state';
import { PACK_HEADER } from '@/lib/pack';
import { withTrainings, todayISO } from '@/lib/club';
import { workoutFor } from '@/lib/workouts';
import { checkLaps } from '@/lib/paceGame';
import { sendPush as pushNow, sendPushToDevices } from '@/lib/push';

// Meldingen pas versturen nadat het antwoord terug is, zodat de knop meteen reageert
const sendPush = (...args) => { after(() => pushNow(...args).catch(() => {})); };
import { profileMap } from '@/lib/profiles';
import { PR_BY_M, stravaActivityId } from '@/lib/prs';
import { mealOptions, saveParticipant, clearMeal, eventPrice } from '@/lib/meals';

export const dynamic = 'force-dynamic';

const clean = (s, max = 80) => String(s ?? '').trim().slice(0, max);
const bad = (msg) => Response.json({ error: msg }, { status: 400 });

export async function POST(req) {
  let b;
  try { b = await req.json(); } catch { return bad('Ongeldig verzoek.'); }
  const device = clean(b.device, 64);
  if (!clean(b.device, 64)) return bad('Apparaat onbekend. Herlaad de app.');
  // heeft dit toestel een profiel, dan altijd die naam gebruiken
  const prof = (await profileMap())[clean(b.device, 64)];
  const name = prof?.name || clean(b.name);
  if (!device) return bad('Apparaat onbekend. Herlaad de app.');

  try {
    switch (b.action) {
      case 'participate': {
        const events = withTrainings(await all('events'));
        const ev = events.find((e) => e.id === b.eventId);
        if (!ev) return bad('Dit evenement bestaat niet (meer).');
        if (b.on) {
          if (!name) return bad('Vul je naam in.');
          const here = await find('participants', { event_id: ev.id });
          if (ev.capacity && here.filter((p) => p.device_id !== device).length >= ev.capacity) return bad('Dit evenement zit vol.');
          const already = here.some((p) => p.device_id === device);
          // Maaltijdkeuze (bv. Pasta Run): verplicht kiezen als het event keuzes heeft, opmerking optioneel
          const opts = mealOptions(ev);
          const meal = opts.find((o) => o.toLowerCase() === clean(b.meal, 20).toLowerCase()) || '';
          if (opts.length && !meal) return bad('Kies ' + opts.map((o) => o.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' of $1') + '.');
          await saveParticipant(ev, device, name, meal, clean(b.mealNote, 160));
          // Melding aan de clubgenoten, niet bij gewone trainingen (dat zou te veel meldingen geven)
          if (!already && ev.type === 'samenloop' && ev.details?.by && ev.details.by !== device) {
            sendPush('signups', { title: `${name.split(' ')[0]} loopt mee`, body: `${ev.title}, ${ev.date.split('-').reverse().join('-')} om ${ev.time}`, url: '/event/' + ev.id }, null, ev.details.by);
          } else if (!already && ev.type !== 'training') {
            const d = new Date(ev.date + 'T12:00:00');
            const when = d.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Amsterdam' });
            sendPush('signups', { title: `${name.split(' ')[0]} doet mee aan ${ev.title}`, body: `${when}${ev.place ? ' · ' + ev.place.split(',')[0] : ''}. Ga je ook?`, url: '/event/' + ev.id }, device);
          }
        } else {
          await remove('participants', { event_id: ev.id, device_id: device });
          await clearMeal(ev.id, device);
        }
        break;
      }
      case 'offerRide': {
        if (!name) return bad('Vul eerst je naam in bij Meer.');
        const seats = Math.max(1, Math.min(8, parseInt(b.seats, 10) || 1));
        await insert('rides', { event_id: clean(b.eventId), device_id: device, driver: name, from_place: clean(b.from, 120) || 'Bennekom', depart_time: clean(b.time, 5) || '08:30', seats });
        sendPush('carpool', { title: 'Nieuwe rit in de carpool', body: `${name} heeft ${seats} ${seats === 1 ? 'plek' : 'plekken'} vrij.`, url: '/event/' + clean(b.eventId) }, device);
        break;
      }
      case 'cancelRide': {
        const ride = (await all('rides')).find((r) => r.id === b.rideId);
        if (!ride || ride.device_id !== device) return bad('Deze rit is niet van jou.');
        await remove('ride_passengers', { ride_id: ride.id });
        await remove('rides', { id: ride.id });
        break;
      }
      case 'joinRide': {
        const ride = (await all('rides')).find((r) => r.id === b.rideId);
        if (!ride) return bad('Deze rit bestaat niet meer.');
        if (b.on) {
          if (!name) return bad('Vul eerst je naam in bij Meer.');
          const pax = (await all('ride_passengers')).filter((p) => p.ride_id === ride.id && p.device_id !== device);
          if (pax.length >= ride.seats) return bad('Deze auto is vol.');
          await upsert('ride_passengers', { ride_id: ride.id, device_id: device, name }, ['ride_id', 'device_id']);
          sendPush('carpool', { title: 'Iemand rijdt met je mee', body: `${name} rijdt mee naar je rit van ${ride.depart_time}.`, url: '/event/' + ride.event_id }, null, ride.device_id);
        } else {
          await remove('ride_passengers', { ride_id: ride.id, device_id: device });
        }
        break;
      }
      case 'addResult': {
        if (!name) return bad('Vul eerst je naam in bij Meer.');
        const seconds = parseInt(b.seconds, 10);
        if (!(seconds >= 600 && seconds <= 3600)) return bad('Vul een tijd tussen 10:00 en 60:00 in.');
        await insert('challenge_results', { device_id: device, name, edition: clean(b.edition, 20), seconds });
        break;
      }
      case 'deleteResult': {
        const r = (await all('challenge_results')).find((x) => x.id === b.id);
        if (!r || r.device_id !== device) return bad('Deze tijd is niet van jou.');
        await remove('challenge_results', { id: r.id });
        break;
      }
      case 'addCooper': {
        if (!name) return bad('Vul eerst je naam in bij Meer.');
        const meters = parseInt(b.meters, 10);
        if (!(meters >= 1000 && meters <= 5500)) return bad('Vul een afstand tussen 1000 en 5500 meter in.');
        const day = /^\d{4}-\d{2}-\d{2}$/.test(b.date || '') ? b.date : null;
        if (!day || day > new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Amsterdam' })) return bad('Kies de datum van je test (niet in de toekomst).');
        await insert('cooper_results', { device_id: device, name, test_date: day, meters });
        break;
      }
      // All-time PR invullen, aanpassen of weghalen
      case 'setPr': {
        if (!name) return bad('Maak eerst een profiel aan.');
        const distance = parseInt(b.distance, 10), seconds = parseInt(b.seconds, 10);
        if (!PR_BY_M[distance]) return bad('Kies een afstand.');
        if (!(seconds > 0) || seconds / (distance / 1000) < 140 || seconds / (distance / 1000) > 900) return bad('Deze tijd klopt niet helemaal. Schrijf hem als 18:45 of 1:23:30.');
        const runDate = /^\d{4}-\d{2}-\d{2}$/.test(b.date || '') ? b.date : null;
        const url = b.url ? String(b.url).trim().slice(0, 200) : null;
        if (url && !stravaActivityId(url)) return bad('Plak een link naar een Strava-activiteit, zoals strava.com/activities/123456789.');
        await upsert('personal_records', { device_id: device, distance, seconds, run_date: runDate, strava_url: url, source: 'manual', updated_at: new Date().toISOString() }, ['device_id', 'distance']);
        break;
      }
      case 'deletePr': {
        await remove('personal_records', { device_id: device, distance: parseInt(b.distance, 10) || 0 });
        break;
      }
      case 'prsVisible': {
        const cur = (await find('profiles', { device_id: device }))[0];
        if (!cur) return bad('Maak eerst een profiel aan.');
        await update('profiles', { device_id: device }, { prefs: { ...(cur.prefs || {}), prsHidden: !b.on } });
        break;
      }
      // Wedstrijduitslag zelf invullen of aanpassen (gaat altijd voor op Strava)
      case 'setRace': {
        if (!name) return bad('Vul eerst je naam in bij Meer.');
        const ev = (await all('events')).find((e) => e.id === b.eventId && e.type === 'wedstrijd');
        if (!ev) return bad('Deze wedstrijd bestaat niet (meer).');
        if (ev.date > new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Amsterdam' })) return bad('Een tijd invullen kan vanaf de wedstrijddag.');
        const distance = parseInt(b.distance, 10), seconds = parseInt(b.seconds, 10);
        if (!(distance >= 1000 && distance <= 100000)) return bad('Kies een afstand.');
        if (!(seconds > 0) || seconds / (distance / 1000) < 140 || seconds / (distance / 1000) > 900) return bad('Deze tijd klopt niet helemaal. Schrijf hem als 47:12 of 1:45:30.');
        await upsert('race_results', { device_id: device, event_id: ev.id, distance, seconds, activity_id: null, source: 'manual' }, ['device_id', 'event_id']);
        break;
      }
      case 'deleteRace': {
        await remove('race_results', { device_id: device, event_id: String(b.eventId || '').slice(0, 120) });
        break;
      }
      // Blinde drempel: rondetijden invullen of aanpassen, vanaf de trainingsdag tot de sluiting
      case 'paceGame':
      case 'deletePaceGame': {
        const game = workoutFor(clean(b.gameId, 10))?.game;
        if (!game) return bad('Deze training bestaat niet.');
        const day = todayISO();
        if (day < game.id) return bad('Invullen kan vanaf de trainingsdag.');
        if (day > game.closes) return bad('De ranglijst is gesloten.');
        if (b.action === 'deletePaceGame') { await remove('pace_game_results', { game_id: game.id, device_id: device }); break; }
        if (!name) return bad('Vul eerst je naam in bij Meer.');
        const wrong = checkLaps(b.laps, game);
        if (wrong) return bad(wrong);
        await upsert('pace_game_results', { game_id: game.id, device_id: device, name, laps: b.laps }, ['game_id', 'device_id']);
        break;
      }
      case 'addCs': {
        if (!name) return bad('Vul eerst je naam in bij Meer.');
        const d3 = parseInt(b.d3, 10), d12 = parseInt(b.d12, 10);
        if (!(d3 >= 400 && d3 <= 1600)) return bad('Vul voor de 3 minuten een afstand tussen 400 en 1600 meter in.');
        if (!(d12 >= 1500 && d12 <= 5500)) return bad('Vul voor de 12 minuten een afstand tussen 1500 en 5500 meter in.');
        if (d12 / 12 >= d3 / 3) return bad('Je 12 minuten moeten per minuut langzamer zijn dan je 3 minuten. Kloppen de afstanden?');
        const day = /^\d{4}-\d{2}-\d{2}$/.test(b.date || '') ? b.date : null;
        if (!day || day > new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Amsterdam' })) return bad('Kies de datum van je test (niet in de toekomst).');
        await insert('cs_results', { device_id: device, name, test_date: day, d3, d12 });
        break;
      }
      case 'deleteCs': {
        const r = (await find('cs_results', { device_id: device })).find((x) => x.id === b.id);
        if (!r) return bad('Deze test is niet van jou.');
        await remove('cs_results', { id: r.id });
        break;
      }
      case 'deleteCooper': {
        const r = (await find('cooper_results', { device_id: device })).find((x) => x.id === b.id);
        if (!r) return bad('Deze test is niet van jou.');
        await remove('cooper_results', { id: r.id });
        break;
      }
      case 'paidReport': {
        // lid geeft aan dat hij via de betaallink heeft betaald; Aart bevestigt in Beheer
        const at = b.undo ? null : new Date().toISOString();
        if (b.what === 'event') {
          const evId = clean(b.eventId, 80);
          const mine = await find('participants', { event_id: evId, device_id: device });
          if (!mine.length) return bad('Je staat niet ingeschreven voor dit evenement.');
          await update('participants', { event_id: evId, device_id: device }, { paid_reported_at: at });
        } else if (b.what === 'singlet') {
          const mine = await find('singlet_claims', { batch: SINGLET.batch, device_id: device });
          if (!mine.length) return bad('Je hebt geen singlet geclaimd.');
          await update('singlet_claims', { id: mine[0].id }, { paid_reported_at: at });
        } else {
          const item = clean(b.item, 20);
          const mine = await find('shirt_interest', { device_id: device, item });
          if (!mine.length) return bad('Dit shirt staat niet op jouw lijst.');
          await update('shirt_interest', { device_id: device, item }, { paid_reported_at: at });
        }
        break;
      }
      case 'shirt': {
        // interesse voor een clubshirt: aanvinken (met maat en aantal) of weer uitvinken
        const item = SHIRTS.some((s) => s.id === b.item) ? b.item : null;
        if (!item) return bad('Kies een shirt.');
        if (SHIRT_ROUND.closed) return bad('Deze bestelronde is gesloten.');
        if (b.on === false) { await remove('shirt_interest', { device_id: device, item }); break; }
        const size = ['XS', 'S', 'M', 'L', 'XL', 'XXL'].includes(b.size) ? b.size : null;
        if (!size) return bad('Kies je maat.');
        if (!name) return bad('Vul eerst je naam in.');
        const qty = Math.min(5, Math.max(1, parseInt(b.qty, 10) || 1));
        await upsert('shirt_interest', { device_id: device, item, size, qty, name, updated_at: new Date().toISOString() }, ['device_id', 'item']);
        break;
      }
      case 'claimSinglet': {
        // race singlet: beperkte voorraad, één per lid
        if (!prof) return bad('Meld je eerst aan om een singlet te claimen.');
        const size = Object.keys(SINGLET.stock).includes(b.size) ? b.size : null;
        if (!size) return bad('Kies je maat.');
        const r = await claimSinglet(SINGLET.batch, device, name, size, SINGLET.stock[size]);
        if (r === 'op') return bad(`Maat ${size} is helaas net op.`);
        if (r === 'al') return bad('Je hebt al een singlet geclaimd.');
        break;
      }
      case 'unclaimSinglet': {
        const mine = await find('singlet_claims', { batch: SINGLET.batch, device_id: device });
        if (!mine.length) break;
        if (mine[0].status !== 'geclaimd') return bad('Je singlet is al overhandigd. Neem contact op met Aart.');
        await remove('singlet_claims', { batch: SINGLET.batch, device_id: device });
        break;
      }
      // Richttijd bij een wedstrijd waaraan je meedoet (afstand + tijd, of weghalen)
      case 'raceGoal': {
        if (!prof) return bad('Maak eerst een profiel aan.');
        const ev = (await all('events')).find((e) => e.id === clean(b.eventId, 80) && e.type === 'wedstrijd');
        if (!ev) return bad('Deze wedstrijd staat niet (meer) in de agenda.');
        const row = (await find('participants', { event_id: ev.id })).find((p) => p.device_id === device);
        if (!row) return bad('Meld je eerst aan met "Ik doe mee".');
        const dist = clean(b.distance, 40);
        const secs = b.seconds == null || b.seconds === '' ? null : Math.round(+b.seconds);
        if (dist && secs != null && !(secs >= 300 && secs <= 12 * 3600)) return bad('Deze tijd klopt niet helemaal.');
        try { await update('participants', { event_id: ev.id, device_id: device }, { goal_distance: dist || null, goal_seconds: dist ? secs : null }); }
        catch (err) { return bad(/goal_/.test(err.message) ? 'Richttijden werken nog niet: de database moet nog worden bijgewerkt.' : 'Opslaan lukte niet.'); }
        break;
      }
      // Kaartjesmarkt: startbewijs aanbieden of zoeken
      case 'ticketPost': {
        if (!prof) return bad('Maak eerst een profiel aan om kaartjes aan te bieden of te zoeken.');
        const t = b.ticket || {};
        const kind = t.kind === 'offer' ? 'offer' : t.kind === 'want' ? 'want' : null;
        if (!kind) return bad('Kies of je een kaartje aanbiedt of zoekt.');
        const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Amsterdam' });
        let title = clean(t.title, 80), date = /^\d{4}-\d{2}-\d{2}$/.test(t.date || '') ? t.date : null, eventId = null;
        if (t.eventId) {
          const ev = (await all('events')).find((e) => e.id === clean(t.eventId, 80) && e.type === 'wedstrijd');
          if (!ev) return bad('Deze wedstrijd staat niet (meer) in de agenda.');
          eventId = ev.id; title = ev.title; date = ev.date;
        }
        if (!title) return bad('Vul de naam van de wedstrijd in.');
        if (date && date < today) return bad('Deze wedstrijd is al geweest.');
        let price = null;
        if (kind === 'offer' && String(t.price ?? '').trim() !== '') {
          price = Math.round(parseFloat(String(t.price).replace(',', '.')) * 100) / 100;
          if (!(price >= 0 && price <= 500)) return bad('Vul een prijs in tussen 0 en 500 euro.');
        }
        if (kind === 'offer' && !t.fair) return bad('Bevestig dat je niet meer vraagt dan je zelf betaalde.');
        const row = { device_id: device, kind, event_id: eventId, title, race_date: date, distance: clean(t.distance, 40), price, note: clean(t.note, 300), status: 'open' };
        await insert('ticket_posts', row);
        // Wie het tegenovergestelde zoekt of aanbiedt voor dezelfde wedstrijd krijgt meteen een seintje
        const norm = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        const others = (await all('ticket_posts')).filter((x) => x.status === 'open' && x.kind !== kind && x.device_id !== device
          && (eventId ? x.event_id === eventId : norm(x.title) === norm(title) && String(x.race_date || '').slice(0, 10) === String(date || '')));
        if (others.length) {
          const first = name.split(' ')[0];
          await sendPushToDevices([...new Set(others.map((x) => x.device_id))], kind === 'offer'
            ? { title: `Kaartje voor ${title} aangeboden`, body: `${first} biedt een startbewijs aan${row.distance ? ' (' + row.distance + ')' : ''}. Jij zocht er een!`, url: '/kaartjes' }
            : { title: `Iemand zoekt jouw kaartje`, body: `${first} zoekt een startbewijs voor ${title}. Stuur een bericht via de app.`, url: '/kaartjes' }).catch(() => {});
        }
        break;
      }
      case 'ticketDone': {
        const id = clean(b.id, 64);
        const [row] = (await all('ticket_posts')).filter((x) => x.id === id);
        if (!row || row.device_id !== device) return bad('Deze oproep is niet (meer) van jou.');
        if (b.remove) await remove('ticket_posts', { id, device_id: device });
        else await update('ticket_posts', { id, device_id: device }, { status: 'gone' });
        break;
      }
      case 'planRun': {
        if (!prof) return bad('Meld je eerst aan om een loopje te plannen.');
        const r = b.run || {};
        const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Amsterdam' });
        if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date || '') || r.date < today) return bad('Kies een datum vanaf vandaag.');
        if (r.date > new Date(Date.now() + 90 * 864e5).toISOString().slice(0, 10)) return bad('Plan een loopje hooguit drie maanden vooruit.');
        if (!/^([01]?\d|2[0-3]):[0-5]\d$/.test(r.time || '')) return bad('Vul een tijd in, bijvoorbeeld 09:00.');
        if (!clean(r.place)) return bad('Vul een startpunt in.');
        const km = parseFloat(String(r.km || '').replace(',', '.'));
        if (!(km >= 1 && km <= 60)) return bad('Vul een afstand in tussen 1 en 60 km.');
        const pace = clean(r.pace, 20);
        if (!pace) return bad('Vul een tempo in, bijvoorbeeld 5:30 of praattempo.');
        const route = /^https:\/\//.test(r.route || '') ? clean(r.route, 400) : '';
        const id = 'loop-' + r.date + '-' + Math.random().toString(36).slice(2, 8);
        const kmTxt = String(Math.round(km * 10) / 10).replace('.', ',') + ' km';
        const title = clean(r.title, 60) || 'Samen ' + kmTxt + ' lopen';
        await insert('events', {
          id, type: 'samenloop', title, date: r.date, time: r.time.padStart(5, '0'), place: clean(r.place, 120),
          description: clean(r.note, 400), distances: kmTxt, capacity: null, registration: false, carpool: false, replaces_training: false,
          details: { pace: /^\d{1,2}[:.]\d{2}$/.test(pace) ? pace.replace('.', ':') + '/km' : pace, route, by: device, by_name: name },
        });
        await upsert('participants', { event_id: id, device_id: device, name }, ['event_id', 'device_id']);
        const d = new Date(r.date + 'T12:00:00');
        const when = d.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Amsterdam' });
        sendPush('samenloop', { title: `${name.split(' ')[0]} gaat ${kmTxt} lopen`, body: `${when} om ${r.time} · ${clean(r.place, 120).split(',')[0]}. Haak je aan?`, url: '/event/' + id }, device);
        break;
      }
      case 'cancelRun': {
        const ev = (await all('events')).find((e) => e.id === b.eventId && e.type === 'samenloop');
        if (!ev) return bad('Dit loopje bestaat niet (meer).');
        if (ev.details?.by !== device) return bad('Alleen de organisator kan dit loopje afzeggen.');
        const others = (await all('participants')).filter((p) => p.event_id === ev.id && p.device_id !== device);
        await remove('participants', { event_id: ev.id });
        await remove('events', { id: ev.id });
        for (const p of others) sendPush('signups', { title: `${ev.title} gaat niet door`, body: `${name.split(' ')[0]} heeft het loopje afgezegd.`, url: '/agenda#samenloop' }, null, p.device_id);
        break;
      }
      case 'suggest': {
        if (!clean(b.title)) return bad('Geef de wedstrijd een naam.');
        await insert('suggestions', { name: clean(b.title), date: b.date || null, place: clean(b.place), by_name: name });
        break;
      }
      case 'subscribe': {
        if (!b.subscription?.endpoint) return bad('Pushmeldingen worden niet ondersteund op dit apparaat.');
        await upsert('push_subscriptions', { endpoint: b.subscription.endpoint, device_id: device, subscription: b.subscription, prefs: b.prefs || {}, updated_at: new Date().toISOString() }, ['endpoint']);
        return Response.json({ ok: true });
      }
      case 'unsubscribe': {
        if (b.endpoint) await remove('push_subscriptions', { endpoint: b.endpoint });
        return Response.json({ ok: true });
      }
      default:
        return bad('Onbekende actie.');
    }
    return Response.json(await buildState(device, { packed: req.headers.get(PACK_HEADER) === '1' }));
  } catch (e) {
    if (/events_type_check|violates check/.test(String(e.message))) return bad('Samen lopen is nog niet ingesteld: draai updates.sql in Supabase.', 500);
    if (/paid_reported_at|paid/.test(String(e.message)) && /column/.test(String(e.message))) return bad(`Betalen is nog niet ingesteld: draai ${b.what === 'event' ? '023_betalen_events.sql' : '021_betalen.sql'} in Supabase.`, 500);
    if (/pace_game_results/.test(String(e.message))) return bad('De ranglijst is nog niet ingesteld: draai 042_blinde_drempel.sql in Supabase.', 500);
    if (/cooper_results/.test(String(e.message))) return bad('De coopertest is nog niet ingesteld: draai 028_coopertest.sql in Supabase.', 500);
    if (/singlet_claims|claim_singlet/.test(String(e.message))) return bad('Singlets claimen is nog niet ingesteld: draai 019_singlets.sql in Supabase.', 500);
    if (/shirt_interest/.test(String(e.message))) return bad('Shirtbestellingen zijn nog niet ingesteld: draai updates.sql in Supabase.', 500);
    return Response.json({ error: 'Opslaan lukte niet. Probeer het nog eens.' }, { status: 500 });
  }
}
