// 「완성 영상 + 우리 어린이집 이름」 틀: 다 만들어 둔 영상에 이름만 박아 저장
// 새 틀 = 여기 하나 더 + public/v/<id>/base.mp4·cover.jpg
export const SW = 1080, SH = 1920;

export const STAMPED = {
  simsimhae: {
    id: 'simsimhae',
    title: '아이의 「심심해」, 모두 뜻이 달라요',
    desc: '영화처럼 움직이는 릴스(2분). 우리 어린이집 이름만 적으면 영상 아래에 들어가요.',
    video: '/v/simsimhae/base.mp4',
    cover: '/v/simsimhae/cover.jpg',
    dur: 121.5,
    nameDef: '00어린이집',
    // 이름 자리: 자막 아래 검은 띠 (예전 「연구소」 글자 자리)
    nameY: 1676,
    nameSize: 40,
    caption: `아이가 "심심해~" 할 때,
뭘 해주지? 라고 생각하시나요?
혹은 "장난감 많잖아, 가서 놀아" 하고 계신가요? 🤔

아이의 '심심해'는 상황마다 뜻이 달라요.

① 친구들이 다른 놀이로 가 버렸을 때
→ "나 이제 뭐 해야 하지?"
라는 뜻으로 심심해 라고 말하기도 합니다

💬 "심심해? 선생님하고 이거 해 볼까?"
좋아하는 놀이로 이어 주세요.

② TV를 끄자마자
→ "더 보고 싶은데…" 라는 뜻으로 '심심해' 라고 말하기도 합니다
💬 "그래도 TV는 안 돼. 대신 엄마랑 숨바꼭질할까?"
다른 즐거움을 제안해 주세요.

③ 엄마가 바쁠 때
→ "엄마랑 놀고 싶어" 를 '심심해' 라고 짜증내며 표현 할 수 있습니다
그럴땐
💬 "이거 끝나야 놀 수 있어. 빨리 할게, 조금만 기다려 줘."
언제 놀 수 있는지 약속해 주세요.

아이들은 아직 마음을 나타낼 낱말이 많지 않아
여러 마음을 '심심해' 한마디에 담아요.
그 속뜻을 알아차리고 따뜻하게 답해 주는 것,
그게 어른의 몫이에요 😊

우리 아이는 또 어떤 '심심해'를 말하나요?
댓글로 나눠 주세요 💬

#00어린이집 #심심해 #아이마음읽기 #유아발달 #부모교육 #육아소통 #어린이집 #육아팁`,
  },
};

// 이름 그리기 (미리보기와 영상 저장이 같은 함수)
export function drawName(ctx, t, name) {
  const s = (name || '').trim();
  if (!s) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let size = t.nameSize;
  ctx.font = `${size}px PretendardB, sans-serif`;
  while (ctx.measureText(s).width > SW - 160 && size > 20) {
    size -= 2;
    ctx.font = `${size}px PretendardB, sans-serif`;
  }
  ctx.fillStyle = 'rgba(235,235,235,0.92)';
  ctx.fillText(s, SW / 2, t.nameY);
  ctx.restore();
}
