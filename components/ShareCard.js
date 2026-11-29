'use client';
// Deelkaartje voor een prestatie (wedstrijd of PR): de app tekent een afbeelding (1080×1920, Instagram-story)
// in BenneKOM-stijl, die je met één tik deelt (Instagram, WhatsApp) of bewaart.
import { useEffect, useRef, useState } from 'react';
import { thumb } from '@/lib/img';
import { usePhotos } from '@/lib/usePhotos';
import { CLUB_PHOTOS } from '@/lib/club';
import Icon from './Icon';

const W = 1080, H = 1920;
const NAVY = '#071E3E', GOLD = '#E2B74A', CREAM = '#F4F1E6', MUTED = '#9AA8C0';

const load = (src) => new Promise((res) => { if (!src) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

function cover(ctx, img, x, y, w, h) {
  const r = Math.max(w / img.width, h / img.height), iw = img.width * r, ih = img.height * r;
  ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
}
function fit(ctx, text, font, max, start) { // grootste lettergrootte die past
  let s = start; do { ctx.font = font.replace('{s}', s); s -= 4; } while (ctx.measureText(text).width > max && s > 40); return s + 4;
}

async function draw(canvas, c) {
  // lettertypes expliciet laden: anders tekent het canvas met een standaardletter
  await Promise.all(['italic 800 80px "Barlow Condensed"', '700 40px "Barlow"', '600 40px "Barlow"', '500 40px "Barlow"', '700 30px "JetBrains Mono"', '500 30px "JetBrains Mono"']
    .map((f) => document.fonts.load(f).catch(() => null)));
  await document.fonts.ready;
  const ctx = canvas.getContext('2d');
  canvas.width = W; canvas.height = H;
  ctx.fillStyle = NAVY; ctx.fillRect(0, 0, W, H);
  // foto bovenaan met verloop naar navy
  const photo = await load(thumb(c.photo || '/club/klaar-voor-de-start.jpg', 1200));
  if (photo) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, 1160); ctx.clip(); cover(ctx, photo, 0, 0, W, 1160); ctx.restore(); }
  const g = ctx.createLinearGradient(0, 300, 0, 1160);
  g.addColorStop(0, 'rgba(7,30,62,0)'); g.addColorStop(0.65, 'rgba(7,30,62,.75)'); g.addColorStop(1, NAVY);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 1160);
  const top = ctx.createLinearGradient(0, 0, 0, 260); top.addColorStop(0, 'rgba(7,30,62,.6)'); top.addColorStop(1, 'rgba(7,30,62,0)');
  ctx.fillStyle = top; ctx.fillRect(0, 0, W, 260);
  // logo
  ctx.textBaseline = 'alphabetic';
  ctx.font = 'italic 800 76px "Barlow Condensed"'; ctx.fillStyle = CREAM; ctx.fillText('Benne', 80, 150);
  const bw = ctx.measureText('Benne').width; ctx.fillStyle = GOLD; ctx.fillText('KOM', 80 + bw, 150);
  ctx.font = '700 22px "JetBrains Mono"'; ctx.fillStyle = GOLD; ctx.fillText('H A R D L O O P C L U B', 82, 186);
  ctx.font = 'italic 800 44px "Barlow Condensed"'; ctx.fillStyle = GOLD; ctx.textAlign = 'right'; ctx.fillText('SAMEN=LEUKER', W - 80, 150); ctx.textAlign = 'left';
  // label en titel
  ctx.font = '700 34px "JetBrains Mono"'; ctx.fillStyle = GOLD; ctx.fillText(c.label.toUpperCase().split('').join(' '), 80, 1010);
  const title = c.title.toUpperCase();
  const ts = fit(ctx, title, 'italic 800 {s}px "Barlow Condensed"', W - 160, 120);
  ctx.font = `italic 800 ${ts}px "Barlow Condensed"`; ctx.fillStyle = CREAM; ctx.fillText(title, 76, 1010 + ts * 0.95);
  // de tijd, groot
  const timeY = 1010 + ts + 250;
  const ws = fit(ctx, c.time, 'italic 800 {s}px "Barlow Condensed"', W - 160, 300);
  ctx.font = `italic 800 ${ws}px "Barlow Condensed"`; ctx.fillStyle = GOLD; ctx.fillText(c.time, 72, timeY);
  ctx.font = '600 44px "Barlow"'; ctx.fillStyle = CREAM; ctx.fillText(c.sub, 80, timeY + 80);
  ctx.font = '500 34px "Barlow"'; ctx.fillStyle = MUTED; ctx.fillText(c.date, 80, timeY + 135);
  // onderaan: wie, en de club
  ctx.strokeStyle = 'rgba(244,241,230,.15)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(80, H - 250); ctx.lineTo(W - 80, H - 250); ctx.stroke();
  const av = await load(c.avatar ? thumb(c.avatar, 256) : null);
  const ax = 80, ay = H - 200, ar = 56;
  ctx.save(); ctx.beginPath(); ctx.arc(ax + ar, ay + ar, ar, 0, Math.PI * 2); ctx.closePath();
  if (av) { ctx.clip(); cover(ctx, av, ax, ay, ar * 2, ar * 2); } else { ctx.fillStyle = GOLD; ctx.fill(); ctx.fillStyle = NAVY; ctx.font = 'italic 800 52px "Barlow Condensed"'; ctx.textAlign = 'center'; ctx.fillText(c.initials, ax + ar, ay + ar + 18); }
  ctx.restore(); ctx.textAlign = 'left';
  ctx.beginPath(); ctx.arc(ax + ar, ay + ar, ar + 2, 0, Math.PI * 2); ctx.strokeStyle = GOLD; ctx.lineWidth = 5; ctx.stroke();
  ctx.font = '700 44px "Barlow"'; ctx.fillStyle = CREAM; ctx.fillText(c.name, ax + ar * 2 + 30, ay + 52);
  ctx.font = '500 30px "JetBrains Mono"'; ctx.fillStyle = MUTED; ctx.fillText('bennekomhardloopclub.app', ax + ar * 2 + 30, ay + 98);
}

