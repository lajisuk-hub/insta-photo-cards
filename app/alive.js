// 「그림을 넣으면 움직여요」: 그림 속 스티커를 찾아 떼어 내고, 뗀 자리는 종이색으로 메워 하나씩 움직이게 한다.
// 모두 휴대폰 안에서만 계산(인터넷으로 보내지 않음). 미리보기와 영상 저장이 같은 drawAlive 를 쓴다.
export const AW = 1080, AH = 1920, AFPS = 30, ADUR = 10;
const MW = 540; // 찾기 계산용 너비

const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- 0/1 그림 다루기 ---------- */
function slide(src, w, h, r, min) { // 네모 붓으로 줄이기(min)·키우기
  const pass = (a, n, m, at) => {
    const out = new Uint8Array(a.length);
    for (let j = 0; j < m; j++) {
      let sum = 0;
      for (let i = -r; i < n; i++) {
        if (i + r < n) sum += a[at(i + r, j)];
        if (i - r - 1 >= 0) sum -= a[at(i - r - 1, j)];
        if (i >= 0) { const cnt = Math.min(n - 1, i + r) - Math.max(0, i - r) + 1; out[at(i, j)] = min ? +(sum === cnt) : +(sum > 0); }
      }
    }
    return out;
  };
  return pass(pass(src, w, h, (i, j) => j * w + i), h, w, (i, j) => i * w + j);
}
const erode = (m, w, h, r) => slide(m, w, h, r, true);
const dilate = (m, w, h, r) => slide(m, w, h, r, false);

function components(m, w, h) {
  const lab = new Int32Array(w * h), out = [], st = new Int32Array(w * h);
  for (let s = 0; s < m.length; s++) {
    if (!m[s] || lab[s]) continue;
    const id = out.length + 1; let n = 0, area = 0, x0 = w, x1 = 0, y0 = h, y1 = 0;
    st[n++] = s; lab[s] = id;
    while (n) {
      const p = st[--n], x = p % w, y = (p / w) | 0; area++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x > 0 && m[p - 1] && !lab[p - 1]) { lab[p - 1] = id; st[n++] = p - 1; }
      if (x < w - 1 && m[p + 1] && !lab[p + 1]) { lab[p + 1] = id; st[n++] = p + 1; }
      if (y > 0 && m[p - w] && !lab[p - w]) { lab[p - w] = id; st[n++] = p - w; }
      if (y < h - 1 && m[p + w] && !lab[p + w]) { lab[p + w] = id; st[n++] = p + w; }
    }
    out.push({ id, area, x0, y0, x1: x1 + 1, y1: y1 + 1 });
  }
  return { lab, list: out };
}
function fillHoles(m, w, h) { // 바깥과 이어지지 않은 빈 곳을 채움
  const inv = new Uint8Array(m.length); for (let i = 0; i < m.length; i++) inv[i] = m[i] ? 0 : 1;
  const { lab, list } = components(inv, w, h), edge = new Set();
  list.forEach((c) => { if (c.x0 === 0 || c.y0 === 0 || c.x1 === w || c.y1 === h) edge.add(c.id); });
  const out = new Uint8Array(m.length); for (let i = 0; i < m.length; i++) out[i] = m[i] || !edge.has(lab[i]) ? 1 : 0;
  return out;
}

