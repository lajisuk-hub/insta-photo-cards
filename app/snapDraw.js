// 사진기·폴라로이드 게시물 그리기. 화면 미리보기(글만 빼고)와 저장 그림이 이 함수를 같이 쓴다.
import { W, H, photoBox } from './card';
import { withName } from './snap';

export const CAP_FONT = 'pen-nanumpen';
export const SNAP_FONTS = ['PretendardB', 'Pretendard', 'GowunB', CAP_FONT];
// 사진기 그림: 화면·렌즈 자리는 뚫려 있어 사진이 뒤에 깔린다 (x,y,w = 카드에서 놓일 자리)
export const PROPS = {
  instant: { src: '/s/props/instant.webp', x: 240, y: 372, w: 600 },
  lens: { src: '/s/props/lens.webp', x: -162, y: 458, w: 1400 },
  back: { src: '/s/props/back.webp', x: 20, y: 540, w: 1040 },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
}
function shadow(ctx, a, blur, y) { ctx.shadowColor = `rgba(60,40,25,${a})`; ctx.shadowBlur = blur; ctx.shadowOffsetY = y; }

// 사진 자리 가운데를 기준으로 돌려서 그리기
function turned(ctx, s, fn) {
  ctx.save();
  ctx.translate(s.x + s.w / 2, s.y + s.h / 2);
  ctx.rotate(((s.rot || 0) * Math.PI) / 180);
  ctx.translate(-s.w / 2, -s.h / 2);
  fn();
  ctx.restore();
}
function photo(ctx, s, img, adj, r = 0) {
  ctx.save();
  if (s.round) { ctx.beginPath(); ctx.arc(s.w / 2, s.h / 2, s.w / 2, 0, Math.PI * 2); } else rr(ctx, 0, 0, s.w, s.h, r);
  ctx.clip();
  ctx.fillStyle = '#cfc4b4'; ctx.fillRect(0, 0, s.w, s.h);
  if (img) {
    const b = photoBox(img.naturalWidth || img.width, img.naturalHeight || img.height, adj, { x: 0, y: 0, w: s.w, h: s.h });
    ctx.drawImage(img, b.x, b.y, b.w, b.h);
  }
  ctx.restore();
}
function polaroid(ctx, s, img, adj) {
  const p = s.pad, fw = s.w + p * 2, fh = s.h + p + s.foot;
  ctx.save();
  if (!s.eject) shadow(ctx, 0.28, 34, 16);
  ctx.fillStyle = '#fffdf8'; rr(ctx, -p, -p, fw, fh, 6); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(90,70,50,.14)'; ctx.lineWidth = 1.5; rr(ctx, -p, -p, fw, fh, 6); ctx.stroke();
  photo(ctx, s, img, adj, 2);
  ctx.strokeStyle = 'rgba(40,30,20,.16)'; ctx.lineWidth = 2; ctx.strokeRect(0, 0, s.w, s.h);
}
function tape(ctx, cx, cy, deg, color) {
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate((deg * Math.PI) / 180);
  shadow(ctx, 0.12, 8, 3);
  ctx.fillStyle = color; ctx.beginPath();
  const w = 170, h = 50, n = 6;
  ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w / 2, -h / 2);
  for (let i = 1; i <= n; i++) ctx.lineTo(w / 2 - (i % 2 ? 7 : 0), -h / 2 + (h * i) / n);
  ctx.lineTo(-w / 2, h / 2);
  for (let i = n - 1; i >= 0; i--) ctx.lineTo(-w / 2 + (i % 2 ? 7 : 0), -h / 2 + (h * i) / n);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}
const STR = (x) => 428 + 62 * (1 - ((x - 540) / 540) ** 2);
function pin(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  shadow(ctx, 0.3, 8, 4);
  ctx.fillStyle = '#c99d66'; rr(ctx, -12, -34, 24, 86, 6); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = 'rgba(95,62,30,.4)'; ctx.fillRect(-1.5, -34, 3, 86);
  ctx.fillStyle = '#8d8780'; ctx.fillRect(-14, 0, 28, 7);
  ctx.restore();
}

