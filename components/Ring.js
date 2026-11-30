'use client';
import { useEffect, useState } from 'react';

// Voortgangsring die zich vult zodra hij in beeld komt; in het midden kan iets staan (badge, getal)
export default function Ring({ value = 0, size = 76, stroke = 6, color = 'var(--gold)', children, label }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setV(Math.max(0, Math.min(1, value)))));
    return () => cancelAnimationFrame(id);
  }, [value]);
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <span className="ring" style={{ width: size, height: size }} role={label ? 'img' : undefined} aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        <circle className="ring-fill" cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - v)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      {children != null && <span className="ring-in">{children}</span>}
    </span>
  );
}