/* ---------- 그림 준비 ---------- */
export function prepare(img) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const s = Math.min(AW / iw, AH / ih);
  const pic = mk(iw * s, ih * s);
  pic.getContext('2d').drawImage(img, 0, 0, pic.width, pic.height);
  const ox = Math.round((AW - pic.width) / 2), oy = Math.round((AH - pic.height) / 2);
  // 비율이 다르면 남는 자리는 같은 그림을 흐리게 채운다(작게 줄였다 키우기 = 사파리에서도 됨)
  const bg = mk(AW, AH), b = bg.getContext('2d'), tiny = mk(9, 16), k = Math.max(9 / iw, 16 / ih);
  tiny.getContext('2d').drawImage(img, (9 - iw * k) / 2, (16 - ih * k) / 2, iw * k, ih * k);
  b.imageSmoothingEnabled = true; b.imageSmoothingQuality = 'high';
  b.drawImage(tiny, 0, 0, AW, AH);
  b.fillStyle = 'rgba(255,250,240,.5)'; b.fillRect(0, 0, AW, AH); // 얼룩져 보이지 않게 뽀얗게
  const mh = Math.round(MW * pic.height / pic.width), sm = mk(MW, mh);
  sm.getContext('2d', { willReadFrequently: true }).drawImage(pic, 0, 0, MW, mh);
  return { pic, bg, ox, oy, mw: MW, mh, px: sm.getContext('2d').getImageData(0, 0, MW, mh).data };
}

function paperColor(st) { // 가운데에서 가장 넓은 밝은 색 = 종이색
  const { px, mw, mh } = st, bins = new Map(); let n = 0;
  for (let y = (mh * 0.15) | 0; y < mh * 0.88; y += 2) for (let x = (mw * 0.1) | 0; x < mw * 0.9; x += 2) {
    const i = (y * mw + x) * 4, r = px[i], g = px[i + 1], b = px[i + 2]; n++;
    if (r + g + b < 600) continue;
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3), v = bins.get(key) || [0, 0, 0, 0];
    v[0]++; v[1] += r; v[2] += g; v[3] += b; bins.set(key, v);
  }
  let best = null; for (const v of bins.values()) if (!best || v[0] > best[0]) best = v;
  if (!best || best[0] < n * 0.03) return null;
  return [best[1] / best[0], best[2] / best[0], best[3] / best[0]];
}

// 스티커 찾기 → [{x0,y0,x1,y1,mask}] (mw×mh 좌표)
export function detect(st) {
  const { px, mw: w, mh: h } = st, pc = paperColor(st);
  if (!pc) return [];
  const diff = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < diff.length; i++, p += 4)
    diff[i] = Math.max(Math.abs(px[p] - pc[0]), Math.abs(px[p + 1] - pc[1]), Math.abs(px[p + 2] - pc[2])) > 22 ? 1 : 0;
  const run = (m) => {
    const seeds = dilate(erode(m, w, h, 3), w, h, 3);
    const { lab, list } = components(seeds, w, h);
    const ok = list.filter((c) => {
      const bw = c.x1 - c.x0, bh = c.y1 - c.y0;
      if (c.x0 < 3 || c.y0 < 3 || c.x1 > w - 3 || c.y1 > h - 3) return false;
      if (c.area < w * h * 0.0035 || bw < w * 0.07 || bh < w * 0.05) return false;
      if (bw > w * 0.92 || bh > h * 0.4 || c.area > w * h * 0.2) return false;
      if (c.area < bw * bh * 0.45) return false; // 테두리·글자처럼 성긴 것은 뺀다
      if (bw > bh * 6 || c.y1 > h * 0.985) return false; // 요일 줄·맨 아래 배경 그림
      let dark = 0, tot = 0; // 큰 제목 글자(진한 색)는 스티커가 아니다
      for (let y = c.y0; y < c.y1; y += 2) for (let x = c.x0; x < c.x1; x += 2) { const p = y * w + x; if (lab[p] !== c.id) continue; tot++; if (px[p * 4] * 0.3 + px[p * 4 + 1] * 0.59 + px[p * 4 + 2] * 0.11 < 135) dark++; }
      if (dark > tot * 0.55) return false;
      // 둘레가 대부분 종이인가
      let ring = 0, paper = 0;
      const at = (x, y) => { if (x < 0 || y < 0 || x >= w || y >= h) return; ring++; if (!m[y * w + x]) paper++; };
      for (let x = c.x0; x < c.x1; x += 2) { at(x, c.y0 - 7); at(x, c.y1 + 6); }
      for (let y = c.y0; y < c.y1; y += 2) { at(c.x0 - 7, y); at(c.x1 + 6, y); }
      return paper > ring * 0.55;
    });
    const thick = dilate(erode(m, w, h, 1), w, h, 1);
    return ok.map((c) => {
      const pad = 14, x0 = Math.max(0, c.x0 - pad), y0 = Math.max(0, c.y0 - pad), x1 = Math.min(w, c.x1 + pad), y1 = Math.min(h, c.y1 + pad);
      const bw = x1 - x0, bh = y1 - y0, a = new Uint8Array(bw * bh), seed = new Uint8Array(bw * bh);
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
        const p = (y + y0) * w + x + x0; seed[y * bw + x] = lab[p] === c.id ? 1 : 0;
        a[y * bw + x] = seed[y * bw + x] || (thick[p] && (!lab[p] || lab[p] === c.id)) ? 1 : 0;
      }
      const g = components(a, bw, bh), keep = new Set(); // 스티커 밖으로 살짝 나온 숫자·그림도 함께
      for (let i = 0; i < a.length; i++) if (seed[i]) keep.add(g.lab[i]);
      for (let i = 0; i < a.length; i++) a[i] = keep.has(g.lab[i]) ? 1 : 0;
      return { x0, y0, x1, y1, mask: fillHoles(a, bw, bh), paper: pc };
    });
  };
  let found = run(diff);
  if (found.length < 2) { const f2 = run(fillHoles(diff, w, h)); if (f2.length > found.length) found = f2; }
  found.sort((a, b) => (a.y0 + a.y1) - (b.y0 + b.y1) || a.x0 - b.x0);
  return found.slice(0, 20);
}

