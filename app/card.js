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
// frame = 사진이 들어갈 자리(기본은 카드 전체). x/y는 카드 기준 위치.
export function photoBox(nw, nh, adj = {}, frame = { x: 0, y: 0, w: W, h: H }) {
  const FW = frame.w, FH = frame.h;
  const zoom = adj.zoom || 1;
  const s = Math.max(FW / nw, FH / nh) * zoom;
  const w = nw * s, h = nh * s;
  const maxX = (w - FW) / 2, maxY = (h - FH) / 2;
  const ox = Math.max(-maxX, Math.min(maxX, adj.ox || 0));
  const oy = Math.max(-maxY, Math.min(maxY, adj.oy || 0));
  return { x: frame.x + (FW - w) / 2 + ox, y: frame.y + (FH - h) / 2 + oy, w, h, ox, oy };
}

// 내 사진 톤다운: 글씨가 놓이는 윗부분이 밝을수록 더 어둡게 (0 ~ 0.45)
const toneCache = new WeakMap();
export function photoTone(img, adj = {}) {
  if (!img) return 0;
  const k = `${adj.zoom || 1}|${Math.round(adj.ox || 0)}|${Math.round(adj.oy || 0)}`;
  const m = toneCache.get(img) || {};
  if (m[k] != null) return m[k];
  let v = 0.25;
  try {
    const sw = 54, sh = 68, c = document.createElement('canvas');
    c.width = sw; c.height = sh;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    const b = photoBox(img.naturalWidth || img.width, img.naturalHeight || img.height, adj);
    ctx.drawImage(img, (b.x * sw) / W, (b.y * sh) / H, (b.w * sw) / W, (b.h * sh) / H);
    const d = ctx.getImageData(0, 0, sw, Math.round(sh * 0.62)).data;
    let sum = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; n++; }
    const lum = sum / n / 255;               // 0(검정) ~ 1(흰색)
    v = Math.max(0.12, Math.min(0.45, 0.12 + (lum - 0.3) * 0.75));
  } catch {}
  m[k] = Math.round(v * 100) / 100;
  toneCache.set(img, m);
  return m[k];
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

export function drawCard(ctx, { img, adj, brand, head, body, index, total, tone = 0 }) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#222';
  ctx.fillRect(0, 0, W, H);
  if (img) {
    const b = photoBox(img.naturalWidth || img.width, img.naturalHeight || img.height, adj);
    ctx.drawImage(img, b.x, b.y, b.w, b.h);
  }
  if (tone > 0) {
    // 사진 전체를 살짝 + 글씨 있는 위쪽은 더
    ctx.fillStyle = `rgba(20,15,10,${(tone * 0.55).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    const t2 = ctx.createLinearGradient(0, 0, 0, H);
    t2.addColorStop(0, `rgba(20,15,10,${tone.toFixed(3)})`);
    t2.addColorStop(0.6, `rgba(20,15,10,${(tone * 0.5).toFixed(3)})`);
    t2.addColorStop(0.85, 'rgba(20,15,10,0)');
    ctx.fillStyle = t2;
    ctx.fillRect(0, 0, W, H);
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