export default function ShareCard({ card, onClose }) {
  const ref = useRef(null);
  const [url, setUrl] = useState('');
  const [bg, setBg] = useState(card.photo || '/club/klaar-voor-de-start.jpg');
  const { photos } = usePhotos();
  // Achtergrond kiezen: eerst foto's waar jij op staat, dan van deze wedstrijd, dan de rest en de clubfoto's
  const own = (photos || []).filter((p) => !p.video && p.url);
  const pick = [
    ...own.filter((p) => (p.tags || []).some((t) => t.me)),
    ...own.filter((p) => card.album && p.album && p.album.toLowerCase() === card.album.toLowerCase()),
    ...own,
    ...CLUB_PHOTOS.map((p) => ({ url: p.src })),
  ].map((p) => p.url).filter((u, i, a) => a.indexOf(u) === i);
  const first = card.photo || '/club/klaar-voor-de-start.jpg';
  const choices = [first, ...pick.filter((u) => u !== first)].slice(0, 60); // vaste volgorde, de gekozen foto blijft op zijn plek
  useEffect(() => {
    const c = ref.current; setUrl('');
    draw(c, { ...card, photo: bg }).then(() => setUrl(c.toDataURL('image/jpeg', 0.9))).catch(() => {});
  }, [card, bg]);
  const file = () => new Promise((res) => ref.current.toBlob((b) => res(new File([b], 'bennekom-' + card.slug + '.jpg', { type: 'image/jpeg' })), 'image/jpeg', 0.92));
  async function share() {
    const f = await file();
    if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], text: card.text }); } catch {} return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); // computer: gewoon opslaan
  }
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet share-sheet" role="dialog" aria-modal="true" aria-label="Deel je prestatie" onClick={(e) => e.stopPropagation()}>
        <h3>Deel je prestatie</h3>
        <canvas ref={ref} hidden />
        {url ? <img className="share-preview" src={url} alt="Je deelkaartje" /> : <div className="share-preview sk-b" />}
        <div className="bg-pick">
          <span className="small muted">Kies je achtergrond</span>
          <div className="bg-strip">
            {choices.map((u) => (
              <button key={u} type="button" className={u === bg ? 'on' : ''} aria-pressed={u === bg} onClick={() => setBg(u)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={thumb(u, 256)} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        </div>
        <button className="btn btn-gold" disabled={!url} onClick={share}><Icon name="send" />Delen of bewaren</button>
        <p className="small muted" style={{ margin: 0 }}>Op je telefoon kies je daarna Instagram, WhatsApp of &quot;Bewaar afbeelding&quot;.</p>
        <button className="btn btn-line" onClick={onClose}>Sluiten</button>
      </div>
    </div>
  );
}