// 손가락으로 두른 네모 → 그 안의 그림(둘레 색과 다른 부분)을 찾는다. 배경이 복잡하면 부드러운 동그라미로.
export function fromBox(st, bx) {
  const { px, mw: w, mh: h } = st;
  const x0 = clamp(Math.round(bx.x0), 1, w - 12), y0 = clamp(Math.round(bx.y0), 1, h - 12);
  const x1 = clamp(Math.round(bx.x1), x0 + 10, w - 1), y1 = clamp(Math.round(bx.y1), y0 + 10, h - 1), bw = x1 - x0, bh = y1 - y0;
  const edge = [];
  for (let x = x0; x < x1; x += 2) edge.push(y0 * w + x, (y1 - 1) * w + x);
  for (let y = y0; y < y1; y += 2) edge.push(y * w + x0, y * w + x1 - 1);
  const med = [0, 1, 2].map((c) => edge.map((p) => px[p * 4 + c]).sort((a, b) => a - b)[edge.length >> 1]);
  const far = (p) => Math.max(...[0, 1, 2].map((c) => Math.abs(px[p * 4 + c] - med[c])));
  const flat = edge.filter((p) => far(p) < 26).length / edge.length;
  if (flat > 0.8) {
    let a = new Uint8Array(bw * bh);
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) a[y * bw + x] = far((y + y0) * w + x + x0) > 26 ? 1 : 0;
    a = erode(fillHoles(dilate(a, bw, bh, 2), bw, bh), bw, bh, 2);
    const n = a.reduce((s, v) => s + v, 0);
    if (n > bw * bh * 0.08) return { x0, y0, x1, y1, mask: a };
  }
  return { x0, y0, x1, y1, mask: null };
}

