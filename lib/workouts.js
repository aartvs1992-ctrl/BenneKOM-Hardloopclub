// Tempo's (uitleg op /tools, Training & tempo) en de intervaltrainingen per dinsdag.
export const ZONES = {
  rustig: {
    summary: 'Ontspannen tempo waarop je hele zinnen kunt praten.',
    name: 'Rustig / duurloop', short: 'Rustig', level: 1,
    feel: 'Ontspannen. Je kunt gewoon hele zinnen praten en zou dit heel lang volhouden.',
    rpe: '3–4 van 10',
    why: 'De basis van alles: je hart, longen en spieren worden efficiënter zonder dat je er kapot van gaat. Het grootste deel van je kilometers hoort hier.',
  },
  threshold: {
    summary: 'Threshold is het tempo rond je omslagpunt: comfortabel zwaar, praten gaat nog in korte zinnen. We lopen het vooral bij korte intervallen van 1 tot 3 minuten. Liever iets te rustig dan te snel.',
    name: 'Threshold (drempeltempo)', short: 'Threshold', level: 3,
    feel: 'Comfortabel zwaar. Je ademt diep en regelmatig, praten gaat nog in korte zinnen. Aan het eind van een blok denk je: ik kan er nog wel één.',
    rpe: '6–7 van 10',
    when: 'Vooral bij korte intervallen van 1 tot 3 minuten, bijvoorbeeld 10 × 1000 m of 15 × 2 min met korte rust.',
    why: 'Rond je drempel maakt je lichaam ongeveer net zo snel melkzuur aan als het kan opruimen. Wie hier vaak en gecontroleerd traint, kan een hoger tempo langer volhouden. Het is ongeveer het tempo dat je 40 tot 60 minuten volhoudt in een wedstrijd, afhankelijk van je niveau: hoe beter getraind, hoe dichter bij 60 minuten.',
    tip: 'Liever iets te rustig dan te snel. Begin je te hijgen of verkrampt je, dan zit je erboven. Elk blok even snel is het doel, niet het snelste blok.',
    photo: { src: '/club/tempo-ingebrigtsen.jpg', caption: 'Jakob Ingebrigtsen, het gezicht van de Noorse school' },
    norway: 'Deze intensiteit komt voor een groot deel uit de Noorse school, bekend geworden door Jakob Ingebrigtsen en zijn broers. Omdat threshold relatief comfortabel is, herstel je er snel van. Daardoor kun je meerdere keren per week rond deze intensiteit trainen; de Noren doen soms zelfs twee sessies op één dag (double threshold). Bij VO2max-trainingen gaat dat niet: die zijn zwaarder en daar moet je langer van herstellen. Zo bouw je met threshold veel kwaliteit op zonder uitgeput te raken.',
  },
  subthreshold: {
    summary: 'Sub-threshold ligt net onder je drempel, meestal zo’n 5 tot 10 seconden per km rustiger dan threshold. We lopen het bij langere blokken van 5 tot 10 minuten.',
    name: 'Sub-threshold (net onder de drempel)', short: 'Sub-threshold', level: 2.6,
    feel: 'Stevig maar beheerst. Je ademhaling is diep en rustig, praten gaat nog in zinnen. Het voelt makkelijker dan threshold, en zo hoort het ook.',
    rpe: '5–6 van 10',
    when: 'Bij langere blokken van 5 tot 10 minuten, bijvoorbeeld 5 × 5 min, 4 × 8 min of 3 × 10 min met korte rust.',
    why: 'Net onder de drempel bouw je veel tijd op een stevig tempo op, terwijl je lichaam het melkzuur nog goed kan opruimen. Daardoor herstel je snel en kun je dit vaak doen. Dit is de kern van de Noorse aanpak: veel volume net onder de drempel, in plaats van vaak heel hard.',
    tip: 'Ga je bij het laatste blok toch harder? Dan liep je de eerste te snel. Elk blok even snel, en houd er eentje over.',
  },
  zevenheuvelen: {
    summary: 'Het tempo dat je op de Zevenheuvelenloop (15 km) wilt lopen: pittig maar gecontroleerd, zodat het op de dag zelf vertrouwd voelt.',
    name: 'Zevenheuvelen-tempo (15 km)', short: '15 km-tempo', level: 4, hidden: true,
    feel: 'Het tempo dat je op de Zevenheuvelenloop wilt lopen. Pittig maar gecontroleerd, alleen nog losse woorden.',
    rpe: '7–8 van 10',
    why: 'In de laatste week voor een wedstrijd laat je je benen nog één keer het racetempo voelen, zodat het op de dag zelf vertrouwd aanvoelt. Kort genoeg om fris aan de start te staan.',
  },
  vo2max: {
    summary: 'VO2max is zwaar: je hijgt flink en kunt alleen nog een paar woorden zeggen. Blokken van 2 tot 5 minuten, op het tempo dat je zo’n 12 tot 18 minuten zou volhouden. Je eigen tempo staat bij Training & tempo.',
    name: 'VO2max', short: 'VO2max', level: 4.5,
    feel: 'Zwaar. Je ademt snel en diep, praten lukt alleen nog in een paar woorden. Aan het eind van een blok ben je blij dat de rust komt.',
    rpe: '8–9 van 10',
    why: 'VO2max is de hoeveelheid zuurstof die je lichaam maximaal kan opnemen en gebruiken: je motor. Blokken van 2 tot 5 minuten op het tempo dat je zo’n 12 tot 18 minuten zou volhouden, met ongeveer even lange rust, maken die motor groter. Anders dan bij threshold heb je hier langer herstel nodig. Doe het daarom niet wekelijks, maar af en toe, bijvoorbeeld in de weken richting een wedstrijd.',
    tip: 'Het eerste blok voelt vaak makkelijk. Begin dus niet te snel, anders zijn de laatste blokken een gevecht.',
  },
  cs: {
    summary: 'De CS-test is bij ons een kalibratie: 3 minuten en 12 minuten zo ver mogelijk laten zien waar je nu staat. Daaruit volgt je Critical Speed, en daarmee je tempo\'s voor de komende intervallen. Vul je twee afstanden na afloop in bij Challenges, dan zie je meteen je tempo\'s.',
    name: 'CS-test', short: 'CS-test', level: 4.5, hidden: true, href: '/challenge/cs', hrefLabel: 'Naar de CS-test ›',
    feel: 'Voluit, maar gelijkmatig verdeeld. Vooral de laatste minuten van de 12 zijn zwaar.',
    rpe: '9 van 10',
  },
  cooper: {
    summary: 'De coopertest is bij ons vooral een kalibratie: 12 minuten zo ver mogelijk laat zien waar je nu staat. Je afstand bepaalt je tempo\'s voor de komende intervallen. Vul hem na afloop in bij Challenges, dan zie je meteen je tempo\'s.',
    name: 'Coopertest', short: 'Coopertest', level: 4.5, hidden: true, href: '/challenge/cooper',
    feel: 'Voluit, maar gelijkmatig verdeeld over de 12 minuten. De laatste minuten zijn zwaar.',
    rpe: '9 van 10',
  },
  hard: {
    summary: 'Korte stukken sneller dan je 5 km-tempo. Praten gaat niet meer, maar door de korte duur blijft het vol te houden.',
    name: 'Hard (kort en snel)', short: 'Hard', level: 5, hidden: true,
    feel: 'Snel, sneller dan je 5 km-tempo. Praten gaat niet meer. Omdat de stukken kort zijn, blijft het vol te houden.',
    rpe: '8–9 van 10',
    why: 'Korte, snelle stukken maken je loopstijl soepel en je benen sneller. Met korte rust blijft je hartslag hoog, zodat ook je conditie een flinke prikkel krijgt.',
  },
  strides: {
    summary: 'Strides zijn korte versnellingen van zo’n 80–100 meter: soepel opbouwen naar snel, nooit voluit. Goed voor je loopstijl.',
    name: 'Strides (versnellingen)', short: 'Strides', level: 4, extra: true,
    feel: 'Snel maar ontspannen. Je bouwt in 15 tot 20 seconden op naar ongeveer je 1 km-tempo, met losse schouders en een hoge pas. Je wordt er niet moe van.',
    rpe: '6–7 van 10 (kort)',
    why: 'Strides leren je benen om snel en soepel te bewegen, zonder dat het veel vermoeidheid kost. Ideaal na een rustige duurloop of als laatste stuk van de warming-up voor een interval of wedstrijd.',
    tip: 'Tussen de strides wandel of dribbel je rustig terug tot je ademhaling weer normaal is. Meestal 4 tot 6 keer.',
  },
  fartlek: {
    summary: 'Fartlek is Zweeds voor ‘snelheidsspel’: speels wisselen tussen hard en rustig, op gevoel of tot de volgende lantaarnpaal.',
    name: 'Fartlek (speelse intervallen)', short: 'Fartlek', level: 3.5, extra: true,
    feel: 'Afwisselend: stukken op tempo of hard, daarna rustig doorlopen. Geen vaste afstanden of tijden nodig, je laat de omgeving bepalen.',
    rpe: '4–8 van 10, wisselend',
    why: 'Fartlek traint je om van tempo te wisselen, zoals in een wedstrijd. Omdat het speels is, voelt een zware training minder zwaar, en in een groep kun je elkaar mooi uitdagen.',
    tip: 'Kies samen herkenningspunten: hard tot de bocht, rustig tot de brug. Wie wil, mag harder; wie wil, houdt het rustiger.',
  },
};

