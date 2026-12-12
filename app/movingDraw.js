// 손글씨(펜) + 크레파스 장식이 꿈틀대는 그림 그리기. 모두 휴대폰 안에서 계산한다.
export const PW = 1080, PH = 1350, STEPS = 5, STEP_MS = 167, SEC = 6;
// up = 원래 작게 생긴 글씨체를 키우는 배수. 고를 수 있는 글씨체 (모두 웹사이트 탑재가 허용된 무료 글씨체). bold = 얇은 글씨체를 조금 도톰하게
export const PENS = [
  { id: 'hyejeong', name: '또박또박 펜', bold: 0 },
  { id: 'strawberry', name: '통통 딸기', bold: 0 },
  { id: 'nanumpen', name: '나눔 글씨', bold: 6, up: 1.5 },
  { id: 'wagle', name: '와글와글', bold: 0, small: 'poor' }, // 그림 글자라 작으면 안 읽혀서 작은 글은 서툰 이야기로
  { id: 'poor', name: '서툰 이야기', bold: 7 },
  { id: 'single', name: '싱글데이', bold: 4 },
];
export const loadPen = (id) => Promise.all([id, PENS.find((p) => p.id === id)?.small].filter(Boolean).map((k) => document.fonts.load(`80px pen-${k}`, '가나다')));
const CW = PW * 2, CH = PH * 2; // 배치는 2배 좌표로 하고 절반으로 그림

function rng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function freeCanvas(c) { if (c) { c.width = 0; c.height = 0; } }

// ---------- 흔들림·종이결 (한 번만 계산해 두고 모든 장에서 같이 씀)
let FX = null;
function addNoise(out, cell, amp, seed) {
  const R = rng(seed), gw = Math.ceil(PW / cell) + 2, gh = Math.ceil(PH / cell) + 2;
  const g = new Float32Array(gw * gh); for (let i = 0; i < g.length; i++) g[i] = (R() * 2 - 1) * amp;
  const xi = new Int32Array(PW), xf = new Float32Array(PW);
  for (let x = 0; x < PW; x++) { const u = x / cell; xi[x] = u | 0; const f = u - xi[x]; xf[x] = f * f * (3 - 2 * f); }
  for (let y = 0, p = 0; y < PH; y++) {
    const v = y / cell, j = v | 0; let f = v - j; f = f * f * (3 - 2 * f);
    for (let x = 0; x < PW; x++, p++) {
      const a = j * gw + xi[x], s = xf[x];
      const t0 = g[a] + (g[a + 1] - g[a]) * s, t1 = g[a + gw] + (g[a + gw + 1] - g[a + gw]) * s;
      out[p] += t0 + (t1 - t0) * f;
    }
  }
}
const T = 512;
function tile(R, sx, sy) { // 이어 붙여도 티 안 나는 흐린 잡음, 표준편차 1
  let a = new Float32Array(T * T); for (let i = 0; i < a.length; i++) a[i] = R() + R() + R() - 1.5;
  const blur = (src, s, horiz) => {
    const r = Math.ceil(s * 3), k = []; let sum = 0;
    for (let i = -r; i <= r; i++) { const v = Math.exp(-i * i / (2 * s * s)); k.push(v); sum += v; }
    const o = new Float32Array(T * T);
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      let v = 0;
      for (let i = -r; i <= r; i++) v += k[i + r] * (horiz ? src[y * T + ((x + i) & (T - 1))] : src[((y + i) & (T - 1)) * T + x]);
      o[y * T + x] = v / sum;
    }
    return o;
  };
  a = blur(blur(a, sx, true), sy, false);
  let m = 0, q = 0; for (const v of a) { m += v; q += v * v; } m /= a.length; const sd = Math.sqrt(q / a.length - m * m);
  for (let i = 0; i < a.length; i++) a[i] = (a[i] - m) / sd;
  return a;
}
function effects() {
  if (FX) return FX;
  const warp = [];
  for (let k = 0; k < STEPS; k++) {
    const pair = [0, 1].map((ax) => {
      const f = new Float32Array(PW * PH);
      addNoise(f, 62, 3.3, 11 + k * 7 + ax); addNoise(f, 13, 1.1, 101 + k * 7 + ax);
      const b = new Int8Array(f.length); for (let i = 0; i < f.length; i++) b[i] = Math.max(-127, Math.min(127, f[i] * 26));
      return b;
    });
    warp.push(pair);
  }
  const R = rng(77), n1 = tile(R, 0.7, 0.7), n2 = tile(R, 2.5, 0.7), n3 = tile(R, 8, 8);
  const keep = new Uint8Array(T * T), rough = new Int8Array(T * T);
  for (let i = 0; i < keep.length; i++) {
    const g = n1[i] * 0.75 + n2[i] * 0.55 + n3[i] * 0.35;
    keep[i] = 255 * Math.max(0, Math.min(1, (1.12 - g) / 0.3 + 0.5));
    rough[i] = Math.max(-127, Math.min(127, (n2[(i * 7 + 13) & (T * T - 1)] * 0.4 + n1[(i + 9999) & (T * T - 1)] * 0.6) * 40));
  }
  FX = { warp, keep, rough };
  return FX;
}