/* ---------- 떼어 내기 ---------- */
// 그림에서 조각(sprite)을 오려 내고, 뗀 자리를 둘레 색으로 메운 종이(clean)를 만든다
export function build(st, regions) {
  const k = st.pic.width / st.mw, clean = mk(st.pic.width, st.pic.height), cg = clean.getContext('2d');
  cg.drawImage(st.pic, 0, 0);
  const sprites = regions.map((r) => {
    const pad = 12, x0 = Math.max(0, r.x0 - pad), y0 = Math.max(0, r.y0 - pad), x1 = Math.min(st.mw, r.x1 + pad), y1 = Math.min(st.mh, r.y1 + pad);
    const w = x1 - x0, h = y1 - y0, X = x0 * k, Y = y0 * k, W = w * k, H = h * k;
    const alpha = mk(w, h), ag = alpha.getContext('2d');
    let m = null;
    if (r.mask) {
      m = new Uint8Array(w * h); const rw = r.x1 - r.x0;
      for (let y = 0; y < r.y1 - r.y0; y++) for (let x = 0; x < rw; x++) m[(y + r.y0 - y0) * w + x + r.x0 - x0] = r.mask[y * rw + x];
      const d = dilate(m, w, h, 1), id = ag.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { // 가장자리만 살짝 부드럽게
        let s = 0, n = 0;
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = x + i, b = y + j; if (a >= 0 && b >= 0 && a < w && b < h) { s += d[b * w + a]; n++; } }
        id.data[(y * w + x) * 4 + 3] = (s / n) * 255;
      }
      ag.putImageData(id, 0, 0);
    } else {
      ag.translate(w / 2, h / 2); ag.scale(w / 2, h / 2);
      const g = ag.createRadialGradient(0, 0, 0.62, 0, 0, 1); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ag.fillStyle = g; ag.fillRect(-1, -1, 2, 2);
    }
    const cut = mk(W, H), g = cut.getContext('2d');
    g.drawImage(st.pic, X, Y, W, H, 0, 0, cut.width, cut.height);
    g.globalCompositeOperation = 'destination-in'; g.imageSmoothingQuality = 'high'; g.drawImage(alpha, 0, 0, cut.width, cut.height);

    if (m) patch(st, cg, m, x0, y0, w, h, k, r.paper);
    const sp = m ? splitParts(cut) : { cut, parts: [] };
    return { cut: sp.cut, X, Y, W, H, soft: !m, parts: sp.parts };
  });
  return { clean, sprites };
}

