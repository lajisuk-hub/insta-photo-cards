import { notFound } from 'next/navigation';
import { STAMPED } from '../../stamped';
import StampEditor from './StampEditor';

export function generateStaticParams() {
  return Object.keys(STAMPED).map((id) => ({ id }));
}
export function generateMetadata({ params }) {
  const t = STAMPED[params.id];
  return { title: t ? `${t.title} · 우리 어린이집 이름 넣기` : '릴스 만들기' };
}
export default function Page({ params }) {
  const t = STAMPED[params.id];
  if (!t) notFound();
  return <StampEditor t={t} />;
}
