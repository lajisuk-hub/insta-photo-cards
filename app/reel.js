// 릴스 한 장면(한 순간)을 그리는 함수. 화면 미리보기와 영상 만들기가 똑같이 쓴다.
import { drawCalendar } from './calReel';

export const RW = 1080;
export const RH = 1920;
export const FPS = 30;
const XF = 0.5;          // 장면이 바뀔 때 겹쳐 사라지는 시간(초)
const END_FADE = 1.0;    // 끝날 때 하얗게 사라지는 시간
export const R = {
  center: 900,                                   // 글 덩어리 가운데 높이
  small: { font: 'GowunB', size: 46, spacing: 5, color: 'rgba(255,255,255,.92)' },
  big: { font: 'GowunB', size: 96, min: 60, lh: 1.42, color: '#fff' },
  gap: 30,
  maxW: 960,
  name: { font: 'GowunB', size: 36, y: 1580, color: 'rgba(255,255,255,.88)' },
};

export function totalDur(scenes) {
  return scenes.reduce((a, s) => a + s.dur, 0);
}
export function sceneStarts(scenes) {
  const out = [];
  let t = 0;
  for (const s of scenes) { out.push(t); t += s.dur; }
  return out;
}

const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// 사진·영상을 세로 화면에 꽉 차게 (zoom/ox/oy 로 위치 조절, kb = 천천히 확대되는 정도)
function drawCover(ctx, src, nw, nh, adj = {}, kb = 1) {
  const zoom = (adj.zoom || 1) * kb;
  const s = Math.max(RW / nw, RH / nh) * zoom;
  const w = nw * s, h = nh * s;
  const maxX = (w - RW) / 2, maxY = (h - RH) / 2;
  const ox = clamp((adj.ox || 0) * kb, -maxX, maxX);
  const oy = clamp((adj.oy || 0) * kb, -maxY, maxY);
  ctx.drawImage(src, (RW - w) / 2 + ox, (RH - h) / 2 + oy, w, h);
}

// 띄어쓰기에서만 줄 바꿈
function wrap(ctx, text, maxW) {
  const out = [];
  for (const para of String(text || '').split('\n')) {
    const words = para.split(' ');
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (line && ctx.measureText(test).width > maxW) { out.push(line); line = w; } else line = test;
    }
    out.push(line);
  }
  return out;
}

function setSpacing(ctx, px) {
  if ('letterSpacing' in ctx) ctx.letterSpacing = px + 'px';
}

// 글 덩어리 크기 계산 (큰 글이 너무 길면 글씨를 줄인다)
export function layoutText(ctx, small, big) {
  ctx.save();
  let size = R.big.size;
  let lines;
  for (;;) {
    ctx.font = `${size}px ${R.big.font}`;
    lines = String(big || '').trim() ? wrap(ctx, big, R.maxW) : [];
    if (size <= R.big.min || (lines.length <= 3 && lines.every((l) => ctx.measureText(l).width <= R.maxW))) break;
    size -= 4;
  }
  // 작은 글이 길면 한 줄에 들어가게 글씨를 줄인다
  const hasSmall = !!String(small || '').trim();
  let smallSize = R.small.size;
  if (hasSmall) {
    setSpacing(ctx, R.small.spacing);
    for (;;) {
      ctx.font = `${smallSize}px ${R.small.font}`;
      if (smallSize <= 30 || ctx.measureText(String(small).trim()).width <= R.maxW) break;
      smallSize -= 2;
    }
    setSpacing(ctx, 0);
  }
  ctx.restore();
  const smallH = hasSmall ? smallSize * 1.3 : 0;
  const bigH = lines.length * size * R.big.lh;
  const h = smallH + (hasSmall && lines.length ? R.gap : 0) + bigH;
  return { size, lines, hasSmall, smallSize, smallH, bigH, h, top: R.center - h / 2 };
}

