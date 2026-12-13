// Extra info per wedstrijd: website van de organisatie en een korte beschrijving in eigen woorden.
// Gekoppeld op titel, zodat terugkerende wedstrijden (zoals de Vlinderloop) dezelfde info krijgen.
// Opgezocht op 5 nov 2026 via de sites van de organisaties en hardloopkalenders (running.life, gotrail.run).
// Tijden en details kunnen veranderen: check altijd de site van de organisatie.
export const RACE_INFO = {
  'NN Marathon Rotterdam': {
    url: 'https://www.nnmarathonrotterdam.nl',
    featured: 'BenneKOM gaat samen',
    soldOut: true, // inschrijving gesloten
    about: 'Een van de snelste marathons ter wereld: start aan de voet van de Erasmusbrug, een vlak parcours door de stad en de finish op de Coolsingel. Een flinke groep BenneKOM\'ers loopt mee. In aanloop lopen we drie key sessions samen: kijk in de Agenda onder Op weg naar Rotterdam. Regel je rit via de carpool.',
  },
  'Dorpsrun Renswoude': {
    url: 'https://www.dorpsrunrenswoude.nl',
    about: 'Dorpsloop in Renswoude, op een kwartiertje rijden van Bennekom. Met een kidsrun van 1 km, 5 en 10 km en een halve marathon. Een mooie wedstrijd om samen met clubgenoten te lopen.',
  },
  'Hydro Trailrun': {
    url: 'https://www.trailrunharderwijk.nl/',
    about: 'Trailrun van AV Athlos over de Veluwe bij Harderwijk: bos, heide en de stuifzanden van het Beekhuizerzand. Bijna alles onverhard, met zand, wortels en bladeren. De 43 km is een echte ultratrail met lange singletracks; de 12 km kun je ook wandelen.',
  },
  'Najaarsloop Cialfo': {
    url: 'https://avcialfo.nl/2026/03/13/najaarsloop-cialfo/',
    about: 'De najaarsloop van atletiekvereniging Cialfo in Epe, aan de rand van de Veluwe. Er is een halve marathon, 10 en 5 km, en een kidsrun van 1 km.',
  },
  'Zevenheuvelennacht': {
    time: '19:00',
    url: 'https://zevenheuvelenloop.nl/zevenheuvelennacht',
    about: 'De avondloop op zaterdag in het Zevenheuvelenloop-weekend in Nijmegen, met start om 19:00. Sfeervol in het donker en een mooie opwarmer voor wie zondag niet de 15 km loopt.',
  },
  'Zevenheuvelenloop': {
    time: '13:00',
    url: 'https://zevenheuvelenloop.nl/zevenheuvelenloop',
    about: 'Een van de mooiste en bekendste lopen van Nederland: 15 km door de heuvels tussen Nijmegen, Berg en Dal en Groesbeek, met duizenden lopers. Op dit parcours zijn wereldrecords op de 15 km gelopen. Altijd op de derde zondag van november; de start is om 13:00. Inschrijven gaat snel, dit jaar is hij uitverkocht.',
  },
  'Vlinderloop': {
    url: 'https://loopgroephouten.nl/vlinderloop-algemene-info/',
    about: 'Loop van Loopgroep Houten die een paar keer per winter terugkomt. Alle afstanden starten tegelijk bij Hockeyclub Houten en gaan door het buitengebied, met uitzicht op het Amsterdam-Rijnkanaal en langs Kasteel Heemstede. Handig om in de winter je vorm te testen.',
  },
  'Utrecht Science Park Night Run': {
    url: 'https://www.uspnightrun.nl/',
    about: 'Avondloop over het Utrecht Science Park (De Uithof), met een verlicht parcours, lichtinstallaties, live muziek en een afterparty. Alle afstanden lopen over een ronde van 5 km. Er zijn ook estafettes over 10 en 15 km en een kidsrun.',
  },
  'Night Trail Run': {
    url: 'https://www.derko.nl/derko-night-trail/',
    about: 'Trailrun in het donker bij Nieuwegein, met 5, 8 en 15 km. Hoofdlamp op en gaan.',
  },
  'Trailrun Maarten Maartens': {
    url: 'https://trcu.nl/agenda/maarten-maartens-trailrun-2026/',
    about: 'Trail door de Kaapse bossen op de Utrechtse Heuvelrug, met start en finish bij het historische Maarten Maartenshuis op landgoed Zonheuvel in Doorn. Vooral onverharde paden, gemarkeerd met pijlen en linten. Geen chiptijd: je leest je tijd af op de klok. Georganiseerd door de Trail & Running club Utrechtse Heuvelrug.',
  },
  'Horaloop': {
    url: 'https://www.horaloop.nl/',
    featured: 'Om de hoek in Ede',
    about: 'De loop van AV Climax in Ede, praktisch om de hoek. Geschikt voor zowel beginnende als ervaren lopers. Ideaal voor een groep BenneKOM\'ers.',
  },
  'Walvoort Rondje Nederland Avondloop': {
    url: 'https://rondjenederland.com/',
    about: 'Avondloop van AV Ciko\'66 door het verlichte Nederlands Openluchtmuseum in Arnhem. Afstanden van 450 meter tot 5 km, dus ook leuk om met het gezin te doen. Je krijgt een lichtgevend polsbandje mee.',
  },
  'Sint-Nicolaasloop': {
    about: 'Sinterklaasloop in Bunschoten-Spakenburg, met afstanden van 3 tot 15 km.',
  },
  'Kerstmannenloop': {
    url: 'https://loopnu.nl/kerstmannenloop/',
    about: 'Een gezellige 5 km in Amersfoort in de week voor kerst. Meer een sociale loop dan een wedstrijd: mutsje op en gaan.',
  },
  'Natte Neuzen Kerst Trail': {
    about: 'Kersttrail in de omgeving van Arnhem, met 7,5 en 10 km.',
  },
  'Dijkencross': {
    about: 'Cross over de dijken bij Pannerden, waar de Rijn zich splitst in de Waal en het Pannerdens Kanaal. Met 2,5, 5 en 10 km.',
  },
  'Physique 3de Kerstdagloop': {
    url: 'https://derdekerstdagloop.nl',
    about: 'De loop om de kerstkilo\'s eraf te lopen, georganiseerd door AV Ciko\'66 vanaf Sportcentrum Valkenhuizen in Arnhem. De halve marathon is één ronde van 21,1 km, grotendeels over autovrije fietspaden door bos en heide, met zo\'n 185 hoogtemeters. De 7 en 14 km gaan voor meer dan de helft onverhard, met pittige klimmetjes.',
  },
  'Sylvestercross by Night': {
    about: 'De avondeditie van de Sylvestercross in Soest: crossen in het donker, de dag voor oudjaar.',
  },
  'Sylvestercross': {
    about: 'De bekende cross op oudejaarsdag in Soest, waar ook de internationale top aan de start staat. Een mooie afsluiter van het loopjaar.',
  },
  'Florijnwinterloop': {
    url: 'https://florijnwinterloop.nl/',
    about: 'Nieuwjaarsloop in Woudenberg, de eerste zaterdag van januari. Er zijn boslopen over 5 en 10 km, 10 Engelse mijl (16,1 km), een jeugdloop en ook winterwandelingen. Een goede start van het nieuwe loopjaar.',
  },
  'Leemkuilcross': {
    url: 'https://www.cifla.nl/cifla-evenementen/leemkuilcross/',
    about: 'Echte veldloop in de heuvels van Berg en Dal, met een lange cross van 8 km, een korte cross en wedstrijden voor jeugd en kinderen.',
  },
  'Safari Trail': {
    url: 'https://safaritrail.nl/inschrijven/',
    about: 'Wintertrail in Arnhem rond de dierentuin, met afstanden van een kidstrail tot 24 km.',
  },
  'Amersfoortse Bergcross': {
    url: 'https://bergcross.nl/',
    about: 'Cross van atletiekvereniging Altis over de Amersfoortse Berg: bospaden, klimmetjes en vaak flink modderig. Er is een wedstrijd over 5 en 10 km, recreatieve afstanden, een team-estafette en een kidsrun.',
  },
  'Beekse Winterbosloop': {
    url: 'https://www.sob-beek.nl/189019919',
    about: 'Heuvelachtige bosloop in Beek (Montferland), met start en finish bij Uitspanning \'t Peeske. Onverhard en met chiptijd. Er zijn twee loopdagen; de tweede is op 7 februari.',
  },
  // Toegevoegd op 13 dec 2026; info uit lokale media (o.a. Arnhemsche Courant, Omroep Lingewaard) en ProRun
  'Lingezegen Marathon': {
    url: 'https://www.lingezegenmarathon.nl',
    place: 'Elst, Park Lingezegen (De Park)',
    featured: '#de eerste',
    about: 'Gloednieuw: de allereerste editie van een marathon tussen Arnhem en Nijmegen, die zichzelf presenteert als de eerste marathon van Gelderland. Start en finish bij De Park in Elst; de route gaat door Park Lingezegen en de Betuwe, langs Bemmel, Huissen en de Waal. Naast de marathon (42,2 km) is er een halve marathon en een 10 km, en je kunt ook wandelen. Maximaal 2.000 deelnemers en de 10 km is al uitverkocht (wel een reservelijst), dus wees er snel bij. Op zo\'n 25 minuten rijden van Bennekom: regel je rit via de carpool.',
  },
  'Midwintermarathon': {
    url: 'https://www.midwintermarathon.nl',
    about: 'Een van de grootste winterlopen van Nederland, in Apeldoorn. Het parcours gaat over de Veluwe en is flink heuvelachtig. Afstanden van 8 en 16,1 km (10 Engelse mijl) tot 25 km. Het evenement duurt een heel weekend.',
  },
  'Februariloop': {
    url: 'https://www.cbfb.nl/februariloop-2022/',
    featured: 'In onze eigen achtertuin',
    regClosed: true, // inschrijving nog niet open
    about: 'Een wedstrijd in ons eigen dorp! Met een halve marathon, 10 en 5 km en een kidsrun. Dit is de ideale wedstrijd om met de hele club te doen.',
  },
  '3bergenloop': {
    place: 'Driebergen-Rijsenburg',
    url: 'https://3bergenloop.nl/',
    about: 'Heuvelloop op de Utrechtse Heuvelrug bij Driebergen-Rijsenburg, met een halve marathon, 10 km, 6 km en een kidsrun.',
  },
  'Urban Trail Stevens Stadscross': {
    url: 'https://www.alfalavalstevensloop.nl/',
    about: 'Stadstrail van 7 km door Nijmegen, op de zaterdag van het Stevensloop-weekend.',
  },
  'Stevensloop': {
    url: 'https://www.alfalavalstevensloop.nl/',
    about: 'Stadsloop door Nijmegen, de oudste stad van Nederland, met 5 km, 10 km en een halve marathon. Een mooie voorjaarswedstrijd om een PR te lopen.',
  },
  'Amerongse Koploop Trailrun': {
    url: 'https://greenrace.nl/event/koploop/',
    about: 'Trailrun van GreenRace door de bossen van Nationaal Park Utrechtse Heuvelrug, tussen Amerongen en Leersum. Met 6, 10, 16 en 25 km, een kidsrun en chiptijd.',
  },
};

export const raceInfo = (title) => RACE_INFO[title] || null;