// ---------- 배치: 큰 글자·작은 글자·장식
const COL = {
  light: { ink: [16, 24, 104], r: '#c6342a', g: '#4f9556', o: '#e27a14' }, // 밝은 사진 → 남색 글씨
  dark: { ink: [255, 255, 255], r: '#ff7860', g: '#a0e196', o: '#ffd054' }, // 어두운 사진 → 흰 글씨
};
function glyphs(ctx, pen, text, seed, jit, track) {
  ctx.font = `300px pen-${pen.id}`;
  const R = rng(seed), out = []; let x = 0, l = 1e9, r = -1e9, t = 1e9, b = -1e9;
  for (const ch of text) {
    const m = ctx.measureText(ch), adv = m.width + 300 * track;
    if (ch.trim()) {
      const s = 1 + (R() * 2 - 1) * 0.07 * jit, rot = (R() * 2 - 1) * 4 * jit * Math.PI / 180, dy = (R() * 2 - 1) * 15 * jit;
      out.push({ ch, x, s, rot, dy, w: m.width });
      l = Math.min(l, x - m.actualBoundingBoxLeft * s); r = Math.max(r, x + m.actualBoundingBoxRight * s);
      t = Math.min(t, dy - m.actualBoundingBoxAscent * s); b = Math.max(b, dy + m.actualBoundingBoxDescent * s);
    }
    x += adv;
  }
  return out.length ? { out, l, r, t, b, w: r - l + 60, h: b - t + 60 } : null;
}
function compose(page, pal, pen) {
  const penS = PENS.find((p) => p.id === pen.small) || pen;
  const txt = mk(PW, PH), deco = mk(PW, PH);
  const c = txt.getContext('2d', { willReadFrequently: true }), d = deco.getContext('2d', { willReadFrequently: true });
  c.scale(0.5, 0.5); d.scale(0.5, 0.5); c.textBaseline = 'alphabetic'; c.fillStyle = '#000';
  const lines = (s) => (s || '').split('\n');
  const get = (s, marks, seed, jit, track, big) => lines(s).map((tx, i) => ({ k: marks?.[i] || '', big, pen: big ? pen : penS, g: glyphs(c, big ? pen : penS, tx, seed + i, jit, track) })).filter((q) => q.g);
  const A = get(page.pre, page.mp, 40, 0.5, 0, 0), B = get(page.big, page.m, 1, 0.55, -0.01, 1), D = get(page.sub, page.ms, 20, 0.5, 0, 0);
  const sc = Math.min(1.15 * (pen.up || 1), ...B.map((q) => CW * 0.8 / q.g.w));
  B.forEach((q) => { q.s = Math.min(sc * 1.35, 1.25 * (q.pen.up || 1), CW * (q.k === '*' ? 0.76 : 0.8) / q.g.w); });
  [...A, ...D].forEach((q) => { q.s = Math.min(0.4 * (q.pen.up || 1), CW * 0.78 / q.g.w); });
  const it = [...A, ...B, ...D];
  const R = rng(5);
  const after = (i) => {
    const q = it[i], nx = it[i + 1];
    let g = (q.big ? 40 : 34) + (q.k === '*' ? 90 : q.k === '_' && q.big ? 85 : q.k ? 45 : 0);
    if (nx) g += (nx.k === '*' ? 80 : 0) + (q.big !== nx.big && !(nx.big && nx.k === '*') ? 100 : 0);
    return g;
  };
  // 글이 길어 넘치면 전체를 조금씩 줄임
  const sum = () => it.reduce((a, q, i) => a + q.g.h * q.s + (i < it.length - 1 ? after(i) : 0), 0);
  for (let n = 0; n < 12 && sum() > CH * 0.84; n++) it.forEach((q) => { q.s *= 0.94; });
  let y = (CH - sum()) / 2; // 늘 정가운데 (원장님 지시)
  const line = (color, pts, w) => {
    const ph = [R() * 6, R() * 6, R() * 6, R() * 6], n = pts.length; d.strokeStyle = color; d.lineCap = 'round';
    const P = pts.map(([x, yy], i) => { const u = i / n * 6.28; return [x + w * 0.28 * (Math.sin(u * 2.3 + ph[0]) + 0.6 * Math.sin(u * 5.1 + ph[1])), yy + w * 0.28 * (Math.sin(u * 1.9 + ph[2]) + 0.6 * Math.sin(u * 4.7 + ph[3]))]; });
    for (let i = 0; i < n - 1; i++) {
      d.lineWidth = w * 1.12 * (1 + 0.18 * Math.sin(i / n * 9)) * (i < n * 0.04 || i > n * 0.95 ? 0.65 : 1);
      d.beginPath(); d.moveTo(P[i][0], P[i][1]); d.lineTo(P[i + 1][0], P[i + 1][1]); d.stroke();
    }
  };
  const seg = (color, x0, y0, x1, y1, w, wav = 0, bend = 0) => {
    const L = Math.hypot(x1 - x0, y1 - y0) || 1, n = wav ? Math.ceil(L / 8) : 40, p = [];
    for (let i = 0; i <= n; i++) { const u = i / n, b = bend * Math.sin(Math.PI * u); p.push([x0 + (x1 - x0) * u - (y1 - y0) / L * b, y0 + (y1 - y0) * u + (x1 - x0) / L * b + wav * Math.sin(u * L / 22)]); }
    line(color, p, w);
  };
  const star = (color, cx, cy, r, w) => {
    const v = [0, 1, 2, 3, 4, 5].map((i) => { const a = (-82 + 144 * i) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
    for (let i = 0; i < 5; i++) seg(color, ...v[i], ...v[i + 1], w);
  };
  const box = [];
  it.forEach((q, i) => {
    const { g, s, k, big, pen: pn } = q, x = (CW - (g.r - g.l) * s) / 2 - g.l * s, base = y + (30 - g.t) * s;
    for (const o of g.out) {
      c.save(); c.translate(x + (o.x + o.w / 2) * s, base + (o.dy - 110) * s); c.rotate(o.rot); c.scale(s * o.s, s * o.s);
      c.font = `300px pen-${pn.id}`; c.fillText(o.ch, -o.w / 2, 110);
      if (pn.bold) { c.lineWidth = pn.bold * (big ? 1 : 1.5); c.lineJoin = 'round'; c.strokeText(o.ch, -o.w / 2, 110); }
      c.restore();
    }
    const l = x + g.l * s, r = x + g.r * s, u = base + g.t * s, b = base + g.b * s; box.push({ l, r, u, b, k, big });
    if (k === '*') {
      const rx = Math.min((r - l) / 2 * 1.12 + 50, CW * 0.47), ry = (b - u) / 2 * 1.4 + 30, E = (v) => Math.sign(v) * Math.abs(v) ** 0.74, p = [];
      for (let n = 0; n < 138; n++) { const t = n / 120 * 2 * Math.PI - 2.2; p.push([(l + r) / 2 + rx * (1 + 0.009 * n / 60) * E(Math.cos(t)), (u + b) / 2 + ry * (1 + 0.025 * n / 60) * E(Math.sin(t))]); }
      line(pal.r, p, 13);
    } else if (k === '_' && big) { seg(pal.r, l + 10, b + 34, r + 10, b + 22, 14); seg(pal.r, l + 60, b + 82, r + 45, b + 66, 13); }
    else if (k === '_') seg(pal.o, l - 10, b + 24, r + 10, b + 18, 11);
    else if (k === '~') seg(pal.g, l, b + 26, r, b + 24, 9, 6);
    y += g.h * s + after(i);
  });
  if (box.length) {
    const f = box[0]; star(pal.r, Math.max(130, f.l - 150), f.u + 20 - (f.k === '*' ? 190 : 0), 84, 11);
    const rx = Math.min(CW - 190, f.r + 45), ry = f.u - 5;
    [[-42, 0.8], [0, 1.2], [42, 0.85]].forEach(([k, s]) => { const a = (k - 45) * Math.PI / 180; seg(pal.o, rx + 42 * Math.cos(a), ry + 42 * Math.sin(a), rx + 84 * (0.5 + s) * Math.cos(a), ry + 84 * (0.5 + s) * Math.sin(a), 12); });
    const L = box.filter((q) => q.big).pop();
    if (L && L.l > 330) { const my = (L.u + L.b) / 2; seg(pal.o, L.l - 260, L.b + 70, L.l - 60, my + 20, 11, 0, -46); seg(pal.o, L.l - 60, my + 20, L.l - 112, my + 12, 11); seg(pal.o, L.l - 60, my + 20, L.l - 84, my + 72, 11); }
    if (L && CW - L.r > 330) star(pal.g, L.r + 170, (L.u + L.b) / 2 - 20, 68, 10);
  }
  return { txt, deco };
}

// 글씨 둘레를 은은하게 밝히거나(남색 글씨) 어둡게(흰 글씨) 해서 어떤 사진에서도 읽히게
function veil(txt, deco, light) {
  const w = PW / 6, h = PH / 6, s = mk(w, h), x = s.getContext('2d', { willReadFrequently: true });
  x.drawImage(deco, 0, 0, w, h); x.drawImage(txt, 0, 0, w, h);
  const im = x.getImageData(0, 0, w, h), a = new Float32Array(w * h); for (let i = 0; i < a.length; i++) a[i] = im.data[i * 4 + 3] / 255;
  const blur = (src, sg) => {
    const r = Math.ceil(sg * 2.6), k = []; let t = 0; for (let i = -r; i <= r; i++) { const v = Math.exp(-i * i / (2 * sg * sg)); k.push(v); t += v; }
    const p = new Float32Array(w * h), o = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) { let v = 0; for (let i = -r; i <= r; i++) { const z = q + i; if (z >= 0 && z < w) v += k[i + r] * src[y * w + z]; } p[y * w + q] = v / t; }
    for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) { let v = 0; for (let i = -r; i <= r; i++) { const z = y + i; if (z >= 0 && z < h) v += k[i + r] * p[z * w + q]; } o[y * w + q] = v / t; }
    return o;
  };
  const A = blur(a, light ? 10 : 7.5), B = blur(a, light ? 1.5 : 1.2), col = light ? [253, 250, 244] : [0, 0, 0];
  for (let i = 0; i < a.length; i++) {
    const v = light ? Math.min(0.62, A[i] * 2.2) + Math.min(0.25, B[i] * 0.5) : Math.min(0.45, A[i] * 1.2) + Math.min(0.3, B[i] * 0.6);
    im.data[i * 4] = col[0]; im.data[i * 4 + 1] = col[1]; im.data[i * 4 + 2] = col[2]; im.data[i * 4 + 3] = Math.min(light ? 0.8 : 0.62, v) * 255;
  }
  x.putImageData(im, 0, 0);
  return s;
}

