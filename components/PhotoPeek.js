'use client';
import { useEffect, useState } from 'react';
import { thumb } from '@/lib/img';
import Icon from './Icon';

// Foto als bestand ophalen, om te delen of te bewaren
async function asFile(p) {
  const r = await fetch(p.url);
  const b = await r.blob();
  const ext = (b.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
  return new File([b], `bennekom-${String(p.id).slice(0, 8)}.${ext}`, { type: b.type || 'image/jpeg' });
}

// Lang drukken op een foto: groter voorbeeld met een snel menu (zoals op de iPhone)
export default function PhotoPeek({ p, onClose, onOpen, onLike, toast }) {
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [onClose]);

  const share = async (save) => {
    setBusy(true);
    try {
      const link = location.origin + '/fotos' + (p.club ? '' : '?foto=' + encodeURIComponent(p.id));
      let file = null;
      try { file = await asFile(p); } catch {}
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share(save ? { files: [file] } : { files: [file], text: (p.caption ? p.caption + ' · ' : '') + 'Hardloopclub BenneKOM' });
      } else if (save && file) {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(file); a.download = file.name; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      } else if (navigator.share) {
        await navigator.share({ url: link, title: 'Foto van BenneKOM' });
      } else {
        await navigator.clipboard.writeText(link);
        toast?.('Link gekopieerd');
      }
      onClose();
    } catch (e) {
      if (e?.name !== 'AbortError') toast?.('Dat lukte niet. Probeer het opnieuw.');
    } finally { setBusy(false); }
  };

  const ratio = p.width && p.height ? p.width / p.height : 1;
  return (
    <div className="peek-bg" onClick={onClose}>
      <div className="peek" role="dialog" aria-modal="true" aria-label="Foto-opties" onClick={(e) => e.stopPropagation()}>
        <button className="peek-img" onClick={onOpen} aria-label="Bekijk groot" style={{ aspectRatio: String(ratio) }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={thumb(p.url, 640)} alt={p.caption || p.alt || ''} />
        </button>
        <div className="peek-menu">
          {!p.club && <button onClick={() => { onLike(p); onClose(); }}>{p.liked ? 'Duimpje weghalen' : 'Duimpje geven'}<Icon name="thumb" /></button>}
          <button onClick={onOpen}>Bekijk groot<Icon name="camera" /></button>
          {!p.club && <button onClick={onOpen}>Tag clubgenoot<Icon name="tag" /></button>}
          <button onClick={() => share(false)} disabled={busy}>Delen<Icon name="send" /></button>
          <button onClick={() => share(true)} disabled={busy}>Bewaar foto<Icon name="plus" /></button>
        </div>
      </div>
    </div>
  );
}
