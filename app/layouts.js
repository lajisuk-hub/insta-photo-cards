// 여러 모양 카드(표지·흐린 사진·색 바탕·사진 액자·마무리 상자).
// 화면 미리보기(LayoutStage)와 저장 그림(drawLayout)이 이 숫자를 똑같이 쓴다.
import { W, H, photoBox } from './card';

const GREEN = '#34512a';
const GRAY = '#5a5650';

export const LAYOUTS = {
  // 사진 꽉 + 흰 굵은 고딕 제목
  cover: {
    photo: 'full', count: false, shade: true, tone: true,
    box: { x: 88, w: 904, top: 150, align: 'left' },
    blocks: [
      { k: 'head', font: 'PretendardB', size: 86, lh: 1.3, color: '#fff', shadow: true },
      { k: 'sub', font: 'PretendardB', size: 30, lh: 1.62, color: 'rgba(255,255,255,.96)', gap: 54, shadow: true },
    ],
  },
  // 사진 위에 하얀 막 + 초록 명조 제목
  wash: {
    photo: 'full', count: true, wash: 'rgba(245,242,235,.76)',
    box: { x: 80, w: 880, top: 170, align: 'left' },
    blocks: [
      { k: 'head', font: 'GowunB', size: 60, lh: 1.4, color: GREEN },
      { k: 'body', font: 'Pretendard', size: 34, lh: 1.72, color: GRAY, gap: 62 },
    ],
  },
  // 진초록 바탕 가운데 글
  solid: {
    photo: null, count: true, bg: '#384a2c',
    box: { x: 110, w: 860, center: 675, align: 'center' },
    blocks: [
      { k: 'head', font: 'GowunB', size: 76, lh: 1.32, color: '#ece3cf' },
      { k: 'sub', font: 'Pretendard', size: 36, lh: 1.75, color: '#fff', gap: 56 },
      { k: 'body', font: 'Pretendard', size: 29, lh: 1.8, color: 'rgba(255,255,255,.82)', gap: 40 },
    ],
  },
  // 베이지 바탕 + 글 + 아래 둥근 사진
  inset: {
    photo: 'frame', count: true, bg: '#f3efe8',
    frame: { x: 80, y: 672, w: 920, h: 598, r: 22 },
    box: { x: 80, w: 900, top: 138, align: 'left' },
    blocks: [
      { k: 'head', font: 'GowunB', size: 60, lh: 1.4, color: GREEN },
      { k: 'body', font: 'Pretendard', size: 33, lh: 1.72, color: GRAY, gap: 44 },
    ],
  },
  // 베이지 바탕 + 흰 상자 + 주황 단추
  cta: {
    photo: null, count: true, bg: '#e8dfd3',
    panel: { x: 110, y: 351, w: 860, h: 646, r: 34 },
    box: { x: 150, w: 780, center: 675, align: 'center' },
    blocks: [
      { k: 'head', font: 'GowunB', size: 54, lh: 1.38, color: GREEN },
      { k: 'body', font: 'Pretendard', size: 30, lh: 1.62, color: '#6a645c', gap: 36 },
      { k: 'button', font: 'PretendardB', size: 31, color: '#fff', gap: 58, pill: { h: 94, pad: 62, bg: '#b9623d' } },
    ],
  },
};

export const FONTS = ['PretendardB', 'Pretendard', 'GowunB'];

export function photoFrame(lay) {
  if (lay.photo === 'frame') return lay.frame;
  return { x: 0, y: 0, w: W, h: H };
}

// 띄어쓰기에서만 줄 바꿈(화면의 word-break:keep-all 과 같게)
function wrap(ctx, text, maxW) {
  const out = [];
  for (const para of String(text).split('\n')) {
    const words = para.split(' ');
    let line = '';
    for (const w of words) {
      const t = line ? line + ' ' + w : w;
      if (line && ctx.measureText(t).width > maxW) { out.push(line); line = w; }
      else line = t;
    }
    out.push(line);
  }
  return out;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
}

