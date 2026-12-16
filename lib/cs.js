// CS-test (Critical Speed): 3 minuten all-out, 15–20 minuten pauze, dan 12 minuten all-out.
// Uit de twee afstanden volgen je Critical Speed (CS) en je D' (je 'anaerobe reserve' in meters):
//   CS = (d12 − d3) / (720 − 180)        D' = d3 − CS × 180
// De 12 minuten loop je na maar 15–20 minuten pauze. Daardoor is hij gemiddeld 0,5–1% korter dan fris;
// we tellen het midden daarvan (0,75%) bij je 12-minutenafstand op.

// Nog niet zichtbaar voor leden: zet op true om de tab CS-test te tonen.
// Tot die tijd alleen te bekijken via /challenge/cs?demo=1
export const CS_ENABLED = true;

export const CS_FATIGUE = 0.0075;

const pace = (speed) => 1000 / speed; // m/s → sec/km

export function csCalc(d3, d12) {
  const d12c = d12 * (1 + CS_FATIGUE);
  const cs = (d12c - d3) / 540; // m/s
  const dPrime = d3 - cs * 180; // meter
  const ok = cs > 0 && dPrime > 0 && d12c > d3 * 2;
  return { d12c, cs, dPrime, ok, csPace: ok ? pace(cs) : null };
}

// Voorspelde tijd (sec) met het CS-model: zo lang hou je het vol met je CS plus je D'.
const csTime = (c, meters) => (meters - c.dPrime) / c.cs;

// Alle tempo's uit één CS-test (sec/km)
export function csPaces(d3, d12) {
  const c = csCalc(d3, d12);
  if (!c.ok) return { ...c };
  const t5 = csTime(c, 5000);
  // 10 km: CS is het tempo dat je zo'n 30 tot 40 minuten volhoudt, dus je 10 km loop je ± op je CS.
  // Je D' (de 'extra' meters) rekenen we daar niet bij: na 30+ minuten is die reserve wel op.
  const t10 = 10000 / c.cs;
  const p3 = 180000 / d3; // je tempo op de 3 minuten all-out (sec/km)
  return {
    ...c,
    // Threshold zelf: je uurtempo (± MLSS), een paar procent onder je CS
    hour: [pace(c.cs * 0.96), pace(c.cs * 0.93)],
    // Standaardwaarden, met een ruime band (snelle kant op een goede dag, rustige kant als het zwaar voelt):
    threshold: [pace(c.cs * 0.97), pace(c.cs * 0.92)], // herhalingen van 1–4 min: 92–97% van je CS, rond je uurtempo
    subthreshold: [pace(c.cs * 0.92), pace(c.cs * 0.88)], // blokken van 5–10 min: 88–92% van je CS
    // Easy: liever te rustig dan te hard. Ruim onder je LT1, rustiger mag altijd
    easy: [pace(c.cs * 0.78), pace(c.cs * 0.68)], // 68–78% van je CS-snelheid, ± Daniels' E-tempo
    // LT1 (aerobe drempel): een schatting op 82–87% van je CS-snelheid (± marathontempo). De bovengrens van je duurlopen
    lt1: [pace(c.cs * 0.87), pace(c.cs * 0.82)],
    vo2max: [pace(c.cs * 1.04), pace(c.cs * 1.01)], // 101–104% van je CS-snelheid
    // Strides: 15–20 sec ontspannen snel, rond (of net onder) je 3-minutentempo
    strides: [p3 * 0.96, p3],
    races: [{ meters: 5000, time: t5, pace: t5 / 5 }, { meters: 10000, time: t10, pace: t10 / 10 }],
  };
}

export const CS_INFO = {
  title: 'Twee inspanningen, één grens',
  text: 'De CS-test meet je Critical Speed: het snelste tempo dat je lang kunt volhouden voordat je verzuurt en stilvalt. Je loopt eerst 3 minuten all-out, dan 15 tot 20 minuten rustig wandelen of dribbelen, en dan 12 minuten all-out. Uit het verschil tussen die twee afstanden rekenen we je CS uit, en daaruit je tempo\'s. Dat is preciezer dan de coopertest, omdat je snelheid en uithoudingsvermogen apart worden gemeten. Loop op een vlak stuk, liefst een atletiekbaan, en vul de afstanden van je horloge in.',
};
