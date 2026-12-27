// 식단표 카드 그리기. 미리보기와 저장 그림이 같은 함수를 쓴다(1080×1350 기준).
import { CARDS } from './data';
export const W = 1080, H = 1350, N = CARDS.length;
const INK = { photo: '#2f2a24', cute: '#4a3a30' };
const SUB = { photo: '#4d463d', cute: '#6b584b' };
const CUTE = [['#ffe9a8', '#b45f06'], ['#cfeedd', '#1f7a55'], ['#ffdcc7', '#b8501c'], ['#cfe8fb', '#1f6799'], ['#ffd9e0', '#b33a58'], ['#e4dcfa', '#6547a8']];

const cache = {};
export function loadImg(src) {
  if (src.startsWith('data:')) return raw(src);
  return (cache[src] ||= raw(src).catch((e) => { delete cache[src]; throw e; }));
}
function raw(src) {
  return new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
}
// 글꼴이 다 온 뒤에 그려야 글씨체가 안 바뀐다
let fonts;
export function loadFonts() {
  return (fonts ||= Promise.all([['MealJua', '/fonts/jua.woff2'], ['MealG', '/fonts/ggm.woff2'], ['MealGB', '/fonts/ggb.woff2']].map(async ([n, u]) => {
    const f = new FontFace(n, `url(${u})`); await f.load(); document.fonts.add(f);
  })).catch((e) => { fonts = null; throw e; }));
}

