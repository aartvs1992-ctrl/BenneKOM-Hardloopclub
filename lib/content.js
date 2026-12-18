// Vaste inhoud en rekenhulpjes voor de schermen (draait in de browser)

export const MON = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
export const DAY = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
export const DAY_LONG = ['Zondag', 'Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrijdag', 'Zaterdag'];
export const TYPE_LABEL = { training: 'Training', special: 'Special', wedstrijd: 'Wedstrijd', challenge: '5km Challenge', samenloop: 'Samen lopen' };

export function dparts(iso) {
  const d = new Date(iso + 'T12:00:00');
  return { d: d.getDate(), m: MON[d.getMonth()], w: DAY[d.getDay()], W: DAY_LONG[d.getDay()] };
}
export function daysTo(iso) {
  const a = new Date(iso + 'T00:00:00');
  const b = new Date(); b.setHours(0, 0, 0, 0);
  return Math.round((a - b) / 864e5);
}
export function rel(iso) {
  const n = daysTo(iso);
  return n === 0 ? 'vandaag' : n === 1 ? 'morgen' : n < 0 ? 'geweest' : `over ${n} dagen`;
}
export function fmt(sec) {
  sec = Math.round(sec);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}
export function parseT(str) {
  if (!str) return NaN;
  const p = String(str).trim().split(/[:.]/).map(Number);
  if (p.some((x) => Number.isNaN(x))) return NaN;
  return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p.length === 2 ? p[0] * 60 + p[1] : p[0] * 60;
}
export const euro = (n) => '€ ' + n.toFixed(2).replace('.', ',');

// Betalen via de app: één bunq.me-link, het bedrag (en een omschrijving) zet de app er zelf achter.
// shirts: true = leden met een clubshirt op de lijst kunnen nu betalen (bestelronde loopt).
export const PAY = { bunq: 'AartvanSteenbergen', shirts: true };

// Bestelronde clubshirts. closed: true = besteld, niemand kan nog aanvinken of wijzigen; wie op de lijst staat kan wel betalen.
// Nieuwe ronde? Zet closed op false (en maak de lijst in Supabase leeg).
export const SHIRT_ROUND = { closed: true, delivery: 'rond de derde week van januari', arrived: true, pickup: 'dinsdagavond 22 december, voor of na de training' };
// Pop-up voor wie een shirt heeft besteld: 'je shirt ligt klaar'. Nog niet betaald: één keer per dag, anders één keer. Zet op null om uit te zetten.
export const SHIRT_POPUP = { id: 'shirts-binnen-2026', until: '2027-01-12', image: '/club/clubshirts.jpg' };
export const payLink = (amount, desc) =>
  `https://bunq.me/${PAY.bunq}/${amount.toFixed(2)}/${encodeURIComponent(String(desc).replace(/[\/?#]/g, ' ').slice(0, 60))}`;

export const DISTS = [['5 km', 5], ['10 km', 10], ['10 EM', 16.0934], ['Halve marathon', 21.0975], ['Marathon', 42.195]];

// Riegel: T2 = T1 × (D2/D1)^1,06
export const riegel = (t1, d1, d2) => t1 * Math.pow(d2 / d1, 1.06);

// Karvonen-zones op basis van hartslagreserve
export const ZONES = [
  ['1', 'Herstel, heel rustig', 0.5, 0.6],
  ['2', 'Duurloop, je kunt praten', 0.6, 0.7],
  ['3', 'Tempo, korte zinnen', 0.7, 0.8],
  ['4', 'Drempel, zwaar', 0.8, 0.9],
  ['5', 'Interval, maximaal', 0.9, 1],
];

// Splits per km; bij negative split is de eerste helft 1,5% trager en de tweede 1,5% sneller
export function splits(total, dist, negative) {
  const avg = total / dist;
  const rows = [];
  let cum = 0;
  for (let k = 1; k <= Math.ceil(dist - 1e-9); k++) {
    const len = Math.min(1, dist - (k - 1));
    const mid = k - 1 + len / 2;
    const pace = negative ? avg * (mid <= dist / 2 ? 1.015 : 0.985) : avg;
    cum += pace * len;
    rows.push({ km: len < 1 ? dist : k, split: pace * len, cum });
  }
  return rows;
}

export const SHIRTS = [
  { id: 'kort', name: 'Clubshirt korte mouw', price: 44, note: 'Navy met gouden BenneKOM-logo voor en achter' },
  { id: 'lang', name: 'Clubshirt lange mouw', price: 56, note: 'Zelfde shirt, voor de koudere maanden' },
  { id: 'singlet', name: 'Clubsinglet', price: 40, note: 'Zelfde design als het clubshirt, zonder mouwen' },
];
export const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

