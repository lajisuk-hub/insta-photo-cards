// 벽걸이 달력이 한 장씩 넘어가는 릴스. 장면에 cal: true 가 있으면 reel.js 의 drawFrame 이 이 그림을 쓴다.
// 장면: { cal, m(달, 없으면 사진이 꽉 찬 장), at:'top'(글을 위에), small, big, stamp, fy(기본 사진의 위아래 위치) }
const W = 1080, H = 1920;
const C = { x: 64, y: 236, w: 952, h: 1430, r: 20 };     // 달력 한 장
const PH = { x: 44, y: 70, w: 864, h: 880 };             // 장 안의 사진 자리
const ORDER = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2];
const FONT = 'GowunB', PEN = 'pen-nanumpen';
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3));
const io = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// 넘어가는 순서. 5월→7월처럼 달이 건너뛰면 사이의 빈 장을 후루룩 넘긴다
const cache = new WeakMap();
function timeline(scenes) {
  let tl = cache.get(scenes);
  if (tl) return tl;
  const flips = [], t0 = [], ready = [0];
  let t = 0;
  scenes.forEach((s, i) => {
    t0.push(t); t += s.dur;
    const n = scenes[i + 1];
    if (!n) return;
    const mid = s.m && n.m ? ORDER.slice(ORDER.indexOf(s.m) + 1, ORDER.indexOf(n.m)) : [];
    const pages = [i, ...mid.map((m) => 'm' + m)];
    const d = pages.length > 1 ? 0.42 : 0.85, g = pages.length > 1 ? 0.2 : 0;
    pages.forEach((p, k) => flips.push({ p, next: k < pages.length - 1 ? pages[k + 1] : i + 1, t: t - 0.1 + k * g, d }));
    ready.push(-0.1 + (pages.length - 1) * g + d * 0.62);
  });
  tl = { flips, t0, ready };
  cache.set(scenes, tl);
  return tl;
}

