import { TEMPLATES } from './templates';
import { REELS } from './reels';
import { MOVING } from './moving';
import { SNAPS } from './snap';
import { STAMPED } from './stamped';

export default function Home() {
  return (
    <main className="wrap">
      <header className="top">
        <h1>내 사진으로 인스타 카드·릴스 만들기</h1>
        <p className="lead">만들어 둔 틀을 골라, 내 사진(릴스는 영상도)을 넣거나 그대로 두고 저장하세요.</p>
      </header>
      <a href="/meal" className="tpl">
        <img src="/meal/cute-cover.jpg" alt="" />
        <div>
          <i className="newTag snap">🍚 두 가지 디자인 중에 고르기</i>
          <b>어린이집 식단표 어떻게 관리될까요?</b>
          <span>사진과 글씨를 바꿔 부모님 안내 카드 만들기</span>
          <em>카드 12장 · 만들러 가기 →</em>
        </div>
      </a>
      {Object.values(STAMPED).map((t) => (
        <a key={t.id} href={`/v/${t.id}`} className="tpl reelTpl">
          <img src={t.cover} alt="" />
          <div>
            <i className="newTag stamp">🎥 완성 영상 + 우리 원 이름</i>
            <b>{t.title}</b>
            <span>{t.desc}</span>
            <em>이름 넣어 받기 →</em>
          </div>
        </a>
      ))}
      {Object.values(SNAPS).map((t) => (
        <a key={t.id} href={`/s/${t.id}`} className="tpl">
          <img src={`/s/${t.id}/cover.jpg`} alt="" />
          <div>
            <i className="newTag snap">📷 사진기·폴라로이드 게시물</i>
            <b>{t.title}</b>
            <span>{t.desc}</span>
            <em>카드 {t.pages.length}장 · 만들러 가기 →</em>
          </div>
        </a>
      ))}
      {Object.values(MOVING).map((t) => (
        <a key={t.id} href={`/p/${t.id}`} className="tpl postTpl">
          <img src={`/p/${t.id}/cover.jpg`} alt="" />
          <div>
            <i className="newTag post">✏️ 움직이는 손글씨 게시물</i>
            <b>{t.title}</b>
            <span>{t.desc}</span>
            <em>영상 {t.pages.length}개 · 만들러 가기 →</em>
          </div>
        </a>
      ))}
      {Object.values(REELS).map((t) => (
        <a key={t.id} href={`/r/${t.id}`} className="tpl reelTpl">
          <img src={`/r/${t.id}/${t.cover || t.scenes[0].photo}`} alt="" />
          <div>
            <i className="newTag">🎬 릴스 영상</i>
            <b>{t.title}</b>
            <span>{t.desc}</span>
            <em>내 사진·영상 넣어 만들기 →</em>
          </div>
        </a>
      ))}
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