// 스티커 안의 숫자·글자·작은 그림(버스 등)을 따로 떼어 낸다. 바탕색이 고르지 않은 스티커는 통째로 둔다.
function splitParts(cut) {
  const w = cut.width, h = cut.height, rc = mk(w, h), g = rc.getContext('2d', { willReadFrequently: true });
  g.drawImage(cut, 0, 0);
  const id = g.getImageData(0, 0, w, h), d = id.data, N = w * h;
  if (w < 40 || h < 40) return { cut, parts: [] };
  const solid = new Uint8Array(N), bins = new Map(); let n = 0;
  for (let p = 0; p < N; p++) if (d[p * 4 + 3] > 250) {
    solid[p] = 1; n++;
    const q = p * 4, key = ((d[q] >> 4) << 8) | ((d[q + 1] >> 4) << 4) | (d[q + 2] >> 4), v = bins.get(key) || [0, 0, 0, 0];
    v[0]++; v[1] += d[q]; v[2] += d[q + 1]; v[3] += d[q + 2]; bins.set(key, v);
  }
  let b = null; for (const v of bins.values()) if (!b || v[0] > b[0]) b = v;
  if (!b) return { cut, parts: [] };
  const base = [b[1] / b[0], b[2] / b[0], b[3] / b[0]], inner = erode(solid, w, h, Math.max(3, Math.round(Math.min(w, h) * 0.03)));
  const ink = new Uint8Array(N); let flat = 0;
  for (let p = 0; p < N; p++) if (solid[p]) {
    const q = p * 4, f = Math.max(Math.abs(d[q] - base[0]), Math.abs(d[q + 1] - base[1]), Math.abs(d[q + 2] - base[2]));
    if (f > 40) ink[p] = 1; else flat++;
  }
  if (flat < n * 0.4) return { cut, parts: [] };
  const { lab, list } = components(dilate(ink, w, h, 2), w, h), bad = new Set();
  for (let p = 0; p < N; p++) if (lab[p] && !inner[p] && ink[p]) bad.add(lab[p]); // 가장자리에 걸친 무늬는 그대로
  const ok = list.filter((c) => !bad.has(c.id) && c.area > n * 0.008 && c.area < n * 0.45).sort((a, c) => c.area - a.area).slice(0, 12).sort((a, c) => a.x0 - c.x0);
  const parts = ok.map((c) => {
    const x0 = Math.max(0, c.x0 - 1), y0 = Math.max(0, c.y0 - 1), bw = Math.min(w, c.x1 + 1) - x0, bh = Math.min(h, c.y1 + 1) - y0;
    const img = mk(bw, bh), ig = img.getContext('2d'), o = ig.createImageData(bw, bh); let vivid = 0, cnt = 0;
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
      const p = (y + y0) * w + x + x0; if (lab[p] !== c.id) continue;
      const i = (y * bw + x) * 4, q = p * 4; let near = 0;
      for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) if (lab[p + j * w + k] === c.id) near++;
      o.data[i] = d[q]; o.data[i + 1] = d[q + 1]; o.data[i + 2] = d[q + 2]; o.data[i + 3] = near === 9 ? 255 : near * 22;
      if (ink[p]) { cnt++; const mx = Math.max(d[q], d[q + 1], d[q + 2]), mn = Math.min(d[q], d[q + 1], d[q + 2]); if (mx - mn > 70) vivid++; }
    }
    ig.putImageData(o, 0, 0);
    return { img, x: x0, y: y0, w: bw, h: bh, icon: c.area > n * 0.05 && vivid > cnt * 0.3 && bw > h * 0.18 };
  });
  const gone = new Set(ok.map((c) => c.id)), hole = new Uint8Array(N); // 뗀 자리는 스티커 색으로 메움
  for (let p = 0; p < N; p++) if (gone.has(lab[p])) { hole[p] = 1; for (let c = 0; c < 3; c++) d[p * 4 + c] = base[c]; }
  for (let it = 0; it < 24; it++) for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const p = y * w + x; if (!hole[p]) continue;
    for (let c = 0; c < 3; c++) d[p * 4 + c] = (d[(p - 1) * 4 + c] + d[(p + 1) * 4 + c] + d[(p - w) * 4 + c] + d[(p + w) * 4 + c]) / 4;
  }
  const out = mk(w, h); out.getContext('2d').putImageData(id, 0, 0); // 새 판에 그려야 영상 만들 때 빠르다
  return { cut: out, parts };
}

