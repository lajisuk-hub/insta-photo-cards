'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PW, PH, STEP_MS, PENS, loadPen, buildOverlay, drawMoving, isLight, photoRect } from '../../movingDraw';
import { fill } from '../../moving';
import { load, save } from '../../store';

function loadImg(src) {
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
}
// 휴대폰 사진은 크니까 긴 쪽 2000px로 줄여 둔다
async function fileToDataUrl(file) {
  const url = URL.createObjectURL(file);
  try {
    const im = await loadImg(url), s = Math.min(1, 2000 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.9);
  } finally { URL.revokeObjectURL(url); }
}
const clamp = (v) => Math.max(0, Math.min(1, v));
// 글씨 그리기는 무거워서 한 장씩 차례로
let queue = Promise.resolve();
const inTurn = (fn) => { const p = queue.then(fn, fn); queue = p.catch(() => {}); return p; };

function Card({ i, total, pg, page, light, pen, penOk, img, onText, onPick, onReset, onAdj, onColor }) {
  const cRef = useRef(null), inputRef = useRef(null), drag = useRef(null), ov = useRef(null);
  const [adjusting, setAdjusting] = useState(false);
  const [busy, setBusy] = useState(true);
  const live = useRef({});
  live.current = { img, adj: pg.adj };
  const key = JSON.stringify([page.pre, page.big, page.sub, light, pen]);

  // 글이나 글씨체가 바뀌면 꿈틀 그림 5장을 다시 만든다
  useEffect(() => {
    if (!penOk || light == null) return undefined;
    let alive = true;
    setBusy(true);
    const id = setTimeout(() => inTurn(async () => {
      if (!alive) return;
      const o = await buildOverlay(page, light, pen, 0.5);
      if (!alive) { o.free(); return; }
      if (ov.current) ov.current.free();
      ov.current = o; setBusy(false);
    }), 300);
    return () => { alive = false; clearTimeout(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, penOk]);
  useEffect(() => () => { if (ov.current) ov.current.free(); ov.current = null; }, []);

  // 화면에 보이는 장만 움직인다
  useEffect(() => {
    const c = cRef.current, ctx = c.getContext('2d');
    let on = true;
    const io = new IntersectionObserver((e) => { on = e[0].isIntersecting; });
    io.observe(c);
    const id = setInterval(() => {
      const { img: im, adj } = live.current;
      if (on && im) drawMoving(ctx, c.width, im, adj, ov.current, Math.floor(performance.now() / STEP_MS));
    }, STEP_MS / 2);
    return () => { clearInterval(id); io.disconnect(); };
  }, []);

  const down = (e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, fx: pg.adj.fx, fy: pg.adj.fy }; };
  const move = (e) => {
    if (!drag.current || !img) return;
    const s = PW / cRef.current.clientWidth, r = photoRect(img, pg.adj), gx = r.w - PW, gy = r.h - PH, d = drag.current;
    onAdj({ ...pg.adj, fx: gx > 1 ? clamp(d.fx - (e.clientX - d.x) * s / gx) : 0.5, fy: gy > 1 ? clamp(d.fy - (e.clientY - d.y) * s / gy) : 0.5 });
  };
  return (
    <section className="cardBox">
      <div className="cardHead"><b>{i + 1}번 <small>/ {total}장</small></b>
        <span className={'tag' + (pg.photo ? ' mine' : '')}>{busy ? '글씨 쓰는 중…' : pg.photo ? '내 사진' : '기본 사진'}</span></div>
      <div className="mvCard">
        <canvas ref={cRef} width={PW / 2} height={PH / 2} />
        {adjusting && <div className="sceneDrag" onPointerDown={down} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}><span>사진을 손가락으로 움직여요</span></div>}
      </div>
      {adjusting ? (
        <div className="adjust">
          <label>크기<input type="range" min="1" max="3" step="0.01" value={pg.adj.zoom} onChange={(e) => onAdj({ ...pg.adj, zoom: +e.target.value })} /></label>
          <button className="btn small" onClick={() => setAdjusting(false)}>✔ 다 됐어요</button>
        </div>
      ) : (
        <div className="row">
          <button className="btn primary" onClick={() => inputRef.current.click()}>📷 {pg.photo ? '다른 사진으로' : '내 사진 넣기'}</button>
          <button className="btn" onClick={() => setAdjusting(true)}>↔ 사진 위치</button>
          {pg.photo && <button className="btn" onClick={onReset}>↺ 기본 사진</button>}
          <button className="btn" onClick={onColor}>🖍 {light ? '흰 글씨로' : '남색 글씨로'}</button>
        </div>
      )}
      <details className="mvEdit">
        <summary>✏️ 글 고치기</summary>
        <div className="sceneEdit">
          <label>위 작은 글<textarea rows={2} value={page.pre} placeholder="비워도 돼요" onChange={(e) => onText({ pre: e.target.value })} /></label>
          <label>큰 글자<textarea rows={3} value={page.big} onChange={(e) => onText({ big: e.target.value })} /></label>
          <label>아래 작은 글<textarea rows={3} value={page.sub} placeholder="비워도 돼요" onChange={(e) => onText({ sub: e.target.value })} /></label>
          <div className="hint">엔터로 줄을 나눠요. 글자가 길면 저절로 작아져요.</div>
        </div>
      </details>
      <input ref={inputRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onPick(f); }} />
    </section>
  );
}

