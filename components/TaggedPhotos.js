'use client';
// Foto's waarop een lid staat (via 'wie staat erop'), bij het profiel en de ledenkaart
import Link from 'next/link';
import { usePhotos } from '@/lib/usePhotos';
import { thumb } from '@/lib/img';
import VideoFrame from './VideoFrame';
import FadeImg from './FadeImg';

export default function TaggedPhotos({ me, h, title }) {
  const { photos } = usePhotos();
  const list = (photos || []).filter((p) => (p.tags || []).some((t) => (me ? t.me : h && t.h === h)));
  if (!list.length) return null;
  return (
    <section className="section tagged">
      <div className="section-head"><b>{title}</b><span className="small muted">{list.length}</span></div>
      <div className="tagged-strip">
        {list.slice(0, 20).map((p) => (
          <Link key={p.id} href={'/fotos?foto=' + p.id + '&op=' + (me ? 'ik' : h)} aria-label={p.caption || 'Foto van ' + p.name}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <FadeImg src={p.url} width={384} />
            {p.video && <VideoFrame src={p.video} />}
            {p.video && <span className="play-badge">▶</span>}
          </Link>
        ))}
      </div>
    </section>
  );
}