function cover(c, im, x, y, w, h, a) {
  const z = a?.z || 1, s = Math.max(w / im.naturalWidth, h / im.naturalHeight) * z;
  const iw = im.naturalWidth * s, ih = im.naturalHeight * s;
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.drawImage(im, x - (iw - w) * (a?.x ?? 0.5), y - (ih - h) * (a?.y ?? 0.5), iw, ih);
  c.restore();
}
function round(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
// *별표* 색 글씨 + 띄어쓰기에서 줄바꿈 → 줄마다 [글자, 색글씨인가] 목록
function lines(c, text, st, maxW) {
  const out = []; let hot = false;
  const set = (b) => { c.font = `${st.size}px ${b ? st.bold : st.font}, "Malgun Gothic", sans-serif`; };
  const width = (seg) => seg.reduce((s, [t, b]) => { set(b); return s + c.measureText(t).width + (st.ls || 0) * [...t].length; }, 0);
  let over = false;
  for (const para of text.split('\n')) {
    let cur = [];
    for (const word of para.split(/(?<=[ ])/)) {
      const segs = [];
      word.split('*').forEach((t, i) => { if (i) hot = !hot; if (t) segs.push([t, hot]); });
      if (cur.length && width([...cur, ...segs.map(([t, b]) => [t.trimEnd(), b])]) > maxW) { out.push(cur); cur = []; }
      cur.push(...segs);
    }
    out.push(cur);
  }
  const res = out.map((seg) => { const w = width(seg); if (w > maxW + 1) over = true; return { seg, w }; });
  return { res, over, set };
}
function textBlock(c, text, st) {
  const { res, set } = lines(c, text, st, st.w);
  const lh = st.size * st.lh;
  res.forEach(({ seg, w }, i) => {
    let x = st.align === 'center' ? st.x + (st.w - w) / 2 : st.x;
    for (const [t, b] of seg) {
      set(b);
      const m = c.measureText('가'), as = m.fontBoundingBoxAscent ?? st.size * 0.88, de = m.fontBoundingBoxDescent ?? st.size * 0.22;
      const y = st.y + i * lh + (lh - as - de) / 2 + as;
      const chars = st.ls ? [...t] : [t];
      for (const k of [st.stroke && 's', 'f'].filter(Boolean)) {
        let px = x;
        for (const ch of chars) {
          if (k === 's') { c.strokeStyle = '#fff'; c.lineWidth = st.stroke; c.lineJoin = 'round'; c.strokeText(ch, px, y); }
          else { c.fillStyle = b ? st.hot : st.color; c.fillText(ch, px, y); }
          px += c.measureText(ch).width + (st.ls || 0);
        }
      }
      set(b); x += c.measureText(t).width + (st.ls || 0) * [...t].length;
    }
  });
}
// 제목+설명이 칸을 넘으면 함께 조금씩 줄인다
function fit(c, card, a, b, w, maxH) {
  for (let k = 1; ; k -= 0.04) {
    const h = { ...a, size: a.size * k, ls: (a.ls || 0) * k, w }, p = { ...b, size: b.size * k, ls: (b.ls || 0) * k, w };
    const H1 = lines(c, card.h, h, w), P1 = card.p ? lines(c, card.p, p, w) : { res: [] };
    const hh = H1.res.length * h.size * h.lh, gap = P1.res.length ? b.gap * k : 0, ph = P1.res.length * p.size * p.lh;
    if ((hh + gap + ph <= maxH && !H1.over && !P1.over) || k < 0.4) return { h, p, hh, gap, total: hh + gap + ph };
  }
}

// ver: 'photo' | 'cute',  card: {h,p,photo,adj,hide}
export async function drawCard(canvas, ver, i, card, scale = 1) {
  const d = CARDS[i], cute = ver === 'cute', edge = i === 0 || i === N - 1;
  const [bg, hot] = cute ? CUTE[i % 6] : ['#fffaf0', '#2f7d4f'];
  const src = card.photo || (cute ? `/meal/bg/${d.bg}.jpg` : `/meal/photo/${i + 1}.jpg`);
  const [pic, chr] = await Promise.all([loadImg(src), cute && !card.hide ? loadImg(`/meal/char/${i + 1}.webp`) : null, loadFonts()]);
  const own = !!card.photo, adj = own ? card.adj : null;
  canvas.width = W * scale; canvas.height = H * scale;
  const c = canvas.getContext('2d'); c.scale(scale, scale); c.textBaseline = 'alphabetic';
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  if (cute) {
    if (edge) cover(c, pic, 0, 0, W, H, adj || { y: 1 });
    else if (own) cover(c, pic, 0, 0, W, 855, adj);
    else { c.save(); c.beginPath(); c.rect(0, 0, W, 855); c.clip(); cover(c, pic, 0, -75, W, 930, { y: 1 }); c.restore(); }
  } else cover(c, pic, 0, edge ? 550 : 0, W, edge ? 800 : 770, adj || { y: edge ? 1 : 0.5 });
  if (edge) {
    const g = c.createLinearGradient(0, 0, 0, H);
    const stops = cute ? [[0, 0.82], [0.42, 0.78], [0.58, 0]] : [[0, 1], [0.42, 1], [0.48, 0.85], [0.6, 0]];
    stops.forEach(([at, o]) => g.addColorStop(at, `rgba(255,250,240,${o})`));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  if (chr) {
    const [x, y, w, h] = i === 0 ? [30, 600, 1020, 700] : edge ? [30, 630, 1020, 680] : [60, 56, 960, 640];
    const s = Math.min(w / chr.naturalWidth, h / chr.naturalHeight), cw = chr.naturalWidth * s, ch = chr.naturalHeight * s;
    c.save(); c.shadowColor = 'rgba(60,40,20,.38)'; c.shadowBlur = 18 * scale; c.shadowOffsetY = 12 * scale;
    c.drawImage(chr, x + (w - cw) / 2, y + h - ch, cw, ch); c.restore();
  }
  const font = cute ? 'MealJua' : 'MealG', bold = cute ? 'MealJua' : 'MealGB';
  const T = { font: bold, bold, color: INK[ver], hot }, P = { font, bold, color: SUB[ver], hot };
  if (edge) {
    const first = i === 0;
    let y = first ? (cute ? 120 : 130) : cute ? 64 : 90;
    if (first && card.tag) {
      const f = cute ? 42 : 38, pad = cute ? 42 : 38; c.font = `${f}px ${bold}`;
      const w = Math.min(960, c.measureText(card.tag).width + pad * 2);
      c.fillStyle = hot; round(c, (W - w) / 2, y, w, 78, 39); c.fill();
      textBlock(c, card.tag.replace(/\*/g, ''), { font: bold, bold, size: f, lh: 1, color: '#fff', hot: '#fff', align: 'center', x: 40, w: 1000, y: y + (78 - f) / 2 });
    }
    if (first) y += 78 + (cute ? 36 : 40);
    const a = { ...T, align: 'center', size: first ? (cute ? 128 : 112) : cute ? 112 : 108, lh: cute ? 1.18 : 1.2, ls: cute ? 0 : -5, stroke: cute ? 22 : 0 };
    const b = { ...P, align: 'center', size: cute ? 46 : 44, lh: cute ? 1.42 : 1.5, gap: cute ? 24 : 26 };
    const r = fit(c, card, a, b, 960, (cute ? 600 : 650) - y);
    textBlock(c, card.h, { ...r.h, x: 60, y }); if (card.p) textBlock(c, card.p, { ...r.p, x: 60, y: y + r.hh + r.gap });
    return;
  }
  if (cute) { c.fillStyle = '#fff'; round(c, 60, 786, 960, 474, 60); c.fill(); }
  const bx = cute ? 540 : 154, by = cute ? 786 : 770;
  c.fillStyle = cute ? '#fff' : bg; c.beginPath(); c.arc(bx, by, cute ? 62 : 70, 0, 7); c.fill();
  c.fillStyle = hot; c.beginPath(); c.arc(bx, by, cute ? 52 : 60, 0, 7); c.fill();
  const ns = cute ? 66 : 70;
  textBlock(c, String(i), { font: bold, bold, size: ns, lh: 1, color: '#fff', hot: '#fff', align: 'center', x: bx - 80, w: 160, y: by - ns / 2 });
  if (cute) {
    const r = fit(c, card, { ...T, align: 'center', size: 80, lh: 1.2 }, { ...P, align: 'center', size: 42, lh: 1.45, gap: 22 }, 900, 380);
    const y = 786 + 44 + (420 - r.total) / 2;
    textBlock(c, card.h, { ...r.h, x: 90, y }); if (card.p) textBlock(c, card.p, { ...r.p, x: 90, y: y + r.hh + r.gap });
  } else {
    const r = fit(c, card, { ...T, size: 78, lh: 1.22, ls: -2 }, { ...P, size: 42, lh: 1.5, ls: -0.5, gap: 26 }, 912, 405);
    textBlock(c, card.h, { ...r.h, x: 84, y: 868 }); if (card.p) textBlock(c, card.p, { ...r.p, x: 84, y: 868 + r.hh + r.gap });
  }
  c.font = `${cute ? 30 : 28}px ${font}`; c.fillStyle = cute ? hot : '#7a7166';
  const pg = `${i + 1} / ${N}`, pw = c.measureText(pg).width;
  c.fillText(pg, cute ? (W - pw) / 2 : 996 - pw, cute ? 1313 : 1297);
}