// Promotie op de voorpagina: een evenement dat een minimum aantal deelnemers nodig heeft.
// Zichtbaar t/m 'until' (de dag waarop het aantal wordt doorgegeven). Zet op null om uit te zetten.
// Aanmeldteller in de trainingskaart (bv. 'bij 15 gaat hij door'). Zet terug op een object om hem weer te tonen:
// { event: 'pasta-run', goal: 15, until: '2026-11-11', deadline: 'woensdag 11 november' }
export const PROMO = null;

// Afgelaste evenementen: label 'Gaat niet door' in de app, een eenmalige melding voor aanmelders,
// en in Beheer een knop om hen te mailen en een pushmelding te sturen. Nieuwe tekst = nieuwe id (dan zien ze hem opnieuw).
export const CANCELLED = {
  'run-dip-run': {
    id: 'run-dip-run-afgelast-1',
    hidden: true, // niet meer in de agenda en op Home; de pagina zelf blijft bereikbaar (link in de mail)
    image: '/mail/aart-laan.jpg', // foto bovenaan de mail
    title: 'Run-Dip-Run gaat niet door op 19 december',
    text: [
      'Helaas gaat de Run-Dip-Run op zaterdag 19 december niet door. Aan deze dag zitten vrij hoge kosten, en met 12 aanmeldingen zouden die per persoon te hoog worden. Daarom hebben we besloten hem niet door te laten gaan.',
      'Bedankt voor je aanmelding! We bekijken of we hem kunnen verschuiven, en zo ja naar wanneer. Zodra dat bekend is, hoor je het snel.',
    ],
  },
};

// Pop-up bij het openen van de app, hooguit één keer per week per toestel, alleen voor leden die nog niet zijn aangemeld.
// Nieuwe actie? Geef een nieuwe id (dan ziet iedereen hem opnieuw) of zet POPUP op null om hem uit te zetten.
// Nu uit: de Run-Dip-Run gaat niet door (zie CANCELLED). De oude pop-up staat hieronder om later te hergebruiken.
export const POPUP = null;
export const POPUP_RUN_DIP_RUN = {
  id: 'run-dip-run-2026',
  event: 'run-dip-run',
  until: '2026-12-18', // laatste dag dat hij verschijnt
  eyebrow: 'Za 19 december · Run-Dip-Run',
  title: 'Ook uit je comfortzone?',
  text: 'Koen, co-auteur van Koud Kunstje met Wim Hof, neemt ons mee in koudetraining. Daarna lopen we samen naar de Rijn, gaan erin (voor wie durft) en lopen warm terug.',
  program: ['Verzamelen bij De Dorpsherberg', 'Uitleg over koudetraining door Koen', 'Duurloop naar de Rijn, 5–10 km', 'Dip in de Rijn', 'Warm teruglopen naar Bennekom'],
  photo: '/club/koen-de-jong.jpg',
  host: 'Koen de Jong',
  hostRole: 'Sportrusten · organiseert deze dag',
};

// Race singlet: beperkte oplage, leden claimen er één (wie het eerst komt).
// Nieuwe bestelronde? Geef een nieuwe batch-naam en zet de voorraad per maat.
export const SINGLET = {
  batch: 'singlet-2026-1',
  name: 'BenneKOM race singlet',
  price: 57.5,
  stock: { S: 5, M: 10, L: 10 },
  image: '/club/singlet-ontwerp.jpg',
};

export const NOTIF_TYPES = [
  ['berichten', 'Berichten', 'Als een clubgenoot je een bericht stuurt'],
  ['training', 'Trainingsherinnering', 'Op de trainingsdag om 16:00, met hoeveel mensen er komen'],
  ['events', 'BenneKOM-evenementen', 'Als er een nieuwe special van de club in de agenda komt, en de dag ervoor een herinnering'],
  ['races', 'Nieuwe wedstrijden in de regio', 'Als er een wedstrijd in de agenda komt'],
  ['signups', 'Wie doet er mee', 'Als een clubgenoot zich aanmeldt voor een special of wedstrijd'],
  ['deadlines', 'Inschrijfdeadlines', 'Een week en een dag voordat de inschrijving sluit'],
  ['challenge', '5km Challenge', 'De dag voor de Challenge'],
  ['samenloop', 'Loopjes van leden', 'Als een clubgenoot een loopje plant buiten de dinsdag'],
  ['carpool', 'Carpool', 'Als iemand met je meerijdt of een rit aanbiedt'],
  ['shirt', 'Bestelronde clubshirt', 'Als de bestelronde opengaat'],
];

// BenneKOM Wrapped (jaaroverzicht, /wrapped). De banner op de voorpagina staat er van `from` tot en met `until`.
export const WRAPPED = {
  year: 2026,
  from: '2026-12-15',
  until: '2027-01-31',
  banner: false, // uitgezet op 15 dec 2026: geen Wrapped-banner op de voorpagina
  minutesPerTraining: 75, // voor "uur samen onderweg": een dinsdag duurt ongeveer 5 kwartier
};

// Evenementen die uit de lijsten zijn gehaald (afgelast en verborgen)
export const listed = (e) => !CANCELLED[e.id]?.hidden;