// ── 글이 한 줄씩 올라오는 방식 (장면에 rise: true) ─────────────────
// small(위 작은 글) → big(제목) → body(본문, 여러 줄) → foot(맨 아래 작은 글: 연구 출처 등)
export const RISE = {
  center: 860, maxW: 900, maxH: 1180,
  small: { size: 42, lh: 1.5, color: '#ffe2a8' },
  big: { size: 88, min: 60, lh: 1.36, color: '#fff' },
  body: { size: 54, lh: 1.62, color: '#fff' },
  foot: { size: 31, lh: 1.5, color: 'rgba(255,255,255,.82)' },
  gapSmall: 22, gapBody: 54, gapFoot: 48,
  first: 0.3, step: 0.8, move: 0.75, dy: 110, hold: 2.6, // 한 줄이 올라오는 간격·시간·거리, 다 올라온 뒤 읽는 시간
};
export function layoutRise(ctx, sc) {
  const F = (px) => `${px}px GowunB`;
  const has = (x) => !!String(x || '').trim();
  const make = (k) => {
    const rows = [];
    let h = 0;
    const add = (text, kind, size, lh, color, gap) => {
      if (!has(text)) return;
      if (h) h += gap;
      ctx.font = F(size);
      for (const l of wrap(ctx, String(text).trim(), RISE.maxW)) {
        if (l.trim()) rows.push({ text: l, kind, size, color, y: h + (size * lh) / 2 });
        h += size * lh;
      }
    };
    let bs = RISE.big.size * k;
    ctx.font = F(bs);
    while (bs > RISE.big.min * k && String(sc.big || '').split('\n').some((l) => ctx.measureText(l).width > RISE.maxW)) { bs -= 3; ctx.font = F(bs); }
    add(sc.small, 'small', RISE.small.size * k, RISE.small.lh, RISE.small.color, 0);
    add(sc.big, 'big', bs, RISE.big.lh, RISE.big.color, RISE.gapSmall * k);
    add(sc.body, 'body', RISE.body.size * k, RISE.body.lh, RISE.body.color, RISE.gapBody * k);
    add(sc.foot, 'foot', RISE.foot.size * k, RISE.foot.lh, RISE.foot.color, RISE.gapFoot * k);
    return { rows, h };
  };
  ctx.save();
  let k = 1, r = make(k);
  while (r.h > RISE.maxH && k > 0.5) { k -= 0.04; r = make(k); } // 글이 길면 전체를 조금씩 줄인다
  ctx.restore();
  return { ...r, top: RISE.center - r.h / 2 };
}
// 글 속의 「00어린이집」은 적어 넣은 원 이름으로 바꿔 보여 준다
const NAME_TOKEN = '00어린이집';
const withName = (text, name) => (String(name || '').trim() ? String(text || '').split(NAME_TOKEN).join(String(name).trim()) : text);
function drawRise(ctx, sc0, u, still, name) {
  const sc = { ...sc0, small: withName(sc0.small, name), big: withName(sc0.big, name), body: withName(sc0.body, name), foot: withName(sc0.foot, name) };
  const lay = layoutRise(ctx, sc);
  const n = lay.rows.length;
  if (!n) return;
  const step = n > 1 ? Math.min(RISE.step, Math.max(0.15, (sc.dur - RISE.hold - RISE.first - RISE.move) / (n - 1))) : 0;
  const out = still ? 0 : ease((u - (sc.dur - 0.5)) / 0.45); // 장면 끝: 글 전체가 위로 올라가며 사라짐
  // 어두운 막은 장면이 바뀌어도 그대로 둔다(밝기가 튀면 영상이 거칠어짐)
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, 0, RH);
  g.addColorStop(0, 'rgba(22,16,11,.28)');
  g.addColorStop(0.22, 'rgba(22,16,11,.64)');
  g.addColorStop(0.7, 'rgba(22,16,11,.64)');
  g.addColorStop(1, 'rgba(22,16,11,.30)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, RW, RH);
  ctx.restore();
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,.5)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 2;
  lay.rows.forEach((r, i) => {
    const a = still ? 1 : ease((u - RISE.first - step * i) / RISE.move);
    if (a <= 0) return;
    ctx.globalAlpha = a * (1 - out);
    ctx.font = `${r.size}px GowunB`;
    ctx.fillStyle = r.color;
    ctx.fillText(r.text, RW / 2, lay.top + r.y + RISE.dy * (1 - a) - 70 * out);
  });
  ctx.restore();
}

/**
 * t 초의 화면을 그린다.
 * media(i, localT) → { src, w, h, adj, photo } 또는 null (장면 i 의 그림)
 */
