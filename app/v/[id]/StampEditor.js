'use client';
import { useEffect, useRef, useState } from 'react';
import { SW, SH, drawName } from '../../stamped';

const KEY = (t) => `stamp:${t.id}`;

export default function StampEditor({ t }) {
  const [name, setNameRaw] = useState(t.nameDef);
  const [caption, setCaption] = useState(t.caption);
  const [tag, setTag] = useState(t.nameDef.replace(/\s+/g, ''));
  const [job, setJob] = useState(null);
  const [copied, setCopied] = useState(false);
  const [fontOk, setFontOk] = useState(false);
  const ovRef = useRef(null);
  const vRef = useRef(null);
  const [playing, setPlaying] = useState(false);

  // 지난번에 적은 이름·글 불러오기
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY(t)) || 'null');
      if (s) { setNameRaw(s.name ?? t.nameDef); setCaption(s.caption ?? t.caption); setTag(s.tag ?? tag); }
    } catch {}
    document.fonts.load(`40px PretendardB`).then(() => setFontOk(true), () => setFontOk(true));
  }, []); // eslint-disable-line
  useEffect(() => {
    try { localStorage.setItem(KEY(t), JSON.stringify({ name, caption, tag })); } catch {}
  }, [name, caption, tag, t]);

  // 미리보기: 영상 위에 이름만 얹어 그림 (저장과 같은 함수)
  useEffect(() => {
    const c = ovRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx.setTransform(c.width / SW, 0, 0, c.width / SW, 0, 0);
    ctx.clearRect(0, 0, SW, SH);
    drawName(ctx, t, name);
  }, [name, fontOk, t]);

  // 이름을 바꾸면 게시물 글의 #해시태그도 같이
  const setName = (v) => {
    setJob(null);
    setNameRaw(v);
    const nv = v.replace(/[\s#]+/g, '');
    if (!nv) return;
    const esc = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp('#' + esc + '(?=\\s|$)', 'g');
    if (re.test(caption)) { setCaption(caption.replace(re, '#' + nv)); setTag(nv); }
  };

  const make = async () => {
    if (!name.trim() || name.trim() === t.nameDef) {
      if (!confirm(`어린이집 이름이 「${name || '(비어 있음)'}」이에요. 이대로 만들까요?`)) return;
    }
    let lock = null;
    try { lock = await navigator.wakeLock?.request('screen'); } catch {}
    setJob({ p: 0, step: 'down' });
    try {
      const mod = await import('../../stampExport');
      if (!(await mod.supportsStamp())) throw new Error('이 휴대폰(브라우저)은 영상 만들기를 지원하지 않아요. 크롬이나 사파리를 최신으로 바꾼 뒤 다시 해 주세요.');
      // 1) 원본 영상 받기
      const res = await fetch(t.video);
      if (!res.ok) throw new Error('영상을 받지 못했어요. 인터넷 연결을 확인해 주세요.');
      const total = +res.headers.get('content-length') || 0;
      const reader = res.body.getReader();
      const parts = []; let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value); got += value.length;
        if (total) setJob({ p: (got / total) * 0.15, step: 'down' });
      }
      const base = new Blob(parts, { type: 'video/mp4' });
      // 2) 이름 넣어 새로 만들기
      const blob = await mod.stampVideo({ t, base, name, onProgress: (p) => setJob({ p: 0.15 + p * 0.85, step: 'make' }) });
      const fname = `${(name || '릴스').replace(/[\\/:*?"<>|\s]/g, '')}_심심해_릴스.mp4`;
      setJob({ url: URL.createObjectURL(blob), file: new File([blob], fname, { type: 'video/mp4' }), name: fname });
      setTimeout(() => document.querySelector('.result')?.scrollIntoView({ behavior: 'smooth' }), 100);
    } catch (e) {
      console.error(e);
      setJob({ err: String((e && e.message) || e) });
    } finally {
      try { lock && lock.release(); } catch {}
    }
  };

  const canShare = job?.file && typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [job.file] });
  const busy = job && 'p' in job;

  return (
    <main className="wrap">
      <header className="top">
        <a href="/" className="back">← 처음</a>
        <h1>🎬 {t.title}</h1>
        <p className="safe">🔒 영상은 이 휴대폰 안에서 만들어지고 인터넷 어디에도 올라가지 않아요.</p>
      </header>

      <section className="steps">
        <b>이렇게 하세요</b>
        <ol>
          <li>우리 어린이집 이름을 적어요</li>
          <li>맨 아래 <b>🎬 영상 만들기</b>를 누르고 기다려요 (1~3분)</li>
          <li><b>사진첩에 저장</b> → 아래 게시물 글을 복사해 인스타그램에 올려요</li>
        </ol>
      </section>

      <section className="nameBox">
        <label htmlFor="kname">🏫 우리 어린이집 이름</label>
        <input id="kname" value={name} placeholder={t.nameDef}
          onFocus={(e) => { if (name === t.nameDef) e.target.select(); }}
          onChange={(e) => setName(e.target.value)} />
        <div className="hint">영상 맨 아래와 게시물 글의 #해시태그가 함께 바뀌어요.</div>
      </section>

      <section className="player">
        <div className="playerBox stampBox">
          <video ref={vRef} src={t.video} poster={t.cover} playsInline preload="metadata"
            onClick={() => (playing ? vRef.current.pause() : vRef.current.play())}
            onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
          <canvas ref={ovRef} width={540} height={960} className="stampOverlay" />
          {!playing && <button className="playBig" onClick={() => vRef.current.play()} aria-label="재생">▶</button>}
        </div>
        <div className="hint">▶ 눌러 미리 보세요(소리 나요). 영상 아래쪽에 우리 원 이름이 들어가요.</div>
      </section>

      <section className="caption">
        <b>📝 게시물에 쓸 글</b>
        <textarea value={caption} rows={14} onChange={(e) => setCaption(e.target.value)} />
        <button className="btn" onClick={async () => {
          try { await navigator.clipboard.writeText(caption); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { alert('복사가 안 돼요. 글을 길게 눌러 복사해 주세요.'); }
        }}>{copied ? '✅ 복사했어요' : '📋 글 복사하기'}</button>
      </section>

      {job?.url && (
        <section className="result">
          <b>✅ 영상이 완성됐어요!</b>
          <video src={job.url} controls playsInline />
          <div className="row">
            {canShare && <button className="btn primary big" onClick={async () => {
              try { await navigator.share({ files: [job.file], title: t.title }); } catch (e) { if (e?.name !== 'AbortError') alert('공유 창을 열 수 없어요. 「내려받기」를 눌러 주세요.'); }
            }}>📲 사진첩에 저장</button>}
            <a className={'btn big ' + (canShare ? '' : 'primary')} href={job.url} download={job.name}>⬇ 내려받기</a>
          </div>
          {canShare && <div className="hint">「사진첩에 저장」 → 「동영상 저장」을 누르세요.</div>}
        </section>
      )}

      <div className="spacer" />
      <footer className="saveBar">
        {busy ? (
          <>
            <div className="saveInfo">🎬 {job.step === 'down' ? '영상 받는 중…' : '이름 넣어 만드는 중…'} {Math.round(job.p * 100)}% — 다른 화면으로 가지 말고 기다려 주세요</div>
            <div className="bar"><i style={{ width: `${job.p * 100}%` }} /></div>
          </>
        ) : (
          <>
            <div className="saveInfo">{job?.err ? '⚠ 만들지 못했어요: ' + job.err : `영상 ${Math.floor(t.dur / 60)}분 ${Math.floor(t.dur % 60)}초 · 소리(해설·대사·배경음) 들어 있음`}</div>
            <div className="row">
              {job?.url ? (
                <button className="btn primary big" onClick={() => document.querySelector('.result')?.scrollIntoView({ behavior: 'smooth' })}>✅ 완성된 영상 보기·저장</button>
              ) : (
                <button className="btn primary big" disabled={!fontOk} onClick={make}>🎬 영상 만들기</button>
              )}
            </div>
          </>
        )}
      </footer>
    </main>
  );
}
