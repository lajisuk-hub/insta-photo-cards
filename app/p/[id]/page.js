import { notFound } from 'next/navigation';
import { MOVING } from '../../moving';
import MovingEditor from './MovingEditor';

export function generateStaticParams() {
  return Object.keys(MOVING).map((id) => ({ id }));
}
export function generateMetadata({ params }) {
  const t = MOVING[params.id];
  return { title: t ? `${t.title} · 움직이는 손글씨 게시물` : '움직이는 게시물 만들기' };
}
export default function Page({ params }) {
  const t = MOVING[params.id];
  if (!t) notFound();
  return <MovingEditor t={t} />;
}
