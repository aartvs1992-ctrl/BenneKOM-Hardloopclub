// Beheer: events, nieuws, voorstellen en handmatige pushmeldingen. Beveiligd met ADMIN_PASSWORD.
import { all, insert, upsert, update, remove, usingSupabase, deleteFile, putFile, fileUrl } from '@/lib/db';
import { mailKey } from '@/lib/email';
import { SINGLET, dparts, CANCELLED } from '@/lib/content';
import { listPhotos } from '@/lib/photos';
import { mealOptions, mealOf, eventPrice } from '@/lib/meals';
import { withTrainings } from '@/lib/club';
import { BADGE, profileFilled, PROFILE_FIELDS } from '@/lib/badges';
import { DEFAULT_DETAILS } from '@/lib/seed';
import { sendPush, sendPushToDevices, pushReady } from '@/lib/push';
import { mailReady, sendClubMail } from '@/lib/mailcode';

export const dynamic = 'force-dynamic';

const clean = (s, max = 200) => String(s ?? '').trim().slice(0, max);
const slug = (s) => clean(s, 60).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return Response.json({ error: 'Stel eerst ADMIN_PASSWORD in bij Vercel.' }, { status: 403 });
  if (b.password !== pw) return Response.json({ error: 'Wachtwoord klopt niet.' }, { status: 401 });

  try {
    switch (b.action) {
      case 'load':
        break;
      case 'saveEvent': {
        const e = b.event || {};
        if (!clean(e.title) || !/^\d{4}-\d{2}-\d{2}$/.test(e.date || '')) return Response.json({ error: 'Titel en datum zijn verplicht.' }, { status: 400 });
        const row = {
          id: e.id || `${slug(e.title)}-${e.date}`,
          type: ['special', 'wedstrijd', 'challenge', 'training', 'samenloop'].includes(e.type) ? e.type : 'special',
          title: clean(e.title, 100), date: e.date, time: clean(e.time, 5), place: clean(e.place, 120),
          description: clean(e.description, 1000), distances: clean(e.distances, 120),
          capacity: e.capacity ? parseInt(e.capacity, 10) : null,
          registration: !!e.registration, carpool: !!e.carpool, replaces_training: !!e.replaces_training,
          url: /^https?:\/\//.test(e.url || '') ? clean(e.url, 300) : '',
        };
        const dt = e.details || {};
        const img = (u) => (/^(https?:\/\/|\/club\/)/.test(u || '') ? clean(u, 400) : '');
        const det = {
          image: img(dt.image), story: clean(dt.story, 4000), program: clean(dt.program, 1500),
          bring: clean(dt.bring, 800), cost: clean(dt.cost, 120),
          deadline: /^\d{4}-\d{2}-\d{2}$/.test(dt.deadline || '') ? dt.deadline : '',
          host: clean(dt.host?.name, 80) ? { name: clean(dt.host.name, 80), role: clean(dt.host.role, 80), bio: clean(dt.host.bio, 800), photo: img(dt.host.photo) } : null,
        };
        if (det.image || det.story || det.program || det.bring || det.cost || det.host || det.deadline) row.details = det;
        else if (e.details) row.details = null;
        await upsert('events', row, ['id']);
        if (b.notify) await sendPush(row.type === 'wedstrijd' ? 'races' : 'events', { title: row.type === 'wedstrijd' ? 'Nieuwe wedstrijd in de agenda' : 'Nieuw van BenneKOM', body: `${row.title} · ${row.date.split('-').reverse().join('-')}`, url: '/event/' + row.id });
        break;
      }
      case 'uploadImage': {
        // foto voor een special (sfeerfoto of gastspreker), al verkleind in de browser
        const m = /^data:(image\/jpeg);base64,(.+)$/.exec(b.image || '');
        if (!m) return Response.json({ error: 'Dit bestand is geen foto.' }, { status: 400 });
        const buf = Buffer.from(m[2], 'base64');
        if (buf.length > 1500 * 1024) return Response.json({ error: 'Deze foto is te groot.' }, { status: 400 });
        const path = `specials/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`;
        await putFile(path, buf, m[1]);
        return Response.json({ url: fileUrl(path) });
      }
      case 'deleteEvent':
        await remove('events', { id: clean(b.id) });
        await remove('participants', { event_id: clean(b.id) });
        break;
      case 'saveNews': {
        const n = b.news || {};
        if (!clean(n.title)) return Response.json({ error: 'Een bericht heeft een titel nodig.' }, { status: 400 });
        const row = { author: clean(n.author, 40) || 'Bestuur', title: clean(n.title, 120), body: clean(n.body, 4000), event_id: n.event_id || null, published_at: /^\d{4}-\d{2}-\d{2}$/.test(n.published_at || '') ? n.published_at : new Date().toISOString().slice(0, 10) };
        const link = /^https?:\/\//.test(n.url || '') ? clean(n.url, 400) : '';
        const pic = /^(https?:\/\/|\/club\/)/.test(n.image || '') ? clean(n.image, 400) : '';
        if (link || pic) Object.assign(row, { url: link, image: pic });
        await insert('news', row);
        break;
      }
      case 'deleteNews':
        await remove('news', { id: b.id });
        break;
      case 'deleteSuggestion':
        await remove('suggestions', { id: b.id });
        break;
      case 'addParticipants': {
        // namen overnemen (bijv. van een Strava-event); één naam per regel
        const ev = clean(b.eventId, 80);
        if (!ev) return Response.json({ error: 'Kies een evenement.' }, { status: 400 });
        const existing = new Set((await all('participants')).filter((p) => p.event_id === ev).map((p) => p.name.toLowerCase()));
        const names = String(b.names || '').split(/\n|,/).map((n) => clean(n, 80)).filter(Boolean);
        let added = 0;
        for (const name of names) {
          if (existing.has(name.toLowerCase())) continue;
          existing.add(name.toLowerCase());
          await upsert('participants', { event_id: ev, device_id: 'beheer-' + slug(name), name }, ['event_id', 'device_id']);
          added++;
        }
        if (!names.length) return Response.json({ error: 'Vul minstens één naam in.' }, { status: 400 });
        b.added = added;
        break;
      }
      case 'removeParticipant':
        await remove('participants', { event_id: clean(b.eventId, 80), device_id: clean(b.device, 80) });
        break;
      case 'saveMedia': {
        const m = b.media || {};
        if (!clean(m.outlet) || !clean(m.title)) return Response.json({ error: 'Vul het medium en de titel in.' }, { status: 400 });
        await insert('media', { outlet: clean(m.outlet, 60), title: clean(m.title, 160), published: /^\d{4}-\d{2}$/.test(m.published || '') ? m.published : '', url: /^https?:\/\//.test(m.url || '') ? clean(m.url, 400) : '', summary: clean(m.summary, 400) });
        break;
      }
      case 'savePartner': {
        const m = b.partner || {};
        if (!clean(m.name)) return Response.json({ error: 'Vul de naam van de partner in.' }, { status: 400 });
        const row = { name: clean(m.name, 80), about: clean(m.about, 400), benefit: clean(m.benefit, 160), code: clean(m.code, 40), how: clean(m.how, 200), url: /^https?:\/\//.test(m.url || '') ? clean(m.url, 300) : '', sort: parseInt(m.sort, 10) || 0 };
        if (m.id) await upsert('partners', { id: m.id, ...row }, ['id']); else await insert('partners', row);
        break;
      }
      case 'deletePartner':
        await remove('partners', { id: b.id });
        break;
      case 'deleteMedia':
        await remove('media', { id: b.id });
        break;
      case 'awardBadge': {
        // badge toekennen die Strava niet kan zien (Haas, Founding Member) of voor wie geen Strava heeft (bv. Backyard Run)
        const badge = BADGE[clean(b.badge, 40)];
        const device = clean(b.device, 64);
        if (!badge || !device) return Response.json({ error: 'Kies een lid en een badge.' }, { status: 400 });
        await upsert('badge_log', { device_id: device, key: 'award:' + badge.id, date: new Date().toISOString().slice(0, 10), source: 'beheer', activity_id: null }, ['device_id', 'key']);
        break;
      }
      case 'awardTraining': {
        // een dinsdagtraining laten meetellen die Strava niet als groepsloop herkende
        const date = clean(b.date, 10), device = clean(b.device, 64);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || new Date(date + 'T12:00:00Z').getUTCDay() !== 2 || !device) return Response.json({ error: 'Kies een lid en een dinsdag.' }, { status: 400 });
        await upsert('badge_log', { device_id: device, key: 'training-' + date, date, source: 'beheer', activity_id: null }, ['device_id', 'key']);
        break;
      }
      case 'revokeTraining':
        await remove('badge_log', { device_id: clean(b.device, 64), key: 'training-' + clean(b.date, 10), source: 'beheer' });
        break;
      case 'revokeBadge':
        await remove('badge_log', { device_id: clean(b.device, 64), key: 'award:' + clean(b.badge, 40) });
        break;
      case 'deleteResult':
        await remove('challenge_results', { id: b.id });
        break;
      case 'deletePhoto': {
        const p = (await all('photos')).find((x) => x.id === b.id);
        if (p) { await remove('photo_likes', { photo_id: p.id }); await remove('photos', { id: p.id }); await deleteFile(p.path); }
        break;
      }
      case 'featurePhoto': {
        const p = (await all('photos')).find((x) => x.id === b.id);
        if (p) await upsert('photos', { ...p, featured: !p.featured }, ['id']);
        break;
      }
      case 'removeMember': {
        const p = (await all('profiles')).find((x) => x.device_id === b.device);
        if (!p) return Response.json({ error: 'Dit lid bestaat niet (meer).' }, { status: 404 });
        if (p.photo_path) await deleteFile(p.photo_path).catch(() => {});
        await remove('participants', { device_id: p.device_id }).catch(() => {});
        await remove('profiles', { device_id: p.device_id });
        break;
      }
      case 'mergeDuplicates': {
        // Meerdere profielen met hetzelfde e-mailadres: het oudste houden, de rest samenvoegen en verwijderen
        const profs = await all('profiles');
        const byMail = {};
        for (const p of profs) { const m = p.email ? mailKey(p.email) : ''; if (m) (byMail[m] ||= []).push(p); }
        const parts = await all('participants').catch(() => []);
        const shirts = await all('shirt_interest').catch(() => []);
        const claims = await all('singlet_claims').catch(() => []);
        let merged = 0;
        for (const group of Object.values(byMail)) {
          if (group.length < 2) continue;
          group.sort((a, b) => String(a.created_at || a.updated_at).localeCompare(String(b.created_at || b.updated_at)));
          const keep = group[0];
          for (const dup of group.slice(1)) {
            for (const r of parts.filter((x) => x.device_id === dup.device_id)) {
              if (!parts.some((x) => x.device_id === keep.device_id && x.event_id === r.event_id)) {
                await upsert('participants', { ...r, device_id: keep.device_id }, ['event_id', 'device_id']).catch(() => {});
                parts.push({ ...r, device_id: keep.device_id });
              }
            }
            for (const r of shirts.filter((x) => x.device_id === dup.device_id)) {
              if (!shirts.some((x) => x.device_id === keep.device_id && x.item === r.item)) {
                await upsert('shirt_interest', { ...r, device_id: keep.device_id }, ['device_id', 'item']).catch(() => {});
                shirts.push({ ...r, device_id: keep.device_id });
              }
            }
            for (const r of claims.filter((x) => x.device_id === dup.device_id)) {
              if (!claims.some((x) => x.device_id === keep.device_id && x.batch === r.batch)) {
                await update('singlet_claims', { id: r.id }, { device_id: keep.device_id }).catch(() => {});
                claims.push({ ...r, device_id: keep.device_id });
              }
            }
            await remove('participants', { device_id: dup.device_id }).catch(() => {});
            await remove('shirt_interest', { device_id: dup.device_id }).catch(() => {});
            await remove('singlet_claims', { device_id: dup.device_id }).catch(() => {});
            if (dup.photo_path && dup.photo_path !== keep.photo_path) await deleteFile(dup.photo_path).catch(() => {});
            await remove('profiles', { device_id: dup.device_id });
            merged++;
          }
        }
        b.added = merged;
        break;
      }
      case 'singletStatus': {
        const status = ['geclaimd', 'betaald', 'opgehaald'].includes(b.status) ? b.status : null;
        if (!status) return Response.json({ error: 'Onbekende status.' }, { status: 400 });
        await update('singlet_claims', { id: clean(b.id, 64) }, { status });
        break;
      }
      case 'eventPaid':
        await update('participants', { event_id: clean(b.eventId, 80), device_id: clean(b.device, 80) }, { paid: Boolean(b.paid) });
        break;
      case 'shirtPaid':
        await update('shirt_interest', { device_id: clean(b.device, 64), item: clean(b.item, 20) }, { paid: Boolean(b.paid) });
        break;
      case 'removeSinglet':
        await remove('singlet_claims', { id: clean(b.id, 64) });
        break;
      case 'notifyCancelled': {
        // Evenement gaat niet door: mail naar alle aanmelders met een mailadres, en een pushmelding voor wie meldingen aan heeft
        const id = clean(b.eventId, 80);
        const c = CANCELLED[id];
        const [evRow] = (await all('events')).filter((x) => x.id === id);
        if (!c || !evRow) return Response.json({ error: 'Dit evenement staat niet als afgelast.' }, { status: 400 });
        const ps = (await all('participants')).filter((p) => p.event_id === id && !String(p.device_id).startsWith('beheer-'));
        const url = '/event/' + id;
        const { reached } = await sendPushToDevices(ps.map((p) => p.device_id), { title: c.title, body: c.text[c.text.length - 1], url });
        const profs = Object.fromEntries((await all('profiles').catch(() => [])).map((p) => [p.device_id, p]));
        const dp = dparts(evRow.date);
        const det = { ...(DEFAULT_DETAILS[evRow.id] || {}), ...(evRow.details || {}) };
        const mailed = [], none = [], sent = new Set();
        for (const p of ps) {
          const prof = profs[p.device_id];
          const to = prof?.email ? String(prof.email).trim().toLowerCase() : '';
          if (mailReady && to && !sent.has(to)) {
            try {
              await sendClubMail(to, {
                subject: c.title, first: prof.first_name, lines: c.text,
                event: { image: c.image || det.image || '/club/de-hele-groep.jpg', tag: 'Gaat niet door', tagBg: '#B5473A', tagColor: '#FFFFFF', when: `${dp.W} ${dp.d} ${dp.m}`, title: evRow.title,
                  facts: [['Datum', `${dp.w} ${dp.d} ${dp.m}`], ['Plaats', (evRow.place || '').split(',')[0]]] },
                button: 'Bekijk in de app', signoff: 'Tot snel bij de training!', url, origin: new URL(req.url).origin,
              });
              sent.add(to); mailed.push(p.name);
              continue;
            } catch { /* valt terug op 'niet bereikt' */ }
          }
          if (!reached.has(p.device_id)) none.push(p.name);
        }
        return Response.json({ notified: { total: ps.length, pushed: ps.filter((p) => reached.has(p.device_id)).map((p) => p.name), mailed, none } });
      }
      case 'remindMeal': {
        // Herinnering naar iedereen die is ingeschreven maar nog geen gerecht heeft gekozen.
        // Eerst een pushmelding; wie die niet krijgt (geen meldingen aan) krijgt een mail.
        const [evRow] = (await all('events')).filter((x) => x.id === clean(b.eventId, 80));
        if (!evRow) return Response.json({ error: 'Dit evenement bestaat niet (meer).' }, { status: 404 });
        const opts = mealOptions(evRow);
        if (!opts.length) return Response.json({ error: 'Bij dit evenement valt niets te kiezen.' }, { status: 400 });
        const open = (await all('participants')).filter((p) => p.event_id === evRow.id && !mealOf(p, evRow));
        const inApp = open.filter((p) => !String(p.device_id).startsWith('beheer-'));
        const date = evRow.date.split('-').reverse().join('-');
        const naam = /pasta/i.test(evRow.title) ? 'Pasta Run' : evRow.title;
        const dp = dparts(evRow.date);
        const det = { ...(DEFAULT_DETAILS[evRow.id] || {}), ...(evRow.details || {}) };
        const url = '/event/' + evRow.id;
        const keuze = opts.length > 1 ? opts.slice(0, -1).join(', ') + ' of ' + opts[opts.length - 1] : opts[0];
        const { reached, skipped } = await sendPushToDevices(inApp.map((p) => p.device_id), {
          title: `Kies je pasta voor de ${naam}`,
          body: `Je staat op de lijst voor ${date}. Geef in de app je keuze door (${keuze.toLowerCase()}), dan weet de keuken waar ze aan toe is.`,
          url,
        });
        const profs = Object.fromEntries((await all('profiles').catch(() => [])).map((p) => [p.device_id, p]));
        const mailed = [], none = [];
        for (const p of inApp.filter((x) => !reached.has(x.device_id))) {
          const prof = profs[p.device_id];
          if (mailReady && prof?.email) {
            try {
              await sendClubMail(prof.email, {
                subject: `Kies je pasta voor de ${naam}`,
                first: prof.first_name,
                lines: [`Leuk dat je meedoet met de ${naam}! Je hebt alleen nog niet doorgegeven wat je wilt eten.`, 'Kies even in de app. Daar kun je ook allergieën doorgeven en betalen, dan weet de keuken waar ze aan toe is.'],
                event: { image: det.image, tag: 'Special', when: `${dp.W} ${dp.d} ${dp.m}`, title: naam, chips: opts,
                  facts: [['Datum', `${dp.w} ${dp.d} ${dp.m}`], ['Tijd', evRow.time || 'volgt'], ['Plaats', (evRow.place || '').split(',')[0]]] },
                button: 'Kies je pasta', signoff: `Tot ${dp.W.toLowerCase()}!`, url, origin: new URL(req.url).origin,
              });
              mailed.push(p.name);
              continue;
            } catch { /* valt terug op 'niet bereikt' */ }
          }
          none.push(p.name);
        }
        none.push(...open.filter((p) => String(p.device_id).startsWith('beheer-')).map((p) => p.name));
        return Response.json({ reminded: { total: open.length, pushed: inApp.filter((p) => reached.has(p.device_id)).map((p) => p.name), mailed, none, skipped } });
      }
      case 'profileNudge': {
        // Alleen naar leden van wie het profiel nog niet af is (foto + vijf vragen), met de melding 'specials' aan
        const profs = await all('profiles');
        const done = new Set(profs.filter((p) => profileFilled(p) >= PROFILE_FIELDS.length).map((p) => p.device_id));
        const known = new Set(profs.map((p) => p.device_id));
        const subs = await all('push_subscriptions');
        const skip = new Set([...done, ...subs.map((x) => x.device_id).filter((d) => !known.has(d))]);
        const r = await sendPush('events', {
          title: 'Nieuwe badge: Gezicht van de Club 🏅',
          body: 'Zet een foto in je profiel en beantwoord de vijf vragen. Dan herkennen clubgenoten je dinsdag meteen!',
          url: '/profiel',
        }, skip);
        return Response.json({ pushed: r, todo: profs.length - done.size });
      }
      case 'push': {
        if (!clean(b.title)) return Response.json({ error: 'Geef de melding een titel.' }, { status: 400 });
        const r = await sendPush(b.pref || 'events', { title: clean(b.title, 80), body: clean(b.body, 200), url: b.url || '/' });
        return Response.json({ pushed: r });
      }
      default:
        return Response.json({ error: 'Onbekende actie.' }, { status: 400 });
    }
    const [events, news, suggestions, participants, results, subs, photos] = await Promise.all([
      all('events'), all('news'), all('suggestions'), all('participants'), all('challenge_results'), all('push_subscriptions'), listPhotos(''),
    ]);
    return Response.json({
      events: events.sort((a, b) => a.date.localeCompare(b.date)),
      news: news.sort((a, b) => String(b.published_at).localeCompare(String(a.published_at))),
      suggestions, participants, results, photos,
      // maaltijdkeuzes per event (bv. Pasta Run), om door te geven aan het restaurant
      meals: events.filter((e) => mealOptions(e).length || eventPrice(e)).map((e) => ({
        id: e.id, title: e.title, date: e.date, options: mealOptions(e), price: eventPrice(e),
        people: participants.filter((p) => p.event_id === e.id)
          .map((p) => ({ name: p.name, device: p.device_id, paid: Boolean(p.paid), reported: Boolean(p.paid_reported_at), ...(mealOf(p, e) || { meal: '', note: '' }) }))
          .sort((a, b) => a.name.localeCompare(b.name)),
      })),
      subscribers: subs.length,
      media: await all('media').catch(() => []),
      shirts: await all('shirt_interest').catch(() => []),
      singlets: { ...SINGLET, claims: (await all('singlet_claims').catch(() => [])).filter((r) => r.batch === SINGLET.batch).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at))) },
      partners: (await all('partners').catch(() => [])).sort((a, b) => (a.sort || 0) - (b.sort || 0)),
      members: (await all('profiles').catch(() => [])).map((p) => ({
        device: p.device_id, name: [p.first_name, p.last_name].filter(Boolean).join(' '), email: p.email || '',
        avatar: p.photo_path ? fileUrl(p.photo_path) : null, joined: p.created_at, last_seen: p.last_seen || null,
        going: participants.filter((x) => x.device_id === p.device_id).length,
      })).sort((a, b) => String(b.joined).localeCompare(String(a.joined))),
      badgeAwards: (await all('badge_log').catch(() => [])).filter((r) => r.source === 'beheer' && r.key.startsWith('award:')).map((r) => ({ device: r.device_id, badge: r.key.slice(6), date: r.date })),
      trainingAwards: (await all('badge_log').catch(() => [])).filter((r) => r.source === 'beheer' && r.key.startsWith('training-')).map((r) => ({ device: r.device_id, date: r.key.slice(9) })),
      upcoming: withTrainings(events).map((e) => ({ id: e.id, title: e.title, date: e.date, type: e.type })),
      added: b.added,
      status: { database: usingSupabase, push: pushReady },
    });
  } catch (e) {
    if (/column .*(url|image)|(url|image).* column/.test(e.message) && b.action === 'saveNews') return Response.json({ error: 'Nieuws met Strava-link is nog niet ingesteld: draai updates.sql in Supabase.' }, { status: 500 });
    if (/details/.test(e.message)) return Response.json({ error: 'De extra informatie bij specials is nog niet ingesteld: draai updates.sql in Supabase.' }, { status: 500 });
    return Response.json({ error: 'Er ging iets mis: ' + e.message }, { status: 500 });
  }
}
