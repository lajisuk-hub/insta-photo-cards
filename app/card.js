// 카드 한 장의 모양(화면 미리보기와 저장 그림이 똑같이 쓰는 숫자들)
export const W = 1080;
export const H = 1350;
export const FONT = 'Suseong';
export const L = {
  left: 100, width: 880, top: 118,
  brand: { size: 30, lh: 1.45 },
  headGap: 80,
  head: { size: 96, small: 80, lh: 1.42 },
  bodyGap: 44,
  body: { size: 36, lh: 1.75, width: 820 },
};

export function headSize(head) {
  const longest = Math.max(0, ...String(head || '').split('\n').map((s) => s.length));
  return longest <= 9 ? L.head.size : L.head.small;
}

// 사진을 카드에 꽉 차게 놓을 크기와 위치 (zoom 1 = 딱 맞게, ox/oy = 가운데에서 옮긴 거리)
export function photoBox(nw, nh, adj = {}) {
  const zoom = adj.zoom || 1;
  const s = Math.max(W / nw, H / nh) * zoom;
  const w = nw * s, h = nh * s;
  const maxX = (w - W) / 2, maxY = (h - H) / 2;
  const ox = Math.max(-maxX, Math.min(maxX, adj.ox || 0));
  const oy = Math.max(-maxY, Math.min(maxY, adj.oy || 0));
  return { x: (W - w) / 2 + ox, y: (H - h) / 2 + oy, w, h, ox, oy };
}

// 띄어쓰기에서만 줄을 바꾼다(화면의 word-break:keep-all 과 같게)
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

function lines(ctx, text, size, lh, maxW, y) {
  ctx.font = `${size}px ${FONT}`;
  for (const ln of wrap(ctx, text, maxW)) {
    ctx.fillText(ln, L.left, y + (size * lh) / 2);
    y += size * lh;
  }
  return y;
}

export function drawCard(ctx, { img, adj, brand, head, body, index, total }) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#222';
  ctx.fillRect(0, 0, W, H);
  if (img) {
    const b = photoBox(img.naturalWidth || img.width, img.naturalHeight || img.height, adj);
    ctx.drawImage(img, b.x, b.y, b.w, b.h);
  }
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(20,15,10,.45)');
  g.addColorStop(0.45, 'rgba(20,15,10,.18)');
  g.addColorStop(0.7, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // 오른쪽 위 쪽번호
  const label = `${index}/${total}`;
  ctx.font = `30px ${FONT}`;
  const tw = ctx.measureText(label).width;
  const pw = tw + 56, ph = 30 + 24 + 6, px = W - 52 - pw, py = 52;
  ctx.fillStyle = 'rgba(30,30,30,.72)';
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(px, py, pw, ph, ph / 2); else ctx.rect(px, py, pw, ph);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, px + 28, py + ph / 2 + 1);

  // 글씨
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.35)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'middle';
  let y = L.top;
  y = lines(ctx, brand, L.brand.size, L.brand.lh, L.width, y);
  y += L.headGap;
  y = lines(ctx, head, headSize(head), L.head.lh, L.width, y);
  if (String(body || '').trim()) {
    y += L.bodyGap;
    lines(ctx, body, L.body.size, L.body.lh, L.body.width, y);
  }
  ctx.restore();
}
