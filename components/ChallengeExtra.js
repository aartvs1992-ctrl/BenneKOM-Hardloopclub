'use client';
// Extra blok op een Challenge-pagina (bijv. de kerst-editie), met een badge die je na afloop zelf claimt
import { useState } from 'react';
import { useApp } from './AppProvider';
import { useBadges } from '@/lib/useBadges';
import { CHALLENGE_EXTRA } from '@/lib/challenge';
import { BADGE, SELF_CLAIM } from '@/lib/badges';
import { todayISO } from '@/lib/club';
import Badge from './Badge';
import Icon from './Icon';

export default function ChallengeExtra({ e }) {
  const x = CHALLENGE_EXTRA[e.id];
  const { data, toast } = useApp();
  const { state, claim, busy } = useBadges();
  const [sure, setSure] = useState(false);
  if (!x) return null;
  const b = x.badge && BADGE[x.badge];
  const c = x.badge && SELF_CLAIM[x.badge];
  const today = todayISO();
  const open = c && today >= c.from && today <= c.to;
  const earned = Boolean(state?.badges?.find((y) => y.id === x.badge)?.earned);
  return (
    <section className="panel ch-extra">
      <div className="ch-extra-head"><span className="ch-extra-ico" aria-hidden="true">🎄</span><h3>{x.title}</h3></div>
      <p style={{ margin: 0 }}>{x.text}</p>
      {b && (
        <div className="ch-extra-badge">
          <Badge b={b} size={84} locked={!earned} />
          <span style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <b>{b.name}</b>
            <span className="small">{x.badgeText}</span>
            {earned ? <span className="small ch-extra-ok"><Icon name="check" /> Je hebt deze badge! Fijne feestdagen 🎅</span>
              : !data?.me ? <span className="small muted">Maak een profiel aan om hem te verdienen.</span>
              : open ? (sure ? (
                <span className="btn-row">
                  <button className="btn btn-gold btn-sm" disabled={busy} onClick={async () => {
                    try { await claim(x.badge); } catch (err) { toast(err.message); }
                    setSure(false);
                  }}>Ja, claim mijn badge</button>
                  <button className="btn btn-line btn-sm" onClick={() => setSure(false)}>Nee</button>
                </span>
              ) : <button className="btn btn-gold btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setSure(true)}>{c.ask.replace(/\?$/, '')}? Claim je badge</button>)
              : c && today < c.from ? <span className="small muted">Na de Challenge claim je hem hier, op eerlijkheid.</span>
              : null}
          </span>
        </div>
      )}
    </section>
  );
}
