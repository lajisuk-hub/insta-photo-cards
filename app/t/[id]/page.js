import { notFound } from 'next/navigation';
import { TEMPLATES } from '../../templates';
import Editor from './Editor';

export function generateStaticParams() {
  return Object.keys(TEMPLATES).map((id) => ({ id }));
}
export function generateMetadata({ params }) {
  const t = TEMPLATES[params.id];
  return { title: t ? `${t.title} · 내 사진으로 카드 만들기` : '카드 만들기' };
}
export default function Page({ params }) {
  const t = TEMPLATES[params.id];
  if (!t) notFound();
  return <Editor t={t} />;
}
