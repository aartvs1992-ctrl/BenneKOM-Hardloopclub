'use client';
import { useApp } from '@/components/AppProvider';
import { Loading } from '@/components/ui';
import Feed from '@/components/Feed';

export default function FeedPage() {
  const { local } = useApp();
  if (!local) return <Loading />;
  return (
    <>
      <h1>Clubfeed</h1>
      <p className="muted" style={{ marginTop: -6 }}>PR&apos;s, uitslagen, badges en foto&apos;s van clubgenoten. Geef elkaar applaus!</p>
      <Feed />
    </>
  );
}
