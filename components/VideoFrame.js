'use client';
// Een stilstaand beeld uit de video zelf, over het voorbeeldplaatje heen.
// Zo zie je ook bij oudere uploads (met een effen voorbeeldplaatje) gewoon een beeld uit het filmpje.
// Kan de telefoon de video niet lezen, dan blijft het voorbeeldplaatje eronder zichtbaar.
import { useState } from 'react';

export default function VideoFrame({ src }) {
  const [ok, setOk] = useState(false);
  if (!src) return null;
  return (
    <video className="video-frame" src={src + '#t=0.5'} muted playsInline preload="metadata" aria-hidden="true" tabIndex={-1}
      onLoadedData={() => setOk(true)} style={{ opacity: ok ? 1 : 0 }} />
  );
}
