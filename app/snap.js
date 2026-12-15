// 「사진기·폴라로이드 게시물」 틀. 새 틀 = 여기에 하나 더 + public/s/<id>/ 사진
// 숫자는 모두 카드(1080×1350) 기준. slots = 사진 자리(바꿀 수 있음), texts = 눌러서 고치는 글.
// slot.kind: polaroid(흰 테두리+손글씨) / camera(사진기 그림의 화면·렌즈 속) / film(필름 칸) / full(카드 전체)
const INK = '#3a2d24', RUST = '#b4502c', CREAM = '#f4ecde';
const pre = (o = {}) => ({ k: 'pre', font: 'PretendardB', size: 36, lh: 1.45, color: RUST, x: 90, w: 900, y: 96, ...o });
const head = (o = {}) => ({ k: 'head', font: 'GowunB', size: 74, lh: 1.32, color: INK, x: 60, w: 960, gap: 18, ...o });
const sub = (o = {}) => ({ k: 'sub', font: 'GowunB', size: 46, lh: 1.5, color: INK, x: 90, w: 900, gap: 24, ...o });

export const SNAPS = {
  'photo-story': {
    id: 'photo-story',
    ver: 3,
    title: '이 사진은 어떤 사진일까요?',
    desc: '사진기·폴라로이드·필름 모양에 내 사진을 쏙! 어린이집 사진에 담긴 마음을 전하는 게시물 9장',
    nameDef: '00어린이집',
    caption: [
      "이 사진은 어떤 사진일까요? 📷",
      "",
      "어린이집에서는 부모님께 전해 드리기 위한 사진보다",
      "놀이의 흐름과 아이들을 관찰하기 위한 사진을 찍습니다.",
      "",
      "✔ 꼭 남겨야 할 과정이 담긴 사진",
      "✔ 다음 기록에 도움이 되는 사진",
      "✔ 놀이가 확장되는 순간이 담긴 사진",
      "",
      "뒷모습이어도,",
      "조금 흔들렸어도",
      "그 안에는 아이가 몰입한 시간이 담겨 있습니다.",
      "",
      "오늘 받은 사진을 보면서 '잘 나왔네!' 보다",
      "어떤 의미가 담겼을까?",
      "선생님이 어떤 마음으로 담았을까?",
      "라고 생각해 보면 어떨까요?",
      "",
      "그러면, 이 사진에는 어떤 마음이 담겼을까요?",
      "댓글로 들려주세요 💬",
      "",
      "#00어린이집 #어린이집 #어린이집일상 #놀이기록 #영유아관찰 #놀이중심 #어린이집사진",
    ].join('\n'),
    pages: [
      {
        bg: CREAM, prop: 'instant',
        slots: [{ kind: 'polaroid', photo: '01-mystery.jpg', x: 335, y: 895, w: 410, h: 380, rot: 0, pad: 24, foot: 44, eject: true }],
        texts: [pre({ y: 62 }), head({ size: 88 })],
        pre: '00어린이집 사진 이야기', head: '이 사진은\n어떤 사진일까요?',
      },
      {
        bg: '#1d1612', deco: 'finder',
        slots: [{ kind: 'full', photo: '02-observe.jpg', x: 0, y: 0, w: 1080, h: 884, adj: { zoom: 1, ox: 0, oy: -98 } }],
        texts: [pre({ y: 868, color: '#ffe2b8', size: 40, shadow: true }), head({ color: '#fff', size: 70, shadow: true })],
        pre: '어린이집에서는\n부모님 전달용이 아닌', head: '놀이 흐름과\n아이들의 관찰을 위한\n사진을 찍습니다',
      },
      {
        bg: '#e9dfd0', deco: 'tape',
        slots: [{ kind: 'polaroid', photo: '03-portrait.jpg', x: 225, y: 470, w: 630, h: 610, rot: -3, pad: 38, foot: 130, cap: 'c0' }],
        texts: [pre({ y: 92 }), head({ size: 70 })],
        pre: '가끔', head: '아이들의 완성도 높은 사진을\n요구하기도 하지만', c0: '“여기 보고, 하나 둘 셋!”',
      },
      {
        bg: CREAM, prop: 'lens',
        slots: [{ kind: 'camera', round: true, photo: '04-hands.jpg', x: 244, y: 688, w: 592, h: 602 }],
        texts: [pre({ y: 74 }), head({ size: 72 })],
        pre: '어린이집에서는', head: '인물사진보다\n의미를 담는 사진을\n중요하게 생각합니다',
      },
      {
        bg: '#dcb877', deco: 'film',
        slots: [0, 1, 2].map((i) => ({ kind: 'film', photo: ['05a-start.jpg', '05b-build.jpg', '05c-fall.jpg'][i], x: 24 + i * 350, y: 560, w: 332, h: 420, rot: 0 })),
        texts: [pre({ y: 130, color: '#8f3d1d' }), head({ size: 82 }), sub({ y: 1130, size: 50 })],
        pre: '사진으로 남기는 기록 ①', head: '꼭 남겨야 할\n과정이 담긴 사진', sub: '쏟고, 쌓고, 와르르!',
      },
      {
        bg: '#dfe2d0', deco: 'tape',
        slots: [
          { kind: 'polaroid', photo: '06a-box.jpg', x: 72, y: 430, w: 450, h: 430, rot: -5, pad: 28, foot: 100, cap: 'c0' },
          { kind: 'polaroid', photo: '06b-house.jpg', x: 545, y: 745, w: 450, h: 430, rot: 4, pad: 28, foot: 100, cap: 'c1' },
        ],
        texts: [pre({ y: 92 }), head({ size: 72 })],
        pre: '사진으로 남기는 기록 ②', head: '다음 기록에\n도움이 되는 사진', c0: '상자 하나로 시작!', c1: '우리 집이 됐어요',
      },
      {
        bg: CREAM, deco: 'string',
        slots: [
          { kind: 'polaroid', photo: '07a-tunnel.jpg', x: 52, y: 510, w: 290, h: 330, rot: -3, pad: 20, foot: 78, cap: 'c0' },
          { kind: 'polaroid', photo: '07b-train.jpg', x: 395, y: 560, w: 290, h: 330, rot: 1.5, pad: 20, foot: 78, cap: 'c1' },
          { kind: 'polaroid', photo: '07c-light.jpg', x: 738, y: 510, w: 290, h: 330, rot: 3.5, pad: 20, foot: 78, cap: 'c2' },
        ],
        texts: [pre({ y: 92 }), head({ size: 78 }), sub({ y: 1080, size: 50 })],
        pre: '사진으로 남기는 기록 ③', head: '놀이가 확장되는\n순간이 담긴 사진', sub: '이런 사진들이\n주된 사진 기록으로 남습니다',
        c0: '터널이 되고', c1: '기차가 되고', c2: '별빛 집이 되고',
      },
      {
        bg: '#e6d9c6', prop: 'back',
        slots: [{ kind: 'camera', photo: '08-sharing.jpg', x: 120, y: 648, w: 708, h: 519 }],
        texts: [pre({ y: 110, size: 42 }), head({ size: 78 })],
        pre: '아이들의 사진을 바라볼 때', head: '어떤 마음이 담겼을까\n꼭 함께 생각해 주세요',
      },
      {
        bg: CREAM, deco: 'tape',
        slots: [{ kind: 'polaroid', same: [0, 0], photo: '01-mystery.jpg', x: 205, y: 400, w: 670, h: 620, rot: 2, pad: 40, foot: 140, cap: 'c0' }],
        texts: [head({ y: 92, size: 78 }), pre({ k: 'pre', y: 1258, size: 32 })],
        pre: '00어린이집', head: '그러면 이 사진은\n어떤 마음이 담겼을까요?', c0: '댓글로 들려주세요',
      },
    ],
  },
};

export const TEXT_KEYS = ['pre', 'head', 'sub', 'c0', 'c1', 'c2'];
export function withName(s, name) {
  const n = (name || '').trim() || '00어린이집';
  return String(s || '').replace(/#00어린이집/g, '#' + n.replace(/[\s#]+/g, '')).replace(/00어린이집/g, n);
}
