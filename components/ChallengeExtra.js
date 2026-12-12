'use client';
// Extra blok op een Challenge-pagina (bijv. de kerst-editie), met de badge die je verdient door mee te lopen
import { useBadges } from '@/lib/useBadges';
import { CHALLENGE_EXTRA } from '@/lib/challenge';
import { BADGE } from '@/lib/badges';
import Badge from './Badge';
import Icon from './Icon';

export default function ChallengeExtra({ e }) {
  const x = CHALLENGE_EXTRA[e.id];
  const { state } = useBadges();
  if (!x) return null;
  const b = x.badge && BADGE[x.badge];
  const earned = Boolean(state?.badges?.find((y) => y.id === x.badge)?.earned);
  return (
    <section className="panel ch-extra">
      <div className="ch-extra-head"><span className="ch-extra-ico" aria-hidden="true">🎄</span><h3>{x.title}</h3></div>
      <p style={{ margin: 0 }}>{x.text}</p>
      {b && (
        <div className="ch-extra-badge">
          <Badge b={b} size={84} locked={!earned} />
          <span style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span className="small muted">Extra badge</span>
            <b>{b.name}</b>
            <span className="small">{x.badgeText}</span>
            {earned && <span className="small ch-extra-ok"><Icon name="check" /> Je hebt deze badge! Fijne feestdagen 🎅</span>}
          </span>
        </div>
      )}
    </section>
  );
}
