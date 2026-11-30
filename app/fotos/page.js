'use client';
import Empty from '@/components/Empty';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { Loading, PhotoHeader } from '@/components/ui';
import { usePhotos, shrink } from '@/lib/usePhotos';
import { CLUB_PHOTOS, CLUB_VIDEOS, clubAlbum, todayISO } from '@/lib/club';
import { MON } from '@/lib/content';
import { thumb } from '@/lib/img';
import FadeImg from '@/components/FadeImg';
import PhotoTags from '@/components/PhotoTags';
import Icon from '@/components/Icon';
import PhotoPeek from '@/components/PhotoPeek';

const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
const dayLabel = (iso) => { const d = new Date(iso + 'T12:00:00Z'); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]}`; };
const fullDate = (iso) => { const d = new Date(iso + 'T12:00:00Z'); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const monthLabel = (iso) => { const d = new Date(iso + 'T12:00:00Z'); return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

const MAX_VIDEO_MB = 50;
const MAX_VIDEO_SEC = 30;
const secs = (d) => { const n = Math.round(d || 0); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };

// Lees een video in: lengte, afmetingen en een stilstaand voorbeeldplaatje (JPEG, max. 1200px)
function readVideo(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
    let done = false;
    const fail = () => { if (done) return; done = true; URL.revokeObjectURL(url); reject(new Error('read')); };
    // Lukt het plaatje niet (sommige telefoons), dan een eenvoudig navy plaatje met afspeelknop
    const placeholder = () => {
      if (done) return; done = true;
      const w = v.videoWidth || 720, h = v.videoHeight || 1280, scale = Math.min(1, 1200 / Math.max(w, h));
      const c = document.createElement('canvas'); c.width = Math.round(w * scale); c.height = Math.round(h * scale);
      const x = c.getContext('2d'); x.fillStyle = '#071E3E'; x.fillRect(0, 0, c.width, c.height);
      x.fillStyle = '#E2B74A'; x.font = `bold ${Math.round(c.width / 5)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('▶', c.width / 2, c.height / 2);
      URL.revokeObjectURL(url);
      resolve({ image: c.toDataURL('image/jpeg', 0.8), width: c.width, height: c.height, duration: v.duration });
    };
    v.onerror = fail;
    // iPhones laden pas beeld na een (stil) afspeelmoment; daarna naar 0,5 sec en daar het plaatje maken
    v.onloadedmetadata = async () => {
      try { await v.play(); v.pause(); } catch {}
      v.currentTime = Math.min(0.5, (v.duration || 1) / 2);
      setTimeout(placeholder, 8000);
    };
    v.onseeked = () => {
      if (done) return; done = true;
      const scale = Math.min(1, 1200 / Math.max(v.videoWidth, v.videoHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(v.videoWidth * scale); c.height = Math.round(v.videoHeight * scale);
      c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
      const out = { image: c.toDataURL('image/jpeg', 0.8), width: c.width, height: c.height, duration: v.duration };
      URL.revokeObjectURL(url);
      resolve(out);
    };
    setTimeout(() => (v.duration ? placeholder() : fail()), 15000);
  });
}

// Stuur het filmpje rechtstreeks naar de opslag, met voortgang
function putVideo(url, file, onProgress) {
  return new Promise((resolve, reject) => {
    const fd = new FormData();
    fd.append('cacheControl', '31536000');
    fd.append('', file);
    const x = new XMLHttpRequest();
    x.open('PUT', url);
    x.setRequestHeader('x-upsert', 'false');
    x.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    x.onload = () => (x.status < 300 ? resolve() : reject(new Error(x.status + ' ' + x.responseText)));
    x.onerror = () => reject(new Error('net'));
    x.send(fd);
  });
}

function when(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const days = Math.floor((Date.now() - d) / 864e5);
  if (days === 0) return 'vandaag';
  if (days === 1) return 'gisteren';
  if (days < 7) return days + ' dagen geleden';
  return `${d.getDate()} ${MON[d.getMonth()]}`;
}