export default function MovingEditor({ t }) {
  const key = `moving:${t.id}:${t.ver}`;
  const freshPage = (p) => ({ photo: null, adj: { zoom: 1, fx: 0.5, fy: p.fy }, text: {}, color: null });
  const fresh = () => ({ name: '', month: '', pen: PENS[0].id, caption: null, pages: t.pages.map(freshPage) });
  const [st, setSt] = useState(fresh);
  const [loaded, setLoaded] = useState(false);
  const [penOk, setPenOk] = useState('');
  const [imgs, setImgs] = useState([]);
  const [job, setJob] = useState(null); // {p} 만드는 중 / {files} 완성 / {err}
  const [copied, setCopied] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    (async () => {
      const v = await load(key);
      if (v && Array.isArray(v.pages) && v.pages.length === t.pages.length) setSt({ ...fresh(), ...v, pen: PENS.some((p) => p.id === v.pen) ? v.pen : PENS[0].id }); // 없어진 글씨체를 골라 뒀으면 첫 글씨체로
      setLoaded(true); // 불러오기 전에는 절대 저장하지 않음
    })();
    setIos(/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!loaded) return undefined;
    const id = setTimeout(() => save(key, st), 400);
    return () => clearTimeout(id);
  }, [st, loaded, key]);
  useEffect(() => {
    if (!loaded) return undefined;
    let alive = true;
    const done = () => alive && setPenOk(st.pen);
    loadPen(st.pen).then(done, done);
    return () => { alive = false; };
  }, [st.pen, loaded]);

  const photoKey = st.pages.map((p) => (p.photo ? p.photo.length + p.photo.slice(-30) : '')).join('|');
  useEffect(() => {
    if (!loaded) return undefined;
    let alive = true;
    Promise.all(st.pages.map((p, i) => loadImg(p.photo || `/p/${t.id}/${t.pages[i].photo}`).catch(() => null))).then((a) => alive && setImgs(a));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photoKey, loaded]);

  // 화면에 나올 글 = 기본 글(또는 고친 글)에 원 이름·월을 넣은 것
  const pages = useMemo(() => t.pages.map((b, i) => {
    const e = st.pages[i].text, g = (k) => (e[k] != null ? e[k] : fill(b[k], st.name, st.month));
    return { pre: g('pre'), big: g('big'), sub: g('sub'), m: b.m, mp: b.mp, ms: b.ms };
  }), [st, t]);
  const lights = st.pages.map((p, i) => (p.color ? p.color === 'ink' : imgs[i] ? isLight(imgs[i], p.adj) : null));
  const caption = st.caption != null ? st.caption : fill(t.caption, st.name, st.month);

  const set = (patch) => { clear(); setSt((p) => ({ ...p, ...patch })); };
  const setPage = (i, fn) => { clear(); setSt((p) => ({ ...p, pages: p.pages.map((x, j) => (j === i ? { ...x, ...fn(x) } : x)) })); };
  const clear = () => setJob((j) => { if (j?.files) j.files.forEach((f) => URL.revokeObjectURL(f.url)); return null; });
  const pick = async (i, f) => {
    try { const photo = await fileToDataUrl(f); setPage(i, () => ({ photo, adj: { zoom: 1, fx: 0.5, fy: 0.5 }, color: null })); }
    catch { alert('이 사진은 열 수 없어요. 다른 사진을 골라 주세요.'); }
  };

  const making = job && 'p' in job;
  const ready = loaded && penOk === st.pen && imgs.length === t.pages.length && imgs.every(Boolean);
  const make = async () => {
    const miss = [!st.name.trim() && '어린이집 이름', !st.month && '몇 월'].filter(Boolean);
    if (miss.length && !confirm(`「${miss.join('」과 「')}」을 아직 안 정했어요. 00으로 나와도 이대로 만들까요?`)) return;
    let lock = null;
    try { lock = await navigator.wakeLock?.request('screen'); } catch {}
    setJob({ p: 0, n: 1 });
    try {
      const mod = await import('../../movingExport'), fast = await mod.supportsFast(), files = [], N = pages.length;
      for (let i = 0; i < N; i++) {
        const blob = await mod.exportPage({ page: pages[i], light: lights[i], pen: st.pen, img: imgs[i], adj: st.pages[i].adj, fast, onProgress: (p) => setJob({ p: (i + p) / N, n: i + 1, slow: !fast }) });
        const ext = blob.type.includes('mp4') ? 'mp4' : 'webm', name = `${i + 1}_${(st.name || '오리엔테이션').replace(/[\\/:*?"<>|\s]/g, '')}.${ext}`;
        files.push({ name, url: URL.createObjectURL(blob), file: new File([blob], name, { type: blob.type }) });
      }
      setJob({ files });
      setTimeout(() => document.querySelector('.result')?.scrollIntoView({ behavior: 'smooth' }), 100);
    } catch (e) { console.error(e); setJob({ err: String(e?.message || e) }); }
    finally { try { lock?.release(); } catch {} }
  };
  const files = job?.files;
  const canShare = files && navigator.canShare && navigator.canShare({ files: files.map((f) => f.file) });
  const shareAll = async () => {
    try { await navigator.share({ files: files.map((f) => f.file) }); }
    catch (e) { if (e?.name !== 'AbortError') alert('공유 창을 열 수 없어요. 아래에서 한 장씩 저장해 주세요.'); }
  };
  const downAll = async () => {
    for (const f of files) {
      const a = document.createElement('a'); a.href = f.url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
      await new Promise((r) => setTimeout(r, 900));
    }
  };

  return (
    <main className={making ? 'wrap making' : 'wrap'}>
      <header className="top">
        <a href="/" className="back">← 처음</a>
        <h1>✏️ {t.title}</h1>
        <p className="safe">🔒 사진은 이 휴대폰 안에서만 쓰이고 인터넷 어디에도 올라가지 않아요.</p>
      </header>
      <section className="steps">
        <b>이렇게 하세요</b>
        <ol>
          <li><b>어린이집 이름</b>과 <b>몇 월</b>인지 정해요</li>
          <li>마음에 드는 <b>글씨체</b>를 골라요</li>
          <li>바꾸고 싶은 장만 <b>📷 내 사진 넣기</b> (안 바꾸면 기본 사진 그대로)</li>
          <li>맨 아래 <b>🎬 영상 {t.pages.length}개 만들기</b> → 저장</li>
          <li>인스타그램 <b>게시물</b>에 1번부터 순서대로 골라 올려요 (릴스 아니에요)</li>
        </ol>
      </section>

      <section className="nameBox">
        <label htmlFor="kname">🏫 우리 어린이집 이름</label>
        <input id="kname" value={st.name} placeholder="예: 해오라기어린이집" onChange={(e) => set({ name: e.target.value })} />
        <div className="monthRow">
          <label htmlFor="kmonth">📅 오리엔테이션은</label>
          <select id="kmonth" value={st.month} onChange={(e) => set({ month: e.target.value })}>
            <option value="">몇 월?</option>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => <option key={m} value={String(m)}>{m}월경</option>)}
          </select>
        </div>
        <div className="hint">모든 장의 글과 게시물에 쓸 글이 함께 바뀌어요.</div>
      </section>

      <section className="nameBox">
        <label>🖊 글씨체 고르기</label>
        <div className="pens">
          {PENS.map((p) => (
            <button key={p.id} className={st.pen === p.id ? 'on' : ''} aria-pressed={st.pen === p.id} onClick={() => set({ pen: p.id })}><img src={`/fonts/s-${p.id}.png`} alt={p.name} /></button>
          ))}
        </div>
      </section>

      {t.pages.map((_, i) => (
        <Card key={i} i={i} total={t.pages.length} pg={st.pages[i]} page={pages[i]} light={lights[i]} pen={st.pen} penOk={penOk === st.pen} img={imgs[i]}
          onText={(p) => setPage(i, (x) => ({ text: { ...x.text, ...p } }))}
          onPick={(f) => pick(i, f)}
          onReset={() => setPage(i, () => ({ photo: null, adj: freshPage(t.pages[i]).adj, color: null }))}
          onAdj={(adj) => setPage(i, () => ({ adj }))}
          onColor={() => setPage(i, () => ({ color: lights[i] ? 'white' : 'ink' }))} />
      ))}

      <section className="caption">
        <b>✍️ 게시물에 쓸 글</b>
        <textarea value={caption} rows={12} onChange={(e) => setSt((p) => ({ ...p, caption: e.target.value }))} />
        <button className="btn" onClick={async () => {
          try { await navigator.clipboard.writeText(caption); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { alert('복사가 안 돼요. 글을 길게 눌러 복사해 주세요.'); }
        }}>{copied ? '✔ 복사했어요' : '📋 글 복사'}</button>
      </section>

      {files && (
        <section className="result">
          <b>✅ 영상 {files.length}개가 완성됐어요!</b>
          <div className="row">
            {canShare && <button className={'btn big ' + (ios ? 'primary' : '')} onClick={shareAll}>📲 {ios ? '사진첩에 모두 저장' : '공유하기'}</button>}
            <button className={'btn big ' + (ios && canShare ? '' : 'primary')} onClick={downAll}>⬇ {files.length}개 모두 내려받기</button>
          </div>
          <div className="hint">{ios && canShare ? `「사진첩에 모두 저장」 → 「비디오 ${files.length}개 저장」을 누르세요.` : '「여러 파일을 다운로드할까요?」라고 물으면 「허용」을 누르세요.'}</div>
          <div className="mvDone">
            {files.map((f, i) => (
              <div key={f.url}><video src={f.url + '#t=0.1'} muted loop playsInline autoPlay /><a className="btn" href={f.url} download={f.name}>⬇ {i + 1}번 저장</a></div>
            ))}
          </div>
        </section>
      )}
      <p className="credit">글씨체: 수성혜정체(대구 수성구) · 고령딸기체(고령군) · 와글와글체(고양어린이박물관) · 나눔손글씨 펜·서툰이야기·싱글데이(SIL 오픈 폰트 라이선스)</p>

      <div className="spacer" />
      <footer className="saveBar">
        {making ? (
          <>
            <div className="saveInfo">🎬 {t.pages.length}개 중 {job.n}번째 만드는 중… {Math.round(job.p * 100)}% · 다른 화면으로 가지 말고 기다려 주세요{job.slow ? ' (약 1분)' : ''}</div>
            <div className="bar"><i style={{ width: `${job.p * 100}%` }} /></div>
          </>
        ) : (
          <>
            <div className="saveInfo">{job?.err ? '⚠ 만들지 못했어요: ' + job.err : `한 장에 6초짜리 영상 ${t.pages.length}개 (내 사진 ${st.pages.filter((p) => p.photo).length}장)`}</div>
            <div className="row">
              {files ? <button className="btn primary big" onClick={() => document.querySelector('.result')?.scrollIntoView({ behavior: 'smooth' })}>✅ 완성된 영상 보기·저장</button>
                : <button className="btn primary big" disabled={!ready} onClick={make}>🎬 영상 {t.pages.length}개 만들기</button>}
            </div>
          </>
        )}
        {!making && <button className="reset" onClick={() => { if (confirm('넣은 사진과 고친 글을 모두 처음으로 되돌릴까요?')) { clear(); setSt(fresh()); } }}>처음으로 되돌리기</button>}
      </footer>
    </main>
  );
}
