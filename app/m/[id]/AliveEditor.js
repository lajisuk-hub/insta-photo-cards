'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ALIVE, tidyList } from '../../aliveTpl';
import { fileToDataUrl } from '../../photoFile';
import { AW, AH, ADUR, MOVES, EFFECTS, prepare, detect, fromBox, build, drawAlive, exportAlive } from '../../alive';

const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

function Copy({ text, label }) {
  const [ok, setOk] = useState(false);
  return <button className="btn primary big" onClick={async () => {
    try { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1800); } catch { alert('복사가 안 돼요. 글을 길게 눌러 복사해 주세요.'); }
  }}>{ok ? '✅ 복사했어요' : label}</button>;
}

export default function AliveEditor({ id }) {
  const t = ALIVE[id], KEY = `alive:${id}`;
  const [name, setName] = useState('');
  const [list, setList] = useState('');
  const [st, setSt] = useState(null);         // 넣은 그림
  const [items, setItems] = useState([]);     // [{key, region, move, on}]
  const [sel, setSel] = useState(null);
  const [adding, setAdding] = useState(false);
  const [box, setBox] = useState(null);
  const [edit, setEdit] = useState(false);
  const [effect, setEffect] = useState('gold');
  const [intro, setIntro] = useState(true);
  const [busy, setBusy] = useState('');
  const [job, setJob] = useState(null);
  const cv = useRef(null), clock = useRef(0), start = useRef(null), seq = useRef(0);

  useEffect(() => { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) { setName(s.name || ''); setList(s.list || ''); } } catch {} }, [KEY]);
  useEffect(() => { try { if (name || list) localStorage.setItem(KEY, JSON.stringify({ name, list })); } catch {} }, [name, list, KEY]);

  const nm = name.trim() || t.nameDef;
  const tidy = tidyList(list.trim() ? list : t.listDef, t.year, t.month);
  const caption = t.caption(nm, tidy);

  const on = useMemo(() => items.filter((i) => i.on), [items]);
  const regions = on.map((i) => i.key).join();
  const built = useMemo(() => (st ? build(st, on.map((i) => i.region)) : null), [st, regions]); // eslint-disable-line
  const scene = useMemo(() => (built ? { st, ...built, moves: on.map((i) => i.move), effect, intro } : null), [built, on, effect, intro, st]);

  // 미리보기: 고르는 중이면 멈춘 그림, 아니면 계속 움직임
  useEffect(() => {
    const c = cv.current; if (!c || !scene) return;
    const g = c.getContext('2d'), buf = document.createElement('canvas'); buf.width = AW; buf.height = AH; const bg = buf.getContext('2d');
    let id = 0, last = performance.now();
    const paint = (time, still) => {
      if (still) { bg.setTransform(1, 0, 0, 1, 0, 0); bg.globalAlpha = 1; bg.drawImage(st.bg, 0, 0); bg.drawImage(st.pic, st.ox, st.oy); } else drawAlive(bg, scene, time);
      g.drawImage(buf, 0, 0, c.width, c.height);
    };
    if (edit) { paint(0, true); return; }
    const tick = (now) => { clock.current = (clock.current + Math.min(0.1, (now - last) / 1000)) % ADUR; last = now; paint(clock.current); id = requestAnimationFrame(tick); };
    paint(clock.current); id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [scene, edit, st]);

  const pick = async (e) => {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
    setBusy('그림에서 움직일 스티커를 찾는 중이에요…'); setJob(null); setSel(null); setAdding(false);
    try {
      const img = await loadImg(await fileToDataUrl(f));
      await new Promise((r) => setTimeout(r, 30));
      const s = prepare(img), found = detect(s);
      clock.current = 0; setSt(s); setEdit(found.length === 0); setAdding(found.length === 0);
      setItems(found.map((region, i) => ({ key: ++seq.current, region, move: MOVES[i % MOVES.length][0], on: true })));
    } catch (err) { console.error(err); alert('이 그림은 열 수 없어요. 챗GPT에서 그림을 다시 저장한 뒤 골라 주세요.'); }
    setBusy('');
  };
  const change = (fn) => { setJob(null); clock.current = 0; setItems(fn); };

  // 화면 좌표 → 찾기 계산 좌표
  const pos = (e) => {
    const r = cv.current.getBoundingClientRect(), k = st.mw / st.pic.width;
    return [(((e.clientX - r.left) / r.width) * AW - st.ox) * k, (((e.clientY - r.top) / r.height) * AH - st.oy) * k];
  };
  const down = (e) => { if (!edit) return; const p = pos(e); if (adding) { try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} start.current = p; setBox({ x0: p[0], y0: p[1], x1: p[0], y1: p[1] }); } };
  const norm = (a, b) => ({ x0: Math.min(a[0], b[0]), y0: Math.min(a[1], b[1]), x1: Math.max(a[0], b[0]), y1: Math.max(a[1], b[1]) });
  const move = (e) => { if (start.current) setBox(norm(start.current, pos(e))); };
  const up = (e) => {
    if (start.current) {
      const b = norm(start.current, pos(e)); start.current = null; setBox(null);
      if (b.x1 - b.x0 < 16 || b.y1 - b.y0 < 16) return;
      const it = { key: ++seq.current, region: fromBox(st, b), move: 'hop', on: true };
      change((v) => [...v, it]); setSel(it.key); setAdding(false); return;
    }
    if (!edit || adding) return;
    const [x, y] = pos(e), hit = items.find(({ region: r }) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1);
    setSel(hit ? hit.key : null);
  };
  const css = (r) => { const k = st.pic.width / st.mw; return { left: `${((r.x0 * k + st.ox) / AW) * 100}%`, top: `${((r.y0 * k + st.oy) / AH) * 100}%`, width: `${(((r.x1 - r.x0) * k) / AW) * 100}%`, height: `${(((r.y1 - r.y0) * k) / AH) * 100}%` }; };
  const cur = items.find((i) => i.key === sel);

  const make = async () => {
    let lock = null; try { lock = await navigator.wakeLock?.request('screen'); } catch {}
    setEdit(false); setJob({ p: 0 });
    try {
      const blob = await exportAlive(scene, (p) => setJob({ p }));
      const fname = `${nm.replace(/[\\/:*?"<>|\s]/g, '')}_1월일정_릴스.mp4`;
      setJob({ url: URL.createObjectURL(blob), file: new File([blob], fname, { type: 'video/mp4' }), name: fname });
      setTimeout(() => document.querySelector('.result')?.scrollIntoView({ behavior: 'smooth' }), 100);
    } catch (e) { console.error(e); setJob({ err: String(e?.message || e) }); }
    try { lock?.release(); } catch {}
  };
  const making = job && 'p' in job;
  const canShare = job?.file && navigator.canShare?.({ files: [job.file] });

  return (
    <main className="wrap">
      <header className="top">
        <a href="/" className="back">← 처음</a>
        <h1>🌅 {t.title} 릴스</h1>
        <p className="lead">챗GPT로 만든 일정 그림을 넣으면 <b>일정 스티커가 하나씩 나타나 움직여요.</b></p>
        <p className="safe">🔒 넣은 그림은 이 휴대폰 안에서만 쓰이고 인터넷 어디에도 올라가지 않아요.</p>
      </header>

      <section className="nameBox">
        <h2 className="stepT"><i>1</i> 챗GPT로 일정 그림 만들기</h2>
        <label htmlFor="nm">🏫 우리 어린이집 이름</label>
        <input id="nm" value={name} placeholder={t.nameDef} onChange={(e) => setName(e.target.value)} />
        <label htmlFor="ls" className="mt">📅 1월 일정 <small>한 줄에 하나씩, 날짜와 일정 (3~6개, 일정은 6글자 안쪽으로 짧게)</small></label>
        <textarea id="ls" rows={6} value={list} placeholder={t.listDef} onChange={(e) => setList(e.target.value)} />
        <div className="hint">「5 견학」처럼 적으면 요일을 넣어 드려요. 비워 두면 예시 일정이 들어가요.</div>
        <pre className="tidy">{tidy}</pre>
        <div className="row"><Copy text={t.prompt(nm, tidy)} label="📋 챗GPT 요청 글 복사하기" /></div>
        <div className="row"><a className="btn big" href="https://chatgpt.com/" target="_blank" rel="noreferrer">챗GPT 열기 → 붙여넣고 보내기</a></div>
        <div className="hint">그림이 나오면 <b>날짜와 글자가 맞는지</b> 꼭 확인하고 휴대폰에 저장하세요. 틀리면 「생일잔치를 14일 칸으로 옮겨 줘」처럼 다시 부탁하면 돼요.</div>
      </section>

      <section className="nameBox">
        <h2 className="stepT"><i>2</i> 그림을 넣어 움직이게 하기</h2>
        <label className={'btn big pickBtn ' + (st ? '' : 'primary')}>{st ? '🖼 다른 그림으로 바꾸기' : '🖼 저장한 그림 넣기'}
          <input type="file" accept="image/*" hidden onChange={pick} /></label>
        {busy && <p className="hint" role="status">{busy}</p>}
        {st && <>
          <div className="aliveBox">
            <canvas ref={cv} width={540} height={960} style={{ touchAction: adding ? 'none' : 'auto' }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { start.current = null; setBox(null); }} />
            {edit && items.map((i) => <span key={i.key} className={'pickRect' + (i.on ? '' : ' off') + (i.key === sel ? ' sel' : '')} style={css(i.region)}>{i.on ? '✓' : ''}</span>)}
            {box && <span className="pickRect sel" style={css(box)} />}
          </div>
          <p className="found">{on.length ? `✨ ${on.length}개가 움직여요` : '아직 움직이는 것이 없어요'}</p>
          {!edit ? <button className="btn big wide" onClick={() => { setEdit(true); setSel(null); }}>✋ 움직일 것 고르기·더하기</button> : (
            <div className="editBox">
              {adding ? <p><b>움직이고 싶은 그림을 손가락으로 네모나게 둘러 주세요.</b><br />복주머니나 학도 돼요.</p>
                : cur ? <>
                  <p><b>이 그림의 움직임</b></p>
                  <div className="row">{MOVES.map(([k, l]) => <button key={k} className={'btn small' + (cur.on && cur.move === k ? ' primary' : '')} onClick={() => change((v) => v.map((i) => (i.key === sel ? { ...i, move: k, on: true } : i)))}>{l}</button>)}
                    <button className="btn small" onClick={() => change((v) => v.map((i) => (i.key === sel ? { ...i, on: !i.on } : i)))}>{cur.on ? '✕ 안 움직이게' : '✓ 움직이게'}</button></div>
                </> : <p>네모를 누르면 움직임을 바꾸거나 뺄 수 있어요.</p>}
              <div className="row">
                <button className="btn small" onClick={() => { setAdding(!adding); setSel(null); }}>{adding ? '그만두기' : '＋ 움직일 곳 더하기'}</button>
                <button className="btn small primary" onClick={() => { setEdit(false); setAdding(false); clock.current = 0; }}>▶ 움직임 보기</button>
              </div>
            </div>)}
          <p className="optT">화면 꾸밈</p>
          <div className="row">{EFFECTS.map(([k, l]) => <button key={k} className={'btn small' + (effect === k ? ' primary' : '')} onClick={() => { setEffect(k); setJob(null); }}>{l}</button>)}</div>
          <label className="chk"><input type="checkbox" checked={intro} onChange={(e) => { setIntro(e.target.checked); setJob(null); clock.current = 0; }} /> 일정이 하나씩 나타나게 하기</label>
          <div className="row"><button className="btn primary big" disabled={!!making || !scene} onClick={make}>{making ? `🎬 만드는 중… ${Math.round(job.p * 100)}%` : '🎬 릴스 영상 만들기 (10초)'}</button></div>
          {making && <div className="bar"><i style={{ width: `${job.p * 100}%` }} /></div>}
          {making && <p className="hint">다 될 때까지 다른 화면으로 가지 말고 기다려 주세요.</p>}
          {job?.err && <p className="hint" role="alert">⚠ 만들지 못했어요: {job.err}</p>}
        </>}
      </section>

      {job?.url && <section className="result">
        <b>✅ 릴스 영상이 완성됐어요!</b>
        <video src={job.url} controls playsInline loop />
        <div className="row">
          {canShare && <button className="btn primary big" onClick={async () => { try { await navigator.share({ files: [job.file] }); } catch (e) { if (e?.name !== 'AbortError') alert('공유 창을 열 수 없어요. 「내려받기」를 눌러 주세요.'); } }}>📲 사진첩에 저장</button>}
          <a className={'btn big ' + (canShare ? '' : 'primary')} href={job.url} download={job.name}>⬇ 내려받기</a>
        </div>
        {canShare && <div className="hint">「사진첩에 저장」 → 「동영상 저장」을 누르세요.</div>}
      </section>}

      <section className="nameBox">
        <h2 className="stepT"><i>3</i> 인스타그램에 릴스로 올리기</h2>
        <ol className="upl">
          <li>아래 본문 글을 복사해요</li>
          <li>인스타그램 <b>＋ → 릴스</b> → 만든 영상 고르기</li>
          <li><b>오디오</b>에서 새해 느낌 음악 넣기 (이 영상은 소리가 없어요)</li>
          <li><b>커버 수정</b>에서 일정이 <b>모두 보이는 장면</b> 고르기</li>
          <li>글을 붙여넣고 <b>공유하기</b></li>
        </ol>
        <pre className="tidy cap">{caption}</pre>
        <div className="row"><Copy text={caption} label="📋 본문 글 복사하기" /></div>
      </section>
    </main>
  );
}