function wiggle(src, dst, k, ink) {
  const { warp, keep, rough } = effects(), [dx, dy] = warp[k], ox = k * 97, oy = k * 173;
  for (let y = 6; y < PH - 7; y++) for (let x = 6, p = y * PW + 6; x < PW - 6; x++, p++) {
    const fx = x + dx[p] / 26, fy = y + dy[p] / 26, ix = fx | 0, iy = fy | 0, q = (iy * PW + ix) * 4;
    const a0 = src[q + 3], a1 = src[q + 7], a2 = src[q + PW * 4 + 3], a3 = src[q + PW * 4 + 7];
    if (!(a0 | a1 | a2 | a3)) continue;
    const u = fx - ix, v = fy - iy;
    let a = (a0 + (a1 - a0) * u) * (1 - v) + (a2 + (a3 - a2) * u) * v;
    const o = p * 4;
    if (ink) { if (a > dst[o + 3] || a > 127) { dst[o] = ink[0]; dst[o + 1] = ink[1]; dst[o + 2] = ink[2]; dst[o + 3] = Math.max(a, dst[o + 3]); } continue; }
    const g = ((y + oy) & (T - 1)) * T + ((x + ox) & (T - 1));
    a = ((a - 127) * 1.8 + 127 + rough[g]) * keep[g] / 255; if (a <= 2) continue; if (a > 255) a = 255;
    let m = q, best = a0; if (a1 > best) { best = a1; m = q + 4; } if (a2 > best) { best = a2; m = q + PW * 4; } if (a3 > best) m = q + PW * 4 + 4;
    dst[o] = src[m]; dst[o + 1] = src[m + 1]; dst[o + 2] = src[m + 2]; dst[o + 3] = a;
  }
}