// Per interval-dinsdag: de sets. workMin/restMin zijn alleen voor de grafiek (geschatte minuten).
export const WORKOUTS = {
  '2026-11-10': {
    title: '5 × 1 km + 10 min 45/15',
    intro: 'De laatste training voor de Zevenheuvelenloop, die veel van ons lopen. We doen dus niet te gek: scherp blijven, niet leeg trekken.',
    warm: 'Samen inlopen', cool: 'Samen uitlopen', warmNote: 'afstand volgt',
    sets: [
      { reps: 5, work: '1 km', zone: 'threshold', rest: '90 sec rust', workMin: 4.5, restMin: 1.5 },
      { reps: 10, work: '45 sec hard', zone: 'hard', rest: '15 sec wandelen', workMin: 0.75, restMin: 0.25, label: '10 min 45/15', note: '15 seconden wandelen is echt heel kort. Zeker de laatste gaan pittig zijn.' },
    ],
  },
  '2026-11-24': {
    title: '5 × 5 min sub-threshold',
    intro: 'Vijf blokken van vijf minuten net onder de drempel, met een minuut rust. Gecontroleerd lopen, zoals de Noorse methode het voordoet: elk blok even snel.',
    warm: 'Samen inlopen', cool: 'Samen uitlopen',
    sets: [
      { reps: 5, work: '5 min', zone: 'subthreshold', rest: '60 sec rust', workMin: 5, restMin: 1 },
    ],
  },
  '2026-12-08': {
    title: 'De Mix – 3 · 2 · 1',
    intro: 'Een speelse fartlek waarin je steeds van tempo wisselt. Elke set bestaat uit 3 minuten, 2 minuten en 1 minuut, en elk blok wordt korter én sneller. Alles op tijd en op gevoel, dus iedereen loopt zijn eigen tempo en we blijven als groep bij elkaar.',
    warm: 'Samen inlopen', cool: 'Samen uitlopen',
    sets: [
      {
        reps: 4, label: '4 sets De Mix', work: '3 min · 2 min · 1 min', zone: 'fartlek',
        rest: '1 min dribbelen tussen de blokken, 3 min seriepauze tussen de sets',
        workMin: 8, restMin: 3,
        parts: [
          { min: 3, zone: 'fartlek', level: 3 },
          { min: 1, rest: true },
          { min: 2, zone: 'fartlek', level: 3.6 },
          { min: 1, rest: true },
          { min: 1, zone: 'fartlek', level: 4.2 },
        ],
        note: 'Op gevoel, en elk blok mag een tikje harder dan het vorige. De 3 minuten stevig maar ontspannen, de 2 minuten een versnelling erbij, de laatste minuut lekker vlot. Niet sprinten. Begin de eerste set rustig; set 4 mag de snelste zijn.',
      },
    ],
  },
  '2026-12-22': {
    title: 'Piramide 2-4-6-8-6-4-2',
    intro: 'Een piramide van 2, 4, 6, 8, 6, 4 en 2 minuten, met 90 seconden rust tussen de blokken. Het tempo hangt af van de lengte van het blok: de blokken van 2 en 4 minuten loop je rond threshold, het blok van 8 minuten echt sub-threshold. Tussen 2 en 8 minuten zit dus een flink verschil in tempo. De blokken van 6 minuten zitten daar tussenin, in de rustige kant van je thresholdzone. Samen 32 minuten op tempo.',
    warm: 'Samen inlopen', cool: 'Samen uitlopen',
    sets: [
      {
        reps: 1, label: 'Piramide', work: '2 · 4 · 6 · 8 · 6 · 4 · 2 min', zone: 'threshold',
        rest: '90 sec rust tussen de blokken',
        workMin: 32, restMin: 0,
        parts: [
          { min: 2, zone: 'threshold', level: 3.3 },
          { min: 1.5, rest: true },
          { min: 4, zone: 'threshold', level: 3.1 },
          { min: 1.5, rest: true },
          { min: 6, zone: 'threshold', level: 2.85 },
          { min: 1.5, rest: true },
          { min: 8, zone: 'subthreshold', level: 2.5 },
          { min: 1.5, rest: true },
          { min: 6, zone: 'threshold', level: 2.85 },
          { min: 1.5, rest: true },
          { min: 4, zone: 'threshold', level: 3.1 },
          { min: 1.5, rest: true },
          { min: 2, zone: 'threshold', level: 3.3 },
        ],
        note: '2 en 4 minuten rond threshold, 6 minuten in de rustige kant daarvan, 8 minuten echt sub-threshold. Laat je op de weg terug niet verleiden om harder te gaan dan op de heenweg. Minder volume? Laat het blok van 8 minuten en één blok van 6 minuten weg, dan loop je 2-4-6-4-2 (18 minuten op tempo).',
      },
    ],
  },
  '2026-12-29': {
    title: 'Blinde drempel – 6 of 8 × 930 m',
    intro: 'Hoe goed ken jij je eigen tempo? We lopen 8 rondes van 930 meter op drempel. In de eerste ronde ijk je met je horloge, daarna probeer je op gevoel steeds dezelfde tijd te lopen. Zit je er 5 seconden of meer naast, dan volgt een straf: eerst lunges, dan mountain climbers en tot slot burpees. Je telefoon mag thuisblijven: je tijden vul je na afloop in. De winnaar krijgt een zak oliebollen en de eer.',
    warm: 'Samen inlopen', cool: 'Samen uitlopen', warmNote: '15 min',
    sets: [
      { reps: 8, label: '8 (of 6) × 930 m', work: 'op gevoel', zone: 'threshold', rest: '2 min pauze, inclusief je straf', workMin: 4.2, restMin: 2, note: 'Druk elke ronde op de lapknop, maar kijk pas na de finish. Je mag ook 6 rondes lopen: dat maakt voor de ranglijst niet uit.' },
    ],
    // Ranglijst en straffen (components/PaceGame.js). null = ijkronde, geen straf.
    game: {
      id: '2026-12-29', meters: 930,
      closes: '2026-12-30', closesLabel: 'woensdag 30 december', // daarna staat de winnaar vast
      showUntil: '2027-01-01', // zo lang staat de winnaar op Home
      rounds: [null, 'lunges', 'lunges', 'climbers', 'climbers', 'climbers', 'burpees', 'burpees'],
      short: [null, 'lunges', 'lunges', 'climbers', 'climbers', 'burpees'],
      penalties: {
        lunges: { name: 'Lunges', light: '10 lunges per been', heavy: '20 lunges per been' },
        climbers: { name: 'Mountain climbers', light: '40 mountain climbers', heavy: '80 mountain climbers' },
        burpees: { name: 'Burpees', light: '10 burpees', heavy: '20 burpees' },
      },
      rules: [
        ['Ronde 1 is je ijkronde', 'Loop hem met je horloge op drempel. De tijd die je dan loopt, probeer je daarna elke ronde te herhalen.'],
        ['Eerst gokken, dan kijken', 'Zeg bij de finish hardop welke tijd je denkt te hebben en kijk dan pas. Zit je ernaast, dan doe je je straf in de pauze.'],
        ['Raak in de laatste ronde', 'Zit je er maximaal 2 seconden naast, dan deel je 10 burpees uit aan iemand naar keuze.'],
        ['Zo win je', 'Na afloop vul je hier je rondetijden in. We kijken hoeveel procent je gemiddeld van je ijkronde afwijkt. Zo is 6 of 8 rondes, en snel of langzaam, eerlijk te vergelijken.'],
      ],
    },
  },
  '2027-01-05': {
    title: 'CS-test + 2027 inluiden 🥂',
    highlight: { image: '/club/proost-backyard.jpg', imagePos: 'center 20%', label: 'Nieuwjaarsproost + nulmeting', teaser: 'We proosten met alcoholvrije champagne en wat lekkers op 2027. Daarna voor wie zin heeft een Critical Speed-kalibratie. Meld je vroeg aan, dan weten we hoeveel we moeten halen. 🥂' }, // uitgelicht in agenda en op Home
    intro: 'De eerste training van 2027 en het ideale moment voor een mooie nulmeting. Na een goede warming-up samen loop je twee keer voluit: eerst 3 minuten, dan na een lange pauze 12 minuten (de coopertest). De test kijkt ook naar het verval tussen die twee. Daaruit volgt je Critical Speed: een mooie indicatie van je huidige niveau en van je trainingstempo\'s. Zo ga je goed voorbereid aan de slag richting de wedstrijden van dit jaar. Na afloop vul je je twee afstanden in bij Challenges → CS-test.',
    warm: 'Samen warmlopen (± 20 min)', cool: 'Samen uitlopen', warmNote: 'inlopen, loopscholing en versnellingen', warmEasy: false,
    sets: [
      { reps: 1, work: '3 min all out', zone: 'cs', rest: 'daarna 15–20 min bijkomen: eerst wandelen, dan rustig joggen', workMin: 3, restMin: 0, pauseAfter: 18, label: 'CS-test · deel 1', note: 'Kort en voluit. Je horloge houdt je afstand bij.' },
      { reps: 1, work: '12 min all out (coopertest)', zone: 'cs', rest: 'stop op het fluitsignaal, je horloge doet de rest', workMin: 12, restMin: 0, label: 'CS-test · deel 2', note: 'Niet te hard beginnen, want 12 minuten is lang 😉 Verdeel je krachten: wie te snel start, zakt in.' },
    ],
    before: {
      title: 'Eerst luiden we 2027 feestelijk in 🥂',
      text: 'Omdat dit het eerste loopje van 2027 is, proosten we vóór de training samen op het nieuwe jaar, met alcoholvrije champagne en wat lekkers erbij. Daarna lopen we, voor wie zin heeft, de Critical Speed-kalibratie.',
      ask: 'Ben je erbij? Meld je dan alvast vroeg aan, zodat we rekening kunnen houden met de inkopen.',
    },
  },
};

export const workoutFor = (iso) => WORKOUTS[iso] || null;

// De eerstvolgende uitgelichte training (bijv. CS-test met nieuwjaarsproost), om op Home naar voren te halen
export const highlighted = (events) => (events || []).find((e) => e.type === 'training' && workoutFor(e.date)?.highlight);