function finder(ctx) {
  const g = ctx.createLinearGradient(0, 740, 0, 882);
  g.addColorStop(0, 'rgba(20,14,10,0)'); g.addColorStop(1, '#1d1612');
  ctx.fillStyle = g; ctx.fillRect(0, 740, W, H - 740);
  const g2 = ctx.createLinearGradient(0, 0, 0, 200);
  g2.addColorStop(0, 'rgba(20,14,10,.5)'); g2.addColorStop(1, 'rgba(20,14,10,0)');
  ctx.fillStyle = g2; ctx.fillRect(0, 0, W, 200);
  ctx.save();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const m = 44, l = 92;
  for (const [x, y, a, b] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(x, y + b * l); ctx.lineTo(x, y); ctx.lineTo(x + a * l, y); ctx.stroke();
  }
  // 초점 네모
  ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 5;
  const fx = 370, fy = 520, fw = 340, fh = 230, c = 52;
  for (const [x, y, a, b] of [[fx, fy, 1, 1], [fx + fw, fy, -1, 1], [fx, fy + fh, 1, -1], [fx + fw, fy + fh, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(x, y + b * c); ctx.lineTo(x, y); ctx.lineTo(x + a * c, y); ctx.stroke();
  }
  // 빨간 점 · 건전지
  ctx.fillStyle = '#ff4b3a'; ctx.beginPath(); ctx.arc(98, 104, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.font = '34px PretendardB'; ctx.fillText('REC', 124, 106);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; rr(ctx, 906, 86, 70, 36, 7); ctx.stroke();
  ctx.fillRect(980, 97, 6, 14); for (let i = 0; i < 3; i++) ctx.fillRect(913 + i * 20, 93, 15, 22);
  ctx.restore();
}
function film(ctx) {
  const y = 478, h = 584;
  ctx.save();
  shadow(ctx, 0.4, 30, 14);
  ctx.fillStyle = '#1b1613'; ctx.fillRect(-40, y, W + 80, h);
  ctx.restore();
  ctx.fillStyle = '#efe3cd';
  for (let x = 14; x < W; x += 60) { rr(ctx, x, y + 20, 34, 42, 7); ctx.fill(); rr(ctx, x, y + h - 62, 34, 42, 7); ctx.fill(); }
}

export function groups(pg) {
  const out = [];
  for (const t of pg.texts) { if (t.y != null) out.push({ y: t.y, items: [] }); out[out.length - 1].items.push(t); }
  return out;
}
function wrap(ctx, text, maxW) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const w of para.split(' ')) {
      const t = line ? line + ' ' + w : w;
      if (line && ctx.measureText(t).width > maxW) { out.push(line); line = w; } else line = t;
    }
    out.push(line);
  }
  return out;
}

// capSize: 손글씨 크기(작은 폴라로이드는 작게)
export const capSize = (s) => (s.w > 560 ? 80 : s.w > 400 ? 62 : 52);