// De laatste dinsdagen, om een foto aan een training te koppelen
function recentTuesdays(n = 4) {
  let d = todayISO();
  while (new Date(d + 'T12:00:00Z').getUTCDay() !== 2) d = addDays(d, -1);
  return Array.from({ length: n }, (_, i) => addDays(d, -7 * i));
}

// Bij welk moment hoort een foto? Met album: dat moment. Zonder: de maand.
function groupOf(p) {
  if (p.album) return { key: 'a:' + p.album + '|' + (p.date || ''), label: p.album + (p.date ? ' · ' + dayLabel(p.date) : ''), date: p.date || '0000' };
  const m = (p.date || '').slice(0, 7);
  return { key: 'm:' + m, label: m ? monthLabel(m + '-15') : 'Overig', date: m ? m + '-01' : '0000' };
}

export default function Fotos() {
  const { local, toast } = useApp();
  const { photos, call } = usePhotos();
  const [draft, setDraft] = useState(null); // { image, width, height, caption, moment, other, date }
  const [busy, setBusy] = useState(false);
  const [openId, setOpenId] = useState(null); // welke foto groot open staat (op id, niet op plek in de lijst)
  const [filter, setFilter] = useState('all');
  const [progress, setProgress] = useState(null);
  const input = useRef(null);
  const from = useRef(null);
  const [peek, setPeek] = useState(null); // lang ingedrukte foto (id)
  const press = useRef({}); // plek van het fotootje waar je op tikte: de grote foto groeit daaruit
  // Via de racedag-kaart: /fotos?album=Zevenheuvelenloop&datum=2026-11-15 vult de wedstrijd alvast in
  const [preset, setPreset] = useState(null);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const album = (q.get('album') || '').trim().slice(0, 60);
    const datum = /^\d{4}-\d{2}-\d{2}$/.test(q.get('datum') || '') ? q.get('datum') : '';
    if (album) setPreset({ album, date: datum && datum <= todayISO() ? datum : todayISO() });
  }, []);

  const wall = useMemo(() => {
    if (!photos) return [];
    const own = photos.map((p) => ({ ...p, date: p.taken_on || String(p.created_at || '').slice(0, 10) }));
    // Clubfoto's staan achteraan, als vaste basis van de wall
    const club = CLUB_PHOTOS.map((p, i) => ({ id: 'club-' + i, url: p.src, caption: '', alt: p.caption, name: 'BenneKOM', club: true, width: p.w, height: p.h, ...(({ album, date }) => ({ album, date }))(clubAlbum(p.src)) }));
    const clubVideos = CLUB_VIDEOS.map((v, i) => ({ id: 'clubvideo-' + i, url: v.poster, video: v.src, duration: v.duration, caption: '', alt: v.title, name: 'BenneKOM', club: true, width: v.w, height: v.h, album: v.album, date: v.date }));
    return [...own, ...clubVideos, ...club].map((p) => ({ ...p, group: groupOf(p) }));
  }, [photos]);

  const groups = useMemo(() => {
    const m = new Map();
    for (const p of wall) {
      const g = m.get(p.group.key) || { ...p.group, n: 0 };
      g.n++; m.set(p.group.key, g);
    }
    return [...m.values()].sort((a, b) => b.date.localeCompare(a.date));
  }, [wall]);

  // Via een profiel: /fotos?foto=<id>&op=ik (of &op=<handle>) opent die foto,
  // en je swipet daarna alleen door de foto's waar diegene op staat
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const id = q.get('foto');
    if (!id) return;
    const op = (q.get('op') || '').slice(0, 32);
    setFilter(op ? 'op:' + op : 'all');
    setOpenId(id);
    history.replaceState(null, '', '/fotos');
  }, []);

  if (!local || !photos) return <Loading />;

  const onPhoto = (p, op) => (p.tags || []).some((t) => (op === 'ik' ? t.me : t.h === op));
  const shown = filter === 'all' ? wall
    : filter === 'mine' ? wall.filter((p) => p.mine)
    : filter.startsWith('op:') ? wall.filter((p) => onPhoto(p, filter.slice(3)))
    : wall.filter((p) => p.group.key === filter);
  const hasMine = wall.some((p) => p.mine);
  const hasMe = wall.some((p) => onPhoto(p, 'ik'));
  const open = openId ? shown.findIndex((p) => p.id === openId) : -1;
  const setOpen = (i) => setOpenId(i == null ? null : shown[i]?.id ?? null);
  const tuesdays = recentTuesdays();

  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!local.name) { location.href = '/profiel?terug=1'; return; }
    const base = preset ? { caption: '', moment: 'other', other: preset.album, date: preset.date } : { caption: '', moment: '', other: '', date: todayISO() };
    if (file.type.startsWith('video/')) {
      if (file.size > MAX_VIDEO_MB * 1024 * 1024) { toast(`Deze video is te groot (max. ${MAX_VIDEO_MB} MB). Kies een kortere video.`); return; }
      try {
        const v = await readVideo(file);
        if (v.duration > MAX_VIDEO_SEC + 1) { toast(`Deze video duurt ${secs(v.duration)}. Video's mogen maximaal ${MAX_VIDEO_SEC} seconden zijn. Kort hem eerst in op je telefoon.`); return; }
        setDraft({ ...v, ...base, file, video: true });
      } catch {
        toast('Deze video kan niet worden gelezen. Probeer een andere.');
      }
      return;
    }
    try {
      setDraft({ ...(await shrink(file, 2400, 0.85)), ...base });
    } catch {
      toast('Deze foto kan niet worden gelezen. Probeer een andere.');
    }
  }

  async function post(e) {
    e.preventDefault();
    setBusy(true);
    let album = '', date = draft.date;
    if (draft.moment.startsWith('training:')) { album = 'Dinsdagtraining'; date = draft.moment.slice(9); }
    else if (draft.moment === 'other') album = draft.other.trim();
    else if (draft.moment) album = draft.moment;
    let video_path, duration;
    if (draft.video) {
      try {
        const r = await fetch('/api/photos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'videoSlot', device: local.device, name: local.name, type: draft.file.type, size: draft.file.size }) });
        const slot = await r.json();
        if (!r.ok) throw new Error(slot.error || 'Dat lukte niet.');
        setProgress(0);
        await putVideo(slot.url, draft.file, setProgress);
        video_path = slot.path; duration = draft.duration;
      } catch (err) {
        setBusy(false); setProgress(null);
        toast(/^\d|net/.test(err.message) ? 'Uploaden van de video lukte niet. Controleer je verbinding en probeer het opnieuw.' : err.message);
        return;
      }
    }
    const ok = await call('upload', { image: draft.image, width: draft.width, height: draft.height, caption: draft.caption, album, taken_on: date, video_path, duration }, draft.video ? 'Video geplaatst!' : 'Foto geplaatst!');
    setBusy(false); setProgress(null);
    if (ok) setDraft(null);
  }

  return (
    <>
      <PhotoHeader src="/club/de-hele-groep.jpg" title="Foto's" sub={`${wall.length} foto's van de club. Deel ook jouw mooiste moment.`} pos="center 45%" />

      <input ref={input} type="file" accept="image/*,video/*" hidden onChange={pick} id="photo-input" />
      {!draft && preset && (
        <div className="panel fotos-album-hint">
          <b><Icon name="camera" /> {preset.album}: deel je beelden</b>
          <span className="small muted">Stond je langs de kant of liep je mee? Plaats je gaafste foto&apos;s en filmpjes, en vertel in een paar woorden hoe het was. Ze komen samen in het album {preset.album}.</span>
        </div>
      )}
      {!draft && <button className="btn btn-gold" onClick={() => input.current.click()}>{preset ? `+ Beelden van de ${preset.album} plaatsen` : '+ Foto of video plaatsen'}</button>}

      {draft && (
        <form className="panel" onSubmit={post}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {draft.video
            ? <div className="draft-video"><img src={draft.image} alt="Voorbeeld van je video" className="draft-img" /><span className="play-badge">▶ {secs(draft.duration)}</span></div>
            : <img src={draft.image} alt="Voorbeeld van je foto" className="draft-img" />}
          <div className="field"><label htmlFor="ph-moment">Bij welk moment hoort deze {draft.video ? 'video' : 'foto'}?</label>
            <select className="input" id="ph-moment" value={draft.moment} onChange={(e) => setDraft({ ...draft, moment: e.target.value })}>
              <option value="">Geen specifiek moment</option>
              {tuesdays.map((t) => <option key={t} value={'training:' + t}>Dinsdagtraining · {dayLabel(t)}</option>)}
              <option value="5km Challenge">5km Challenge</option>
              <option value="Samen lopen">Samen lopen (loopje buiten de dinsdag)</option>
              <option value="other">Wedstrijd of special (vul in)…</option>
            </select>
          </div>
          {draft.moment === 'other' && (
            <div className="field"><label htmlFor="ph-other">Naam van de wedstrijd of special</label>
              <input className="input" id="ph-other" maxLength={60} value={draft.other} onChange={(e) => setDraft({ ...draft, other: e.target.value })} placeholder="Bijv. Zevenheuvelenloop" /></div>
          )}
          {!draft.moment.startsWith('training:') && (
            <div className="field"><label htmlFor="ph-date">Datum</label>
              <input className="input" id="ph-date" type="date" max={todayISO()} value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></div>
          )}
          <div className="field"><label htmlFor="ph-cap">Bijschrift (optioneel)</label>
            <input className="input" id="ph-cap" maxLength={140} value={draft.caption} onChange={(e) => setDraft({ ...draft, caption: e.target.value })} placeholder={preset ? 'Bijv. Wat een sfeer langs de kant!' : 'Bijv. Intervallen in de Kraats'} /></div>
          <p className="note">Plaats alleen foto&apos;s waarop iedereen het goedvindt om in de app te staan.</p>
          <div className="btn-row">
            <button className="btn btn-gold" type="submit" disabled={busy || (draft.moment === 'other' && !draft.other.trim())}>{busy ? (progress != null && progress < 100 ? `Video uploaden… ${progress}%` : 'Bezig met plaatsen…') : 'Plaatsen'}</button>
            <button className="btn btn-line" type="button" onClick={() => setDraft(null)} disabled={busy}>Annuleren</button>
          </div>
        </form>
      )}

      {groups.length > 1 && (
        <div className="chips" role="tablist" aria-label="Filter foto's">
          <button className={'chip' + (filter === 'all' ? ' on' : '')} onClick={() => setFilter('all')}>Alles <span>{wall.length}</span></button>
          {hasMine && <button className={'chip' + (filter === 'mine' ? ' on' : '')} onClick={() => setFilter('mine')}>Mijn foto&apos;s</button>}
          {hasMe && <button className={'chip' + (filter === 'op:ik' ? ' on' : '')} onClick={() => setFilter('op:ik')}>Ik op de foto</button>}
          {filter.startsWith('op:') && filter !== 'op:ik' && <button className="chip on">Op de foto</button>}
          {groups.map((g) => (
            <button key={g.key} className={'chip' + (filter === g.key ? ' on' : '')} onClick={() => setFilter(g.key)}>{g.label} <span>{g.n}</span></button>
          ))}
        </div>
      )}

      {shown.length ? (
        <div className="wall">
          {shown.map((p, i) => (
            <button key={p.id} className="wall-item" data-id={p.id}
              onClick={(e) => { if (press.current.fired) { press.current.fired = false; return; } from.current = e.currentTarget.querySelector('img'); setOpen(i); }}
              onTouchStart={(e) => {
                const el = e.currentTarget, t = e.touches[0];
                clearTimeout(press.current.timer);
                press.current = { x: t.clientX, y: t.clientY, fired: false, el };
                el.classList.add('pressing');
                press.current.timer = setTimeout(() => { press.current.fired = true; el.classList.remove('pressing'); setPeek(p.id); }, 480);
              }}
              onTouchMove={(e) => { const t = e.touches[0], s = press.current; if (Math.hypot(t.clientX - s.x, t.clientY - s.y) > 10) { clearTimeout(s.timer); s.el?.classList.remove('pressing'); } }}
              onTouchEnd={(e) => { clearTimeout(press.current.timer); press.current.el?.classList.remove('pressing'); if (press.current.fired) e.preventDefault(); }}
              onTouchCancel={() => { clearTimeout(press.current.timer); press.current.el?.classList.remove('pressing'); }}
              onContextMenu={(e) => { e.preventDefault(); setPeek(p.id); }} aria-label={p.caption || 'Foto van ' + p.name}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <FadeImg src={p.url} width={640} priority={i < 6} alt={p.caption || p.alt || ''} style={p.width && p.height ? { aspectRatio: `${p.width} / ${p.height}` } : undefined} />
              {p.video && <span className="play-badge">▶ {secs(p.duration)}</span>}
              {p.likes > 0 && <span className="wall-likes"><Icon name="thumb" /> {p.likes}</span>}
            </button>
          ))}
        </div>
      ) : (
        <Empty art="photos" title="Nog geen foto's" action={<button className="btn btn-gold" onClick={() => input.current?.click()}><Icon name="camera" /> Plaats een foto</button>}>
          Plaats de eerste foto van BenneKOM. Na de dinsdagtraining is een groepsfoto altijd goed.
        </Empty>
      )}

      {peek && shown.find((x) => x.id === peek) && (
        <PhotoPeek p={shown.find((x) => x.id === peek)} toast={toast}
          onClose={() => setPeek(null)}
          onOpen={() => { const i = shown.findIndex((x) => x.id === peek); setPeek(null); from.current = document.querySelector(`.wall-item[data-id="${CSS.escape(String(peek))}"] img`); setOpen(i); }}
          onLike={(x) => call('like', { id: x.id, on: !x.liked })} />
      )}

      {open >= 0 && shown[open] && (
        <Lightbox
          p={shown[open]}
          pos={`${open + 1} / ${shown.length}`}
          from={from}
          onClose={() => setOpen(null)}
          onPrev={open > 0 ? () => setOpen(open - 1) : null}
          onNext={open < shown.length - 1 ? () => setOpen(open + 1) : null}
          onLike={(p) => call('like', { id: p.id, on: !p.liked })}
          onDelete={async (p) => { if (await call('delete', { id: p.id }, 'Foto verwijderd')) setOpen(null); }}
          onTag={call}
        />
      )}
    </>
  );
}

