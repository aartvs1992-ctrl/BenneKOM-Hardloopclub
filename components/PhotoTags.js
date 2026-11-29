'use client';
// Wie staat er op de foto? Chips met clubgenoten, 'Ik sta erop' en iemand anders koppelen.
import { useEffect, useState } from 'react';
import { useApp } from './AppProvider';
import { Avatar } from './ui';

export default function PhotoTags({ p, call }) {
  const { local, data } = useApp();
  const [picking, setPicking] = useState(false);
  const tags = p.tags || [];
  const tagged = tags.some((t) => t.me);
  if (!data?.me) return null;
  return (
    <div className="ptags">
      {tags.length > 0 && <span className="ptags-lbl">Op de foto:</span>}
      {tags.map((t) => (
        <span key={t.h || 'me'} className="ptag">
          <Avatar name={t.name} src={t.avatar} size={22} />{t.me ? 'Jij' : t.name.split(' ')[0]}
          {t.canRemove && <button aria-label={'Haal ' + t.name + ' weg'} onClick={() => call('untag', t.me ? { id: p.id, self: true } : { id: p.id, h: t.h })}>×</button>}
        </span>
      ))}
      {!tagged && <button className="ptag add" onClick={() => call('tag', { id: p.id, self: true }, 'Gekoppeld aan je profiel')}>+ Ik sta erop</button>}
      <button className="ptag add" onClick={() => setPicking(true)}>+ Tag clubgenoot</button>
      {picking && <Picker device={local.device} taken={tags} onPick={(m) => { setPicking(false); call('tag', { id: p.id, h: m.bh }, (m.first || m.name) + ' staat erop'); }} onClose={() => setPicking(false)} />}
    </div>
  );
}

function Picker({ device, taken, onPick, onClose }) {
  const [members, setMembers] = useState(null);
  const [q, setQ] = useState('');
  useEffect(() => {
    fetch('/api/leden?device=' + encodeURIComponent(device), { cache: 'no-store' })
      .then((r) => r.json()).then((j) => setMembers(j.members || [])).catch(() => setMembers([]));
  }, [device]);
  const have = new Set(taken.map((t) => t.h));
  const list = (members || []).filter((m) => !m.me && m.bh && !have.has(m.bh) && m.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="sheet-bg ptag-sheet" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Clubgenoot taggen" onClick={(e) => e.stopPropagation()}>
        <h3>Wie staat er op de foto?</h3>
        <input className="input" placeholder="Zoek op naam" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
        <div className="ptag-list">
          {members === null ? <p className="muted small">Even laden…</p>
            : list.length ? list.slice(0, 40).map((m) => (
              <button key={m.bh} className="ptag-row" onClick={() => onPick(m)}>
                <Avatar name={m.name} src={m.avatar} size={36} /><span>{m.name}</span>
              </button>
            )) : <p className="muted small">Niemand gevonden.</p>}
        </div>
        <button className="btn btn-line" onClick={onClose}>Annuleren</button>
      </div>
    </div>
  );
}