function patch(st, cg, m, x0, y0, w, h, k, paper) { // 뗀 자리를 둘레 색으로 이어 메움
  const hole = dilate(m, w, h, 6), f = new Float32Array(w * h * 3); let n = 0; const avg = [0, 0, 0];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = y * w + x, q = ((y + y0) * st.mw + x + x0) * 4;
    if (!hole[p]) {
      // 종이 위 스티커라면 옆 숫자·달력 줄 색이 번지지 않게 종이색으로 바꿔 둔다
      const ink = paper && [0, 1, 2].some((c) => Math.abs(st.px[q + c] - paper[c]) > 14);
      n++; for (let c = 0; c < 3; c++) { const v = ink ? paper[c] : st.px[q + c]; f[p * 3 + c] = v; avg[c] += v; }
    }
  }
  if (!n) return;
  // 둘레에서 가장 흔한 색을 바탕으로 두고 가장자리 색으로 번지게
  for (let p = 0; p < w * h; p++) if (hole[p]) for (let c = 0; c < 3; c++) f[p * 3 + c] = avg[c] / n;
  for (let it = 0; it < 160; it++) for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
    const y = it & 1 ? h - 1 - yy : yy, x = it & 1 ? w - 1 - xx : xx, p = y * w + x;
    if (!hole[p]) continue;
    const a = p - (x > 0 ? 1 : 0), b = p + (x < w - 1 ? 1 : 0), c = p - (y > 0 ? w : 0), d = p + (y < h - 1 ? w : 0);
    for (let i = 0; i < 3; i++) f[p * 3 + i] = (f[a * 3 + i] + f[b * 3 + i] + f[c * 3 + i] + f[d * 3 + i]) / 4;
  }
  if (paper) { // 스티커에 가려졌던 달력 줄: 양쪽에 같은 색 줄이 있으면 이어 그린다
    const col = (p) => { const q = (((p / w) | 0) + y0) * st.mw * 4 + ((p % w) + x0) * 4; return [st.px[q], st.px[q + 1], st.px[q + 2]]; };
    const ink = (a) => Math.max(...a.map((v, i) => Math.abs(v - paper[i])));
    const join = (len, n2, at) => { for (let j = 0; j < n2; j++) {
      let a = -1, b = -1; for (let i = 0; i < len; i++) if (hole[at(i, j)]) { if (a < 0) a = i; b = i; }
      if (a < 5 || b < 0 || b > len - 6) continue;
      const L = [1, 3, 5].map((v) => col(at(a - v, j))), R = [1, 3, 5].map((v) => col(at(b + v, j)));
      if (![...L, ...R].every((c) => ink(c) > 12) || Math.max(...L[0].map((v, i) => Math.abs(v - R[0][i]))) > 40) continue;
      for (let i = a; i <= b; i++) if (hole[at(i, j)]) for (let c = 0; c < 3; c++) f[at(i, j) * 3 + c] = (L[1][c] + R[1][c]) / 2;
    } };
    join(w, h, (i, j) => j * w + i); join(h, w, (i, j) => i * w + j);
  }
  const soft = dilate(m, w, h, 5), c = mk(w, h), g = c.getContext('2d'), id = g.createImageData(w, h);
  for (let p = 0; p < w * h; p++) { for (let i = 0; i < 3; i++) id.data[p * 4 + i] = f[p * 3 + i]; id.data[p * 4 + 3] = soft[p] ? 255 : 0; }
  g.putImageData(id, 0, 0);
  cg.imageSmoothingQuality = 'high'; cg.drawImage(c, x0 * k, y0 * k, w * k, h * k);
}

/* ---------- 움직임 ---------- */
export const MOVES = [['hop', '🐰 폴짝'], ['swing', '🔔 흔들'], ['pulse', '💓 두근'], ['drive', '🚌 부릉']];
export const EFFECTS = [['gold', '✨ 금빛 반짝이'], ['snow', '❄️ 눈'], ['petal', '🌸 매화 꽃잎'], ['none', '없음']];

const TAU = Math.PI * 2;
const bump = (u, s, d) => (u > s && u < s + d ? Math.sin(((u - s) / d) * Math.PI) : 0);
const back = (p) => 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2); // 튀어나오듯 커지기
const rnd = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

function star(g, x, y, r, a, col) {
  if (a <= 0 || r <= 0) return;
  g.save(); g.globalAlpha = Math.min(1, a); g.fillStyle = col; g.translate(x, y); g.beginPath();
  for (let i = 0; i < 8; i++) { const q = (i * TAU) / 8, k = i % 2 ? r * 0.28 : r; g.lineTo(Math.cos(q) * k, Math.sin(q) * k); }
  g.closePath(); g.fill(); g.restore();
}