function rr(x, X, Y, w, h, r) {
  x.beginPath(); x.moveTo(X + r, Y);
  x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r);
  x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath();
}
function cover(x, m, X, Y, w, h, kb, fy) {
  const adj = m.adj || {};
  const s = Math.max(w / m.w, h / m.h) * (adj.zoom || 1) * kb;
  const iw = m.w * s, ih = m.h * s;
  const left = clamp(-(iw - w) / 2 + (adj.ox || 0), w - iw, 0);
  const top = clamp(-(ih - h) * fy + (adj.oy || 0), h - ih, 0);
  x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip();
  x.drawImage(m.src, X + left, Y + top, iw, ih);
  x.restore();
}
// 글이 길면 띄어쓰기에서 줄을 바꾸고, 줄이 많으면 글씨를 줄인다
function fit(x, text, size, maxW, maxLines) {
  const raw = String(text || '').trim();
  if (!raw) return { size, rows: [] };
  for (let s = size; ; s -= 2) {
    x.font = `${s}px ${FONT}`;
    const rows = [];
    for (const para of raw.split('\n')) {
      let line = '';
      for (const w of para.split(' ')) {
        const test = line ? line + ' ' + w : w;
        if (line && x.measureText(test).width > maxW) { rows.push(line); line = w; } else line = test;
      }
      rows.push(line);
    }
    if (s <= 34 || (rows.length <= Math.max(maxLines, raw.split('\n').length) && rows.length <= 5 && rows.every((l) => x.measureText(l).width <= maxW))) return { size: s, rows };
  }
}
function put(x, f, y, lh, color, u) {
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = color; x.font = `${f.size}px ${FONT}`;
  f.rows.forEach((l, k) => {
    const a = ease((u - 0.15 - 0.32 * k) / 0.6);
    if (a <= 0) return;
    x.globalAlpha = a;
    x.fillText(l, C.w / 2, y + k * f.size * lh + 26 * (1 - a));
  });
  x.globalAlpha = 1;
}
function stamp(x, cx, cy, u) {
  if (u <= 0) return;
  const a = io(u / 0.16), z = 1.22 * (1 + 1.1 * (1 - a));
  x.save(); x.translate(cx, cy); x.rotate(-0.2); x.scale(z, z); x.globalAlpha = a * 0.93;
  x.fillStyle = '#fffaf0'; x.strokeStyle = '#d6402f'; x.lineWidth = 7; x.beginPath();
  for (let k = 0; k <= 120; k++) { const t = (k / 120) * Math.PI * 2, r = 100 + 9 * Math.cos(t * 10); x[k ? 'lineTo' : 'moveTo'](r * Math.cos(t), r * Math.sin(t)); }
  x.closePath(); x.fill(); x.stroke();
  x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 80, 0, 7); x.stroke();
  x.fillStyle = '#d6402f'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `58px ${PEN}`; x.fillText('참', 0, -36);
  x.font = `62px ${PEN}`; x.fillText('대견해요', 0, 18);
  x.restore();
}
// 달력 한 장 그리기. p = 장면 번호 또는 'm6' 같은 빈 장, u = 이 장이 펼쳐진 뒤 지난 시간
function page(x, scenes, p, u, media) {
  const w = C.w, h = C.h;
  x.clearRect(0, 0, w, h);
  x.save(); rr(x, 0, 0, w, h, C.r); x.clip();
  x.fillStyle = '#fffdf8'; x.fillRect(0, 0, w, h);
  const month = (m, y, sz) => { x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = m === 2 ? '#d6402f' : '#4a3a2c'; x.font = `${sz}px ${FONT}`; x.fillText(m + '월', w / 2, y); };
  if (typeof p === 'string') {
    month(+p.slice(1), 330, 230);
    x.strokeStyle = '#e3d8c6'; x.lineWidth = 3;
    for (let r = 0; r < 6; r++) { x.beginPath(); x.moveTo(90, 560 + r * 140); x.lineTo(w - 90, 560 + r * 140); x.stroke(); }
    for (let c = 0; c < 8; c++) { const X = 90 + (c * (w - 180)) / 7; x.beginPath(); x.moveTo(X, 560); x.lineTo(X, 1260); x.stroke(); }
    x.restore();
    return;
  }
  const s = scenes[p], m = media(p, Math.max(0, u));
  const kb = m && m.photo ? 1.02 + 0.07 * clamp(u / s.dur, 0, 1) : 1;
  const fy = m && m.kind === 'default' ? (s.fy ?? (s.m ? 0.62 : 0.5)) : 0.5;
  if (!s.m) {
    if (m && m.src) cover(x, m, 0, 0, w, h, kb, fy);
    const top = s.at === 'top';
    const g = x.createLinearGradient(0, top ? 0 : h, 0, top ? h * 0.62 : h * 0.3);
    g.addColorStop(0, 'rgba(35,22,12,.74)'); g.addColorStop(0.55, 'rgba(35,22,12,.46)'); g.addColorStop(1, 'rgba(35,22,12,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    const first = p === 0 && scenes.length > 1 ? true : !!s.title;
    const sm = fit(x, s.small, 48, 860, 1), bg = fit(x, s.big, first ? 150 : 104, 880, 3);
    const gap = first ? 150 : 108;
    const y = top ? (first ? 185 : 120) : h - 120 - bg.rows.length * bg.size * 1.34;
    x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 14;
    put(x, sm, y, 1.4, '#ffe3ad', u);
    put(x, bg, y + (sm.rows.length ? gap : 40), 1.34, '#fff', u - 0.3);
  } else {
    if (m && m.src) cover(x, m, PH.x, PH.y, PH.w, PH.h, kb, fy);
    month(s.m, 1042, 124);
    x.strokeStyle = '#e0cfb4'; x.lineWidth = 3; x.beginPath(); x.moveTo(w / 2 - 70, 1116); x.lineTo(w / 2 + 70, 1116); x.stroke();
    const f = fit(x, s.big, String(s.big || '').trim().split('\n').length > 2 ? 62 : 64, 880, 3);
    put(x, f, 1272 - ((f.rows.length - 1) * f.size * 1.5) / 2, 1.5, '#33271d', u);
    if (s.stamp) stamp(x, PH.x + PH.w - 104, PH.y + PH.h - 60, u - 1.5);
  }
  x.restore();
}
// 위쪽 고리를 축으로 아래에서 들려 넘어간다 (가로로 잘게 잘라 원근을 흉내)
function flip(x, src, q) {
  const a = q * Math.PI * 0.62, D = 2300, N = 110, sh = C.h / N;
  const pr = (v) => { const b = a * (0.55 + (0.45 * v) / C.h), y = v * Math.cos(b), z = v * Math.sin(b), f = D / (D - z * 0.75); return { y: y * f - z * 0.16, f }; };
  for (let k = N - 1; k >= 0; k--) {
    const A = pr(k * sh), B = pr((k + 1) * sh);
    const y0 = Math.round(C.y + A.y), y1 = Math.round(C.y + B.y);
    if (y1 <= y0) continue;
    const w = (C.w * (A.f + B.f)) / 2;
    x.drawImage(src, 0, k * sh, C.w, sh, W / 2 - w / 2, y0, w, y1 - y0);
    x.fillStyle = `rgba(60,40,20,${0.28 * Math.sin(Math.min(1, q) * Math.PI * 0.7) * (k / N)})`;
    x.fillRect(W / 2 - w / 2, y0, w, y1 - y0);
  }
}
function rings(x) {
  for (let k = 0; k < 15; k++) {
    const X = C.x + 62 + (k * (C.w - 124)) / 14;
    x.fillStyle = '#4b4037'; x.beginPath(); x.arc(X, C.y + 30, 9, 0, 7); x.fill();
    x.lineCap = 'round'; x.beginPath(); x.moveTo(X, C.y + 28); x.bezierCurveTo(X - 13, C.y + 4, X - 9, C.y - 26, X, C.y - 26);
    x.strokeStyle = '#8d857b'; x.lineWidth = 7; x.stroke(); x.strokeStyle = '#d9d3ca'; x.lineWidth = 2.5; x.stroke();
  }
}
let tmp = null;
export function drawCalendar(x, { scenes, name, t, media, still }) {
  if (!tmp) { tmp = document.createElement('canvas'); tmp.width = C.w; tmp.height = C.h; }
  const tx = tmp.getContext('2d');
  const tl = timeline(scenes);
  x.save();
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#f3e6d2'); g.addColorStop(1, '#e2cdb0');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const l = x.createLinearGradient(0, 200, W, 1500); l.addColorStop(0, 'rgba(255,250,235,.55)'); l.addColorStop(0.5, 'rgba(255,250,235,0)');
  x.fillStyle = l; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#a3927d'; x.lineWidth = 5; x.beginPath(); x.moveTo(W / 2 - 150, C.y - 20); x.lineTo(W / 2, 118); x.lineTo(W / 2 + 150, C.y - 20); x.stroke();
  x.fillStyle = '#b98d4f'; x.beginPath(); x.arc(W / 2, 116, 15, 0, 7); x.fill();
  x.save(); x.shadowColor = 'rgba(80,50,20,.35)'; x.shadowBlur = 46; x.shadowOffsetY = 24; x.fillStyle = '#efe5d3'; rr(x, C.x, C.y + 8, C.w, C.h + 8, C.r); x.fill(); x.restore();

  const started = tl.flips.filter((f) => t >= f.t);
  const base = !still && started.length ? started[started.length - 1].next : 0;
  const since = (p) => (still ? 99 : typeof p === 'string' ? 0 : p === 0 ? t + 9 : t - tl.t0[p] - tl.ready[p]); // 첫 장은 글이 처음부터 다 보이게
  page(tx, scenes, base, since(base), media);
  x.drawImage(tmp, C.x, C.y);
  if (!still) {
    for (const f of started.filter((v) => t < v.t + v.d).reverse()) {
      const q = io((t - f.t) / f.d);
      x.fillStyle = `rgba(50,30,10,${0.22 * (1 - q)})`; rr(x, C.x, C.y, C.w, C.h, C.r); x.fill();
      page(tx, scenes, f.p, typeof f.p === 'string' ? 0 : 99, media);
      x.save(); x.globalAlpha = q > 0.9 ? (1 - q) / 0.1 : 1; flip(x, tmp, q); x.restore();
    }
  }
  rings(x);
  const nm = String(name || '').trim();
  if (nm) {
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#6b5642';
    let s = 40; x.font = `${s}px ${FONT}`;
    while (s > 24 && x.measureText(nm).width > 900) { s -= 2; x.font = `${s}px ${FONT}`; }
    x.fillText(nm, W / 2, C.y + C.h + 72);
  }
  x.restore();
}