// 한 장의 글씨 그림 5장(꿈틀) + 은은한 막. scale 0.5면 미리보기용 작은 그림
export async function buildOverlay(page, light, penId, scale = 1) {
  const pal = light ? COL.light : COL.dark, { txt, deco } = compose(page, pal, PENS.find((p) => p.id === penId) || PENS[0]), v = veil(txt, deco, light);
  const a = txt.getContext('2d').getImageData(0, 0, PW, PH).data, b = deco.getContext('2d').getImageData(0, 0, PW, PH).data;
  freeCanvas(txt); freeCanvas(deco);
  const frames = [];
  for (let k = 0; k < STEPS; k++) {
    const c = mk(PW, PH), x = c.getContext('2d'), im = x.createImageData(PW, PH);
    wiggle(b, im.data, k, null); wiggle(a, im.data, k, pal.ink); x.putImageData(im, 0, 0);
    if (scale === 1) frames.push(c);
    else { const s = mk(PW * scale, PH * scale), sx = s.getContext('2d'); sx.imageSmoothingQuality = 'high'; sx.drawImage(c, 0, 0, s.width, s.height); frames.push(s); freeCanvas(c); }
    await new Promise((r) => setTimeout(r)); // 화면이 멈추지 않게 숨 고르기
  }
  return { veil: v, frames, free() { freeCanvas(v); frames.forEach(freeCanvas); } };
}