// 장면: { st, clean, sprites, moves:[..], effect, intro }
export function drawAlive(g, sc, t) {
  const { st, clean, sprites, moves, effect, intro } = sc, n = sprites.length;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  g.drawImage(st.bg, 0, 0); g.drawImage(clean, st.ox, st.oy);
  const gap = Math.min(0.55, 3.2 / Math.max(1, n)), first = 0.5;
  const ready = intro ? first + n * gap + 0.5 : 0.4;      // 다 나타난 뒤부터 차례로 움직임
  const turn = Math.min(0.7, (ADUR - ready - 1.2) / Math.max(1, n) / 1.5), cycle = Math.max(2.2, n * turn + 0.6);
  sprites.forEach((s, i) => {
    let dx = 0, dy = 0, r = 0, sx = 1, sy = 1, a = 1, burst = -1;
    if (intro && !s.soft) {
      const p = (t - first - i * gap) / 0.55;
      if (p <= 0) return;
      if (p < 1) { sx = sy = Math.max(0.01, back(p)); a = Math.min(1, p * 3); }
      if (p < 2) burst = p / 2;
    }
    if (t > ready) {
      const lt = (t - ready) % cycle, u = lt - i * turn, z = s.soft ? 0.5 : 1;
      if (u > 0 && u < 1.3 && !s.soft) burst = u / 1.3;
      const mv = moves[i];
      if (mv === 'hop') { dy = -(44 * bump(u, 0, 0.5) + 20 * bump(u, 0.5, 0.35)) * z; sy = 1 + 0.05 * bump(u, 0, 0.5) - 0.06 * bump(u, 0.42, 0.16); sx = 2 - sy; }
      else if (mv === 'swing') { if (u > 0 && u < 1.4) r = 0.11 * z * Math.sin(u * 9) * (1 - u / 1.4); }
      else if (mv === 'pulse') { sx = sy = 1 + (0.13 * bump(u, 0, 0.45) + 0.09 * bump(u, 0.5, 0.45)) * z; }
      else if (mv === 'drive') { if (u > 0 && u < 1.4) { dx = 40 * z * Math.sin((u / 1.4) * TAU); dy = -5 * Math.abs(Math.sin(u * 14)); r = 0.02 * Math.sin((u / 1.4) * TAU); } }
      const b = 1 + 0.012 * (1 + Math.sin((t / 2.4 + i * 0.37) * TAU)) * Math.min(1, t - ready); sx *= b; sy *= b;
    }
    const px = st.ox + s.X + s.W / 2, py = st.oy + s.Y + s.H * 0.62;
    g.save(); g.globalAlpha = a; g.translate(px + dx, py + dy); g.rotate(r); g.scale(sx, sy);
    g.drawImage(s.cut, -s.W / 2, -s.H * 0.62, s.W, s.H);
    const pu = t > ready ? ((t - ready) % cycle) - i * turn - 0.1 : -1, wake = clamp(t - ready, 0, 1);
    s.parts.forEach((p, j) => { // 스티커 안의 그림은 부릉부릉, 글자는 차례로 폴짝
      const big = Math.min(s.W, s.H), at = 0.12 + 0.09 * j; let x = 0, y = 0, q = 0;
      if (p.icon) {
        x = wake * big * 0.035 * Math.sin((t / 1.1 + i * 0.3) * TAU) + big * 0.06 * bump(pu, 0, 0.7);
        y = -wake * big * 0.02 * Math.abs(Math.sin((t / 0.55 + i) * TAU / 2)) - big * 0.05 * bump(pu, 0.1, 0.4);
        q = wake * 0.05 * Math.sin((t / 1.1 + i * 0.3) * TAU);
      } else y = -big * 0.045 * bump(pu, at, 0.42);
      g.save(); g.translate(-s.W / 2 + p.x + p.w / 2 + x, -s.H * 0.62 + p.y + p.h + y); g.rotate(q); g.drawImage(p.img, -p.w / 2, -p.h); g.restore();
    });
    g.restore();
    if (burst >= 0 && burst < 1) for (let j = 0; j < 10; j++) {
      const q = (j * TAU) / 10 - 0.3, e = 1 - Math.pow(1 - burst, 3), kx = s.W / 2 + 4 + 34 * e, ky = s.H / 2 + 4 + 34 * e;
      star(g, st.ox + s.X + s.W / 2 + Math.cos(q) * kx, st.oy + s.Y + s.H / 2 + Math.sin(q) * ky, j % 2 ? 12 : 19, Math.sin(burst * Math.PI), j % 2 ? '#ff8fa3' : '#f0ac22');
    }
  });
  // 화면 전체 꾸밈 (10초가 끝나고 다시 시작해도 이어지게 정수 번 반복)
  if (effect === 'gold') for (let i = 0; i < 26; i++) {
    const v = Math.max(0, Math.sin((t / ADUR * (2 + (i % 3)) + rnd(i)) * TAU));
    star(g, rnd(i + 50) * AW, rnd(i + 90) * AH, 10 + 14 * rnd(i + 7), v * v * 0.95, i % 4 ? '#ffd45e' : '#fff6d8');
  } else if (effect === 'snow' || effect === 'petal') for (let i = 0; i < 38; i++) {
    const f = (t / ADUR * (1 + (i % 2)) + rnd(i)) % 1, x = rnd(i + 50) * AW + 34 * Math.sin((f * 2 + rnd(i + 3)) * TAU), y = f * (AH + 80) - 40, z = 5 + 8 * rnd(i + 20);
    g.save(); g.translate(x, y);
    if (effect === 'snow') { g.globalAlpha = 0.85; g.fillStyle = '#fff'; g.shadowColor = 'rgba(90,120,160,.55)'; g.shadowBlur = 5; g.beginPath(); g.arc(0, 0, z, 0, TAU); g.fill(); }
    else { g.globalAlpha = 0.9; g.rotate((f * 3 + rnd(i)) * TAU); g.fillStyle = i % 3 ? '#ffb3c4' : '#ff8fa8'; g.beginPath(); g.ellipse(0, 0, z * 1.5, z * 0.9, 0, 0, TAU); g.fill(); }
    g.restore();
  }
}

