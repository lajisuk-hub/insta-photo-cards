// 릴스(세로 영상) 틀 목록. 새 틀은 여기에 하나 더 넣고 public/r/<id>/ 에 기본 사진을 둔다.
// 장면마다: dur(초), small(위 작은 글), big(가운데 큰 글, 줄바꿈은 \n), photo(기본 사진)
export const REELS = {
  'teacher-play': {
    id: 'teacher-play',
    ver: 1,
    title: '함께 노는 선생님 · 귤 놀이 릴스',
    desc: '선생님이 놀이에 빠지면 아이들이 모여들어요. 장면 9개, 약 36초 세로 영상',
    nameDef: '00어린이집',
    caption: [
      '오늘은 선생님이 먼저 귤 놀이에 푹 빠졌어요 🍊',
      '',
      '귤 주스 한 잔, 귤 케이크 한 조각.',
      '선생님이 신나게 놀기 시작하자',
      '아이들이 하나둘 곁으로 모여들었어요.',
      '',
      '놀이를 잘 가르치는 것보다 먼저,',
      '아이와 함께 즐거워하는 것.',
      '아이들이 신나게 노는 곳에는',
      '늘 함께 노는 선생님이 있어요 💛',
      '',
      '#00어린이집 #어린이집 #어린이집일상 #놀이중심 #귤놀이 #겨울놀이 #영아반 #함께노는선생님',
    ].join('\n'),
    scenes: [
      { dur: 4.4, small: '아이들의 놀이를 살리는 비밀', big: '함께 노는 선생님.', photo: '01-teacher-joy.jpg' },
      { dur: 3.8, small: '그런데 오늘은,', big: '선생님이 더 신났어요!', photo: '02-teacher-playing.jpg' },
      { dur: 3.6, small: '', big: '귤 주스 한 잔 나왔습니다~', photo: '03-juice.jpg' },
      { dur: 3.6, small: '', big: '귤 케이크도 완성!', photo: '04-cake.jpg' },
      { dur: 4.2, small: '선생님이 놀이에 빠지자,', big: '아이들이 하나둘 모여듭니다.', photo: '05-gathering.jpg' },
      { dur: 3.6, small: '', big: '"우와, 그거 뭐예요?"', photo: '06-curious.jpg' },
      { dur: 3.6, small: '', big: '"나도 해 볼래요!"', photo: '07-me-too.jpg' },
      { dur: 4.2, small: '잘 가르치는 것보다 먼저', big: '함께 즐거워하는 것.', photo: '08-together.jpg' },
      { dur: 5.0, small: '아이들이 신나게 노는 곳엔,', big: '늘 함께 노는\n선생님이 있어요.', photo: '09-ending.jpg' },
    ],
  },
};