export function drawLayout(ctx, { layout, img, adj, card, index, total, tone = 0 }) {
  const lay = LAYOUTS[layout];
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = lay.bg || '#222';
  ctx.fillRect(0, 0, W, H);

  // 사진
  if (lay.photo && img) {
    const f = photoFrame(lay);
    const b = photoBox(img.naturalWidth || img.width, img.naturalHeight || img.height, adj, f);
    ctx.save();
    if (lay.photo === 'frame') { rr(ctx, f.x, f.y, f.w, f.h, f.r); ctx.clip(); }
    ctx.drawImage(img, b.x, b.y, b.w, b.h);
    ctx.restore();
  }
  if (tone > 0) {
    ctx.fillStyle = `rgba(15,20,10,${(tone * 0.55).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    const t2 = ctx.createLinearGradient(0, 0, 0, H);
    t2.addColorStop(0, `rgba(15,20,10,${tone.toFixed(3)})`);
    t2.addColorStop(0.6, `rgba(15,20,10,${(tone * 0.5).toFixed(3)})`);
    t2.addColorStop(0.85, 'rgba(15,20,10,0)');
    ctx.fillStyle = t2; ctx.fillRect(0, 0, W, H);
  }
  if (lay.shade) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(15,20,10,.5)');
    g.addColorStop(0.42, 'rgba(15,20,10,.2)');
    g.addColorStop(0.66, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (lay.wash) { ctx.fillStyle = lay.wash; ctx.fillRect(0, 0, W, H); }
  if (lay.panel) {
    const p = lay.panel;
    ctx.save();
    ctx.shadowColor = 'rgba(80,60,40,.12)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 12;
    ctx.fillStyle = '#fff'; rr(ctx, p.x, p.y, p.w, p.h, p.r); ctx.fill();
    ctx.restore();
  }

  // 쪽번호
  ctx.textBaseline = 'middle';
  if (lay.count) {
    const label = `${index}/${total}`;
    ctx.font = `30px Pretendard`;
    ctx.textAlign = 'left';
    const tw = ctx.measureText(label).width;
    const pw = tw + 56, ph = 60, px = W - 52 - pw, py = 52;
    ctx.fillStyle = 'rgba(40,40,40,.8)'; rr(ctx, px, py, pw, ph, ph / 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(label, px + 28, py + ph / 2 + 1);
  }

  // 글: 먼저 줄을 나눠 높이를 잰 다음 그린다
  const bx = lay.box;
  const items = [];
  let total_h = 0;
  for (const bl of lay.blocks) {
    const text = String(card[bl.k] || '').trim() ? card[bl.k] : '';
    if (!text) continue;
    const gap = items.length ? (bl.gap || 0) : 0;
    ctx.font = `${bl.size}px ${bl.font}`;
    if (bl.pill) {
      const w = ctx.measureText(text).width + bl.pill.pad * 2;
      items.push({ bl, gap, text, w, h: bl.pill.h });
      total_h += gap + bl.pill.h;
    } else {
      const lines = wrap(ctx, text, bx.w);
      const h = lines.length * bl.size * bl.lh;
      items.push({ bl, gap, lines, h });
      total_h += gap + h;
    }
  }
  let y = bx.center != null ? bx.center - total_h / 2 : bx.top;
  const cx = bx.align === 'center' ? bx.x + bx.w / 2 : bx.x;
  ctx.textAlign = bx.align === 'center' ? 'center' : 'left';
  for (const it of items) {
    const bl = it.bl;
    y += it.gap;
    ctx.font = `${bl.size}px ${bl.font}`;
    if (bl.pill) {
      const px = bx.align === 'center' ? cx - it.w / 2 : bx.x;
      ctx.fillStyle = bl.pill.bg; rr(ctx, px, y, it.w, it.h, it.h / 2); ctx.fill();
      ctx.fillStyle = bl.color;
      ctx.fillText(it.text, bx.align === 'center' ? cx : px + bl.pill.pad, y + it.h / 2 + 1);
      y += it.h;
      continue;
    }
    ctx.save();
    if (bl.shadow) { ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 2; }
    ctx.fillStyle = bl.color;
    for (const ln of it.lines) {
      ctx.fillText(ln, cx, y + (bl.size * bl.lh) / 2);
      y += bl.size * bl.lh;
    }
    ctx.restore();
  }
  ctx.textAlign = 'left';
}