/* ---------- 영상으로 저장 ---------- */
export async function exportAlive(sc, onProgress) {
  const { Output, Mp4OutputFormat, BufferTarget, CanvasSource, canEncodeVideo } = await import('mediabunny');
  const c = mk(AW, AH), g = c.getContext('2d'), n = ADUR * AFPS;
  let fast = false;
  try { fast = typeof VideoEncoder !== 'undefined' && (await canEncodeVideo('avc', { width: AW, height: AH })); } catch {}
  if (fast) {
    const target = new BufferTarget(), out = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target });
    const src = new CanvasSource(c, { codec: 'avc', bitrate: 8_000_000, keyFrameInterval: 2 });
    out.addVideoTrack(src, { frameRate: AFPS });
    await out.start();
    for (let f = 0; f < n; f++) { drawAlive(g, sc, f / AFPS); await src.add(f / AFPS, 1 / AFPS); if (f % 8 === 0) onProgress(f / n); }
    await out.finalize();
    return new Blob([target.buffer], { type: 'video/mp4' });
  }
  // 오래된 휴대폰: 10초 동안 그대로 녹화
  const mime = ['video/mp4;codecs=avc1', 'video/mp4'].find((x) => window.MediaRecorder && MediaRecorder.isTypeSupported(x));
  if (!mime || !c.captureStream) throw new Error('이 휴대폰(브라우저)은 영상 만들기를 지원하지 않아요. 크롬이나 사파리를 최신으로 바꾼 뒤 다시 해 주세요.');
  drawAlive(g, sc, 0);
  const rec = new MediaRecorder(c.captureStream(AFPS), { mimeType: mime, videoBitsPerSecond: 8_000_000 }), parts = [];
  rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
  const done = new Promise((r) => (rec.onstop = r)); rec.start(500);
  const t0 = performance.now();
  await new Promise((res) => { const tick = () => { const t = (performance.now() - t0) / 1000; if (t >= ADUR) return res(); drawAlive(g, sc, t); onProgress(t / ADUR); requestAnimationFrame(tick); }; tick(); });
  rec.stop(); await done;
  return new Blob(parts, { type: 'video/mp4' });
}