export function drawSnap(ctx, { pg, card, imgs, props, name, text = true }) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = pg.bg; ctx.fillRect(0, 0, W, H);
  if (pg.deco !== 'finder') {
    const g = ctx.createRadialGradient(W / 2, H * 0.45, 300, W / 2, H / 2, 950);
    g.addColorStop(0, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(120,85,50,.14)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (pg.deco === 'film') film(ctx);
  if (pg.deco === 'string') {
    ctx.strokeStyle = '#8a6a48'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-10, STR(-10));
    for (let x = 0; x <= W + 10; x += 10) ctx.lineTo(x, STR(x)); ctx.stroke();
  }
  const prop = pg.prop && { ...PROPS[pg.prop], img: props[pg.prop] };
  const drawProp = () => {
    if (!prop?.img) return;
    const ph = (prop.w * prop.img.naturalHeight) / prop.img.naturalWidth;
    ctx.save(); shadow(ctx, 0.3, 40, 22); ctx.drawImage(prop.img, prop.x, prop.y, prop.w, ph); ctx.restore();
  };
  if (pg.prop === 'instant') drawProp();

  pg.slots.forEach((s, j) => {
    const img = imgs[j], adj = card.photos[j].adj;
    if (s.kind === 'polaroid') {
      if (s.eject) {
        // 사진기 아래 틈에서 사진이 나오는 모양
        const top = s.y - s.pad, x = s.x - s.pad, w = s.w + s.pad * 2, h = s.h + s.pad + s.foot;
        ctx.save(); shadow(ctx, 0.32, 26, 14); ctx.fillStyle = '#fffdf8'; ctx.fillRect(x, top + 30, w, h - 30); ctx.restore();
        turned(ctx, s, () => polaroid(ctx, s, img, adj));
        const g = ctx.createLinearGradient(0, top, 0, top + 46);
        g.addColorStop(0, 'rgba(30,18,10,.6)'); g.addColorStop(1, 'rgba(30,18,10,0)');
        ctx.fillStyle = g; ctx.fillRect(x, top, w, 46);
      } else turned(ctx, s, () => polaroid(ctx, s, img, adj));
    } else turned(ctx, s, () => photo(ctx, s, img, adj, s.kind === 'film' ? 8 : 0));
    if (pg.deco === 'tape') {
      const a = ((s.rot || 0) * Math.PI) / 180, d = s.h / 2 + s.pad;
      tape(ctx, s.x + s.w / 2 + Math.sin(a) * d, s.y + s.h / 2 - Math.cos(a) * d, (s.rot || 0) + (j ? 4 : -4), j ? 'rgba(214,150,120,.78)' : 'rgba(222,184,112,.78)');
    }
    if (pg.deco === 'string') { const x = s.x + s.w / 2; pin(ctx, x, STR(x)); }
  });

  if (prop && pg.prop !== 'instant') {
    drawProp(); // 사진을 먼저 깔고 사진기를 덮는다
    // 유리에 비친 빛
    const s = pg.slots[0];
    turned(ctx, s, () => {
      ctx.save();
      if (s.round) { ctx.beginPath(); ctx.arc(s.w / 2, s.h / 2, s.w / 2, 0, 7); } else rr(ctx, 0, 0, s.w, s.h, 10);
      ctx.clip();
      const g = ctx.createLinearGradient(0, 0, s.w * 0.7, s.h);
      g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(0.32, 'rgba(255,255,255,.06)'); g.addColorStop(0.33, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, s.w, s.h);
      if (s.round) {
        const r = ctx.createRadialGradient(s.w / 2, s.h / 2, s.w * 0.38, s.w / 2, s.h / 2, s.w / 2);
        r.addColorStop(0, 'rgba(10,8,6,0)'); r.addColorStop(1, 'rgba(10,8,6,.5)');
        ctx.fillStyle = r; ctx.fillRect(0, 0, s.w, s.h);
      }
      ctx.restore();
    });
  }
  if (pg.deco === 'finder') finder(ctx);
  if (!text) return;

  // 글
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  for (const gr of groups(pg)) {
    let y = gr.y, first = true;
    for (const t of gr.items) {
      const v = withName(card[t.k], name);
      if (!v.trim()) continue;
      if (!first) y += t.gap || 0;
      first = false;
      ctx.font = `${t.size}px ${t.font}`; ctx.fillStyle = t.color;
      ctx.save();
      if (t.shadow) { ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 2; }
      for (const ln of wrap(ctx, v, t.w)) { ctx.fillText(ln, t.x + t.w / 2, y + (t.size * t.lh) / 2); y += t.size * t.lh; }
      ctx.restore();
    }
  }
  pg.slots.forEach((s) => {
    if (!s.cap || !String(card[s.cap] || '').trim()) return;
    turned(ctx, s, () => {
      ctx.font = `${capSize(s)}px ${CAP_FONT}`; ctx.fillStyle = '#4a3a2e';
      ctx.fillText(String(card[s.cap]).replace(/\n/g, ' '), s.w / 2, s.h + s.foot / 2);
    });
  });
  ctx.textAlign = 'left';
}
