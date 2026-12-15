import { notFound } from 'next/navigation';
import { SNAPS } from '../../snap';
import SnapEditor from './SnapEditor';

export function generateStaticParams() {
  return Object.keys(SNAPS).map((id) => ({ id }));
}
export function generateMetadata({ params }) {
  const t = SNAPS[params.id];
  return { title: t ? `${t.title} · 내 사진 넣기` : '게시물 만들기' };
}
export default function Page({ params }) {
  const t = SNAPS[params.id];
  if (!t) notFound();
  return <SnapEditor t={t} />;
}