// adj: {zoom, fx, fy}  fx·fy = 잘리는 쪽 위치(0~1)
export function photoRect(img, adj) {
  const s = Math.max(PW / img.naturalWidth, PH / img.naturalHeight) * (adj.zoom || 1), w = img.naturalWidth * s, h = img.naturalHeight * s;
  return { x: (PW - w) * adj.fx, y: (PH - h) * adj.fy, w, h };
}
export function drawMoving(ctx, W, img, adj, ov, k) {
  const s = W / PW, r = photoRect(img, adj), H = PH * s;
  ctx.imageSmoothingQuality = 'high'; ctx.drawImage(img, r.x * s, r.y * s, r.w * s, r.h * s);
  if (ov) { ctx.drawImage(ov.veil, 0, 0, W, H); ctx.drawImage(ov.frames[k % STEPS], 0, 0, W, H); }
}
// 글씨 자리가 밝으면 남색, 어두우면 흰 글씨
export function isLight(img, adj) {
  const c = mk(54, 68), x = c.getContext('2d', { willReadFrequently: true }); drawMoving(x, 54, img, adj, null, 0);
  const d = x.getImageData(5, 14, 44, 40).data; let t = 0; for (let i = 0; i < d.length; i += 4) t += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
  return t / (d.length / 4) > 150;
}
