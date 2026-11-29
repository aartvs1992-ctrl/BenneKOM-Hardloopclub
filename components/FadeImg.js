'use client';
// Foto die zacht inlaadt: eerst een piepkleine, vage versie, daarna vloeit de echte foto erover.
import { useState } from 'react';
import { thumb } from '@/lib/img';

export default function FadeImg({ src, width = 640, alt = '', style, className = '' }) {
  const [ok, setOk] = useState(false);
  return (
    <span className={'fimg ' + className} style={{ backgroundImage: `url("${thumb(src, 64)}")`, ...(style?.aspectRatio ? { aspectRatio: style.aspectRatio } : {}) }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={thumb(src, width)} alt={alt} loading="lazy" style={style} className={ok ? 'in' : ''}
        onLoad={() => setOk(true)} ref={(el) => { if (el?.complete && el.naturalWidth && !ok) setOk(true); }} />
    </span>
  );
}
