import { notFound } from 'next/navigation';
import { REELS } from '../../reels';
import ReelEditor from './ReelEditor';

export function generateStaticParams() {
  return Object.keys(REELS).map((id) => ({ id }));
}
export function generateMetadata({ params }) {
  const t = REELS[params.id];
  return { title: t ? `${t.title} · 내 사진으로 릴스 만들기` : '릴스 만들기' };
}
export default function Page({ params }) {
  const t = REELS[params.id];
  if (!t) notFound();
  return <ReelEditor t={t} />;
}
