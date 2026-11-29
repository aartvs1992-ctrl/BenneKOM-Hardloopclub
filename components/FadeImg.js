'use client';
// Foto die snel en rustig inlaadt: een zacht glanzend vlak tot de foto er is, dan een korte overgang.
// Eén opvraging per foto (geen extra mini-versie). Al eerder geladen? Dan meteen zichtbaar, zonder overgang.
// 'priority' voor de foto's bovenaan: die worden direct en met voorrang opgehaald.
import { useState } from 'react';
import { thumb } from '@/lib/img';

export default function FadeImg({ src, width = 640, alt = '', style, className = '', priority = false }) {
  const [ok, setOk] = useState(false);
  const [instant, setInstant] = useState(false);
  return (
    <span className={'fimg ' + (ok ? 'done ' : '') + className} style={style?.aspectRatio ? { aspectRatio: style.aspectRatio } : undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={thumb(src, width)} alt={alt} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} decoding="async"
        style={style} className={(ok ? 'in' : '') + (instant ? ' now' : '')}
        onLoad={() => setOk(true)}
        ref={(el) => { if (el?.complete && el.naturalWidth && !ok) { setInstant(true); setOk(true); } }} />
    </span>
  );
}
