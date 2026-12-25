import { notFound } from 'next/navigation';
import { ALIVE } from '../../aliveTpl';
import AliveEditor from './AliveEditor';

export function generateStaticParams() { return Object.keys(ALIVE).map((id) => ({ id })); }
export function generateMetadata({ params }) {
  const t = ALIVE[params.id];
  return { title: t ? `${t.title} 릴스 만들기` : '릴스 만들기' };
}
export default function Page({ params }) {
  if (!ALIVE[params.id]) notFound();
  return <AliveEditor id={params.id} />;
}