// Foto met inzoomen: twee vingers (pinch), dubbeltik of dubbelklik, scrollwiel. Ingezoomd kun je slepen.
function ZoomImg({ src, alt, onSwipe, onTap, onPull, onPullEnd }) {
  const [pull, setPull] = useState(null); // naar beneden vegen om te sluiten: { x, y }
  const [t, setT] = useState({ s: 1, x: 0, y: 0 });
  const g = useRef({});
  const box = useRef(null);
  useEffect(() => { setT({ s: 1, x: 0, y: 0 }); }, [src]);

  const clamp = (s, x, y) => {
    const r = box.current?.getBoundingClientRect();
    if (!r || s <= 1) return { s: 1, x: 0, y: 0 };
    const mx = (r.width * (s - 1)) / 2, my = (r.height * (s - 1)) / 2;
    return { s: Math.min(s, 5), x: Math.max(-mx, Math.min(mx, x)), y: Math.max(-my, Math.min(my, y)) };
  };
  const zoomAt = (cx, cy, s) => {
    const r = box.current.getBoundingClientRect();
    const px = cx - r.left - r.width / 2, py = cy - r.top - r.height / 2;
    setT((o) => clamp(s, px - ((px - o.x) * s) / o.s, py - ((py - o.y) * s) / o.s));
  };
  const dist = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

  function start(e) {
    const ts = e.touches;
    if (ts.length === 2) g.current = { pinch: dist(ts[0], ts[1]), s0: t.s, x0: t.x, y0: t.y, cx: (ts[0].clientX + ts[1].clientX) / 2, cy: (ts[0].clientY + ts[1].clientY) / 2 };
    else if (ts.length === 1) g.current = { ...g.current, pinch: 0, px: ts[0].clientX, py: ts[0].clientY, x0: t.x, y0: t.y, moved: false, axis: null, t0: Date.now() };
  }
  function move(e) {
    const ts = e.touches, s = g.current;
    if (ts.length === 2 && s.pinch) {
      e.preventDefault();
      const r = box.current.getBoundingClientRect();
      const ns = Math.max(1, Math.min(5, (s.s0 * dist(ts[0], ts[1])) / s.pinch));
      const px = s.cx - r.left - r.width / 2, py = s.cy - r.top - r.height / 2;
      setT(clamp(ns, px - ((px - s.x0) * ns) / s.s0, py - ((py - s.y0) * ns) / s.s0));
    } else if (ts.length === 1 && t.s > 1) {
      e.preventDefault();
      s.moved = true;
      setT(clamp(t.s, s.x0 + ts[0].clientX - s.px, s.y0 + ts[0].clientY - s.py));
    } else if (ts.length === 1 && onPull) {
      const dx = ts[0].clientX - s.px, dy = ts[0].clientY - s.py;
      if (!s.axis && Math.hypot(dx, dy) > 8) s.axis = dy > 0 && dy > Math.abs(dx) ? 'y' : 'x';
      if (s.axis === 'y') {
        e.preventDefault();
        const y = Math.max(0, dy);
        setPull({ x: dx, y });
        onPull(Math.min(1, y / 300));
      }
    }
  }
  function end(e) {
    const s = g.current;
    if (e.touches.length || s.pinch) { if (!e.touches.length) g.current.pinch = 0; return; }
    const c = e.changedTouches[0], dx = c.clientX - s.px, dy = c.clientY - s.py;
    if (s.axis === 'y') {
      s.axis = null;
      const fast = dy / Math.max(1, Date.now() - s.t0) > 0.6;
      if (dy > 110 || (fast && dy > 40)) { onPullEnd?.(true); return; }
      setPull(null); onPullEnd?.(false); return;
    }
    if (t.s === 1 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) { onSwipe(dx > 0 ? 'prev' : 'next'); return; }
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
      const now = Date.now();
      if (now - (s.lastTap || 0) < 300) { s.lastTap = 0; clearTimeout(s.tapTimer); if (t.s > 1) setT({ s: 1, x: 0, y: 0 }); else zoomAt(c.clientX, c.clientY, 2.5); }
      else { s.lastTap = now; s.tapTimer = setTimeout(() => onTap?.(), 300); }
    }
  }

  return (
    <div className="zoom-box" ref={box}
      onTouchStart={start} onTouchMove={move} onTouchEnd={end}
      onDoubleClick={(e) => (t.s > 1 ? setT({ s: 1, x: 0, y: 0 }) : zoomAt(e.clientX, e.clientY, 2.5))}
      onWheel={(e) => zoomAt(e.clientX, e.clientY, Math.max(1, t.s * (e.deltaY < 0 ? 1.2 : 1 / 1.2)))}
      onMouseDown={(e) => { if (t.s > 1) { e.preventDefault(); g.current = { mx: e.clientX, my: e.clientY, x0: t.x, y0: t.y, drag: true }; } }}
      onMouseMove={(e) => { const s = g.current; if (s.drag) setT(clamp(t.s, s.x0 + e.clientX - s.mx, s.y0 + e.clientY - s.my)); }}
      onMouseUp={() => { g.current.drag = false; }} onMouseLeave={() => { g.current.drag = false; }}
      style={{ cursor: t.s > 1 ? 'grab' : 'zoom-in' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={thumb(src, 1200, 80)} alt={alt} draggable={false}
        style={pull
          ? { transform: `translate(${pull.x}px, ${pull.y}px) scale(${1 - Math.min(1, pull.y / 300) * 0.35})`, transition: 'none', borderRadius: Math.min(14, pull.y / 8) }
          : { transform: `translate(${t.x}px, ${t.y}px) scale(${t.s})`, transition: g.current.pinch || g.current.moved || g.current.drag ? 'none' : 'transform .18s ease-out' }} />
    </div>
  );
}

// Video in het grote scherm: speelt pas af als je hem opent (het overzicht laadt alleen het plaatje)
function VideoView({ p, onSwipe, onDown }) {
  const start = useRef(null);
  return (
    <div className="zoom-box video-box"
      onTouchStart={(e) => { start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
      onTouchEnd={(e) => { const s = start.current; if (!s) return; const dx = e.changedTouches[0].clientX - s.x, dy = e.changedTouches[0].clientY - s.y; if (Math.abs(dx) > 80 && Math.abs(dx) > 2 * Math.abs(dy)) onSwipe(dx > 0 ? 'prev' : 'next'); else if (dy > 120 && dy > 2 * Math.abs(dx)) onDown?.(); }}>
      {/* Pas laden als je op afspelen tikt: video's zijn groot en tellen zwaar mee in het dataverbruik */}
      <video key={p.id} src={p.video} poster={thumb(p.url, 1200)} controls playsInline preload="none" />
    </div>
  );
}

// Vliegend plaatje: van de ene plek naar de andere (fotootje in de wall <-> groot in beeld)
function flyImg(src, a, b, radius, ms) {
  const el = document.createElement('img');
  el.src = src; el.alt = ''; el.className = 'lb-fly';
  document.body.appendChild(el);
  const box = (r, rad) => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: rad + 'px' });
  Object.assign(el.style, box(b, radius[1]));
  const anim = el.animate([box(a, radius[0]), box(b, radius[1])], { duration: ms, easing: 'cubic-bezier(.2,.85,.25,1)' });
  return { el, done: anim.finished.catch(() => {}) };
}
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const inView = (r) => r && r.width > 0 && r.bottom > 40 && r.top < innerHeight - 40;
// Past een foto (verhouding w/h) in een vak, zoals object-fit: contain
function fit(box, ratio) {
  let w = box.width, h = w / ratio;
  if (h > box.height) { h = box.height; w = h * ratio; }
  return { left: box.left + (box.width - w) / 2, top: box.top + (box.height - h) / 2, width: w, height: h };
}

function Lightbox({ p, pos, from, onClose, onPrev, onNext, onLike, onDelete, onTag }) {
  const [sure, setSure] = useState(false);
  const [ui, setUi] = useState(true);
  const [phase, setPhase] = useState(() => (from?.current && !calm() ? 'in' : 'open')); // in | open | out
  const root = useRef(null), bg = useRef(null);
  useEffect(() => { setSure(false); }, [p.id]);

  // Openen: het fotootje uit de wall groeit naar het grote beeld
  useEffect(() => {
    const thumbEl = from?.current;
    if (from) from.current = null;
    if (phase !== 'in' || !thumbEl) { setPhase('open'); return; }
    const a = thumbEl.getBoundingClientRect();
    const stage = root.current.querySelector('.lb-img').getBoundingClientRect();
    const ratio = p.width && p.height ? p.width / p.height : a.width / a.height;
    const f = flyImg(thumbEl.currentSrc || thumbEl.src, a, fit(stage, ratio), [10, 0], 340);
    thumbEl.style.visibility = 'hidden';
    let gone = false;
    f.done.then(() => {
      thumbEl.style.visibility = '';
      if (gone) return;
      setPhase('open');
      // Het vliegende plaatje blijft liggen tot de scherpe foto geladen is
      const big = root.current?.querySelector('.zoom-box img');
      const drop = () => { f.el.style.transition = 'opacity .15s'; f.el.style.opacity = '0'; setTimeout(() => f.el.remove(), 160); };
      if (!big || big.complete) drop();
      else { big.addEventListener('load', drop, { once: true }); big.addEventListener('error', drop, { once: true }); setTimeout(drop, 2500); }
    });
    return () => { gone = true; f.el.remove(); thumbEl.style.visibility = ''; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sluiten: de grote foto vliegt terug naar zijn plekje in de wall
  const closing = useRef(false);
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    const big = root.current?.querySelector('.zoom-box img, .zoom-box video');
    let item = document.querySelector(`.wall-item[data-id="${CSS.escape(String(p.id))}"]`);
    if (item && !inView(item.getBoundingClientRect())) item.scrollIntoView({ block: 'center' });
    const thumbEl = item?.querySelector('img');
    const b = thumbEl?.getBoundingClientRect();
    if (calm() || !big || !inView(b)) {
      setPhase('out');
      setTimeout(onClose, calm() ? 0 : 200);
      return;
    }
    const a = big.getBoundingClientRect();
    const f = flyImg(big.tagName === 'IMG' ? big.currentSrc || big.src : p.url, a, b, [parseFloat(big.style.borderRadius) || 0, 10], 320);
    thumbEl.style.visibility = 'hidden';
    setPhase('back');
    f.done.then(() => { thumbEl.style.visibility = ''; f.el.remove(); onClose(); });
  };
  // Naar beneden vegen: de achtergrond wordt doorzichtig, loslaten sluit of veert terug
  const onPull = (k) => {
    if (bg.current) bg.current.style.opacity = String(1 - k * 0.85);
    root.current?.classList.toggle('lb-pulling', k > 0);
  };
  const onPullEnd = (shut) => {
    if (shut) { close(); return; }
    if (bg.current) bg.current.style.opacity = '';
    root.current?.classList.remove('lb-pulling');
  };

  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft' && onPrev) onPrev(); if (e.key === 'ArrowRight' && onNext) onNext(); };
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.id, onPrev, onNext]);

  return (
    <div ref={root} className={'lightbox lb-' + phase + (ui ? '' : ' lb-clean')} role="dialog" aria-modal="true" aria-label="Foto">
      <div className="lb-bg" ref={bg} />
      <div className="lb-top">
        <span className="lb-pos">{pos}</span>
        <button className="lb-close" onClick={close} aria-label="Sluiten">×</button>
      </div>
      <div className="lb-img">
        {p.video
          ? <VideoView p={p} onSwipe={(d) => (d === 'prev' ? onPrev?.() : onNext?.())} onDown={close} />
          : <ZoomImg src={p.url} alt={p.caption || p.alt || ''} onSwipe={(d) => (d === 'prev' ? onPrev?.() : onNext?.())} onTap={() => setUi((v) => !v)} onPull={onPull} onPullEnd={onPullEnd} />}
        {onPrev && <button className="lb-nav prev" onClick={onPrev} aria-label="Vorige">‹</button>}
        {onNext && <button className="lb-nav next" onClick={onNext} aria-label="Volgende">›</button>}
      </div>
      <div className="lb-bar">
        <div style={{ minWidth: 0 }}>
          {p.caption && <p className="lb-cap">{p.caption}</p>}
          <p className="lb-meta">{p.club ? p.album + (p.date ? ' · ' + fullDate(p.date) : '') : p.name + (p.album ? ' · ' + p.album : '')}{p.club ? '' : p.created_at ? ' · ' + when(p.created_at) : ''}</p>
          {!p.video && <p className="lb-hint">Dubbeltik of knijp om in te zoomen</p>}
          {!p.club && onTag && <PhotoTags p={p} call={onTag} />}
        </div>
        {!p.club && (
          <div className="btn-row" style={{ flexWrap: 'nowrap' }}>
            <button className={'btn btn-sm ' + (p.liked ? 'btn-gold' : 'btn-ghost')} onClick={() => onLike(p)} aria-pressed={p.liked} aria-label="Duimpje"><Icon name="thumb" />{p.likes || ''}</button>
            {p.mine && (sure
              ? <button className="btn btn-sm btn-danger" onClick={() => onDelete(p)}>Zeker verwijderen?</button>
              : <button className="btn btn-sm btn-ghost" onClick={() => setSure(true)}>Verwijderen</button>)}
          </div>
        )}
      </div>
    </div>
  );
}