export function drawFrame(ctx, { scenes, name, t, media, still }) {
  if (scenes[0]?.cal) { drawCalendar(ctx, { scenes, name, t, media, still }); return; }
  const starts = sceneStarts(scenes);
  const total = totalDur(scenes);
  let i = scenes.length - 1;
  for (let k = 0; k < scenes.length; k++) if (t < starts[k] + scenes[k].dur) { i = k; break; }
  const u = t - starts[i];
  const sc = scenes[i];

  ctx.fillStyle = '#1d1a17';
  ctx.fillRect(0, 0, RW, RH);

  const paint = (k, lt, alpha) => {
    const m = media(k, lt);
    if (!m || !m.src) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    // 사진은 천천히 확대(짝수 장면) 또는 축소(홀수 장면)
    const p = clamp(lt / scenes[k].dur, 0, 1);
    const kb = m.photo ? (k % 2 === 0 ? 1 + 0.08 * p : 1.08 - 0.08 * p) : 1;
    drawCover(ctx, m.src, m.w, m.h, m.adj, kb);
    ctx.restore();
  };
  paint(i, u, 1);
  if (!still && i < scenes.length - 1 && u > sc.dur - XF) {
    paint(i + 1, u - sc.dur, ease((u - (sc.dur - XF)) / XF));
  }

  // 글 (작은 글 먼저, 큰 글이 뒤따라 나타나고 장면 끝에 사라짐)
  if (sc.rise) drawRise(ctx, sc, u, still, name);
  const lay = sc.rise ? layoutText(ctx, '', '') : layoutText(ctx, sc.small, sc.big);
  const out = still ? 1 : 1 - ease((u - (sc.dur - 0.5)) / 0.4);
  const aS = still ? 1 : ease((u - 0.25) / 0.6) * out;
  const aB = still ? 1 : ease((u - (lay.hasSmall ? 0.75 : 0.3)) / 0.6) * out;
  const band = Math.max(lay.hasSmall ? aS : 0, aB);

  if (band > 0 && lay.h > 0) {
    const mid = lay.top + lay.h / 2;
    const half = lay.h / 2 + 150;
    const g = ctx.createLinearGradient(0, mid - half, 0, mid + half);
    g.addColorStop(0, 'rgba(25,18,12,0)');
    g.addColorStop(0.3, 'rgba(25,18,12,.42)');
    g.addColorStop(0.7, 'rgba(25,18,12,.42)');
    g.addColorStop(1, 'rgba(25,18,12,0)');
    ctx.save();
    ctx.globalAlpha = band;
    ctx.fillStyle = g;
    ctx.fillRect(0, mid - half, RW, half * 2);
    ctx.restore();
  }

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,.45)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 2;
  let y = lay.top;
  if (lay.hasSmall) {
    ctx.globalAlpha = aS;
    ctx.font = `${lay.smallSize}px ${R.small.font}`;
    setSpacing(ctx, R.small.spacing);
    ctx.fillStyle = R.small.color;
    ctx.fillText(String(sc.small).trim(), RW / 2 + R.small.spacing / 2, y + lay.smallH / 2 + 8 * (1 - aS));
    setSpacing(ctx, 0);
    y += lay.smallH + (lay.lines.length ? R.gap : 0);
  }
  ctx.globalAlpha = aB;
  ctx.font = `${lay.size}px ${R.big.font}`;
  ctx.fillStyle = R.big.color;
  const lh = lay.size * R.big.lh;
  lay.lines.forEach((l, n) => ctx.fillText(l, RW / 2, y + lh * n + lh / 2 + 12 * (1 - aB)));
  ctx.restore();

  // 맨 아래 어린이집 이름 (처음부터 끝까지)
  if (String(name || '').trim()) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${R.name.size}px ${R.name.font}`;
    setSpacing(ctx, 3);
    ctx.shadowColor = 'rgba(0,0,0,.5)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = R.name.color;
    ctx.fillText(String(name).trim(), RW / 2, R.name.y);
    setSpacing(ctx, 0);
    ctx.restore();
  }

  // 끝: 따뜻한 흰빛으로 천천히 사라짐
  if (!still && t > total - END_FADE) {
    ctx.save();
    ctx.globalAlpha = ease((t - (total - END_FADE)) / END_FADE) * 0.92;
    ctx.fillStyle = '#f6efe6';
    ctx.fillRect(0, 0, RW, RH);
    ctx.restore();
  }
}
