'use client';
// Weergave kiezen: automatisch (volgt de telefoon), licht of donker. Alleen op dit toestel.
import { useEffect, useState } from 'react';

export default function ThemePicker() {
  const [t, setT] = useState('auto');
  useEffect(() => { try { const v = localStorage.getItem('bk-theme'); if (v === 'light' || v === 'dark') setT(v); } catch {} }, []);
  const pick = (v) => {
    setT(v);
    try { if (v === 'auto') localStorage.removeItem('bk-theme'); else localStorage.setItem('bk-theme', v); } catch {}
    if (v === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', v);
  };
  return (
    <section className="panel">
      <h3>Weergave</h3>
      <div className="seg" role="group" aria-label="Weergave">
        {[['auto', 'Automatisch'], ['light', 'Licht'], ['dark', 'Donker']].map(([k, l]) => (
          <button key={k} aria-pressed={t === k} onClick={() => pick(k)}>{l}</button>
        ))}
      </div>
      <p className="small muted" style={{ margin: 0 }}>Automatisch volgt de instelling van je telefoon. Je keuze geldt op dit toestel.</p>
    </section>
  );
}
