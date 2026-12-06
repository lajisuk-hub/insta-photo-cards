import { TEMPLATES } from './templates';

export default function Home() {
  return (
    <main className="wrap">
      <header className="top">
        <h1>내 사진으로 인스타 카드 만들기</h1>
        <p className="lead">만들어 둔 카드를 골라, 카드마다 내 사진을 넣거나 그대로 두고 한 번에 저장하세요.</p>
      </header>
      {Object.values(TEMPLATES).map((t) => (
        <a key={t.id} href={`/t/${t.id}`} className="tpl">
          <img src={`/t/${t.id}/${t.slides[0].photo}`} alt="" />
          <div>
            <b>{t.title}</b>
            <span>{t.desc}</span>
            <em>카드 {t.slides.length}장 · 만들러 가기 →</em>
          </div>
        </a>
      ))}
    </main>
  );
}
