'use client';
import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { RW, RH, drawFrame, totalDur, sceneStarts } from '../../reel';
import { load, save } from '../../store';
import { fileToDataUrl } from '../../photoFile';

function loadImg(src) {
  return new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = src;
  });
}
function makeVideoEl(blob) {
  return new Promise((res, rej) => {
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('playsinline', '');
    v.onloadeddata = () => res(v);
    v.onerror = () => rej(new Error('video'));
    v.src = URL.createObjectURL(blob);
    v.load();
  });
}
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// 장면 하나 (멈춘 그림 + 사진/영상 넣기 + 글 고치기)
function Scene({ i, sc, total, name, media, onText, onPick, onReset, onAdj, onStart, onSeek, onOff, canOff }) {
  const cRef = useRef(null);
  const inputRef = useRef(null);
  const drag = useRef(null);
  const [adjusting, setAdjusting] = useState(false);

  useEffect(() => {
    const c = cRef.current;
    if (!c || !media) return;
    const ctx = c.getContext('2d');
    const draw = () => { ctx.setTransform(c.width / RW, 0, 0, c.width / RW, 0, 0); drawFrame(ctx, {
      scenes: [sc], name, t: 0, still: true,
      media: () => media,
    }); };
    draw();
    // 영상은 시작 위치로 옮긴 뒤 다시 그림
    if (media.video) {
      const v = media.src;
      const h = () => draw();
      v.addEventListener('seeked', h);
      return () => v.removeEventListener('seeked', h);
    }
  }, [sc, name, media]);

  const kind = media?.kind;
  const onDown = (e) => {
    if (!adjusting) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, ox: media.adj.ox || 0, oy: media.adj.oy || 0, k: RW / e.currentTarget.clientWidth };
  };
  const onMove = (e) => {
    const d = drag.current;
    if (!d) return;
    onAdj({ ...media.adj, ox: d.ox + (e.clientX - d.x) * d.k, oy: d.oy + (e.clientY - d.y) * d.k });
  };

  if (sc.off) {
    return (
      <section className="sceneBox sceneOff">
        <div className="cardHead">
          <b>장면 {i + 1}{sc.m ? ` · ${sc.m}월` : ''} <small>— 영상에서 뺐어요</small></b>
          <button className="btn small" onClick={() => onOff(false)}>➕ 다시 넣기</button>
        </div>
      </section>
    );
  }

  return (
    <section className="sceneBox">
      <div className="cardHead">
        <b>장면 {i + 1}{sc.m ? ` · ${sc.m}월` : ''} <small>({sc.dur}초)</small></b>
        <span className={kind === 'default' ? 'tag' : 'tag mine'}>{kind === 'video' ? '내 영상' : kind === 'photo' ? '내 사진' : '기본 사진'}</span>
      </div>
      <div className="sceneRow">
        <div className="sceneThumb">
          <canvas ref={cRef} width={360} height={640} />
          {adjusting && (
            <div className="sceneDrag" onPointerDown={onDown} onPointerMove={onMove}
              onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}>
              <span>👆 움직이기</span>
            </div>
          )}
        </div>
        <div className="sceneEdit">
          {!(sc.cal && sc.m) && (
            <label>작은 글 (위)
              <input value={sc.small} placeholder="비워도 돼요" onChange={(e) => onText({ small: e.target.value })} />
            </label>
          )}
          <label>{sc.rise ? '제목' : sc.cal ? (sc.m ? `${sc.m}월 장에 쓸 글` : '큰 글') : '큰 글 (가운데)'}
            <textarea rows={sc.cal ? 3 : 2} value={sc.big} onChange={(e) => onText({ big: e.target.value })} />
          </label>
          {sc.body != null && (
            <label>본문 (한 줄씩 올라와요)
              <textarea rows={5} value={sc.body} onChange={(e) => onText({ body: e.target.value })} />
              {sc.body.includes('00어린이집') && <small>「00어린이집」은 맨 위에 적은 우리 원 이름으로 저절로 바뀌어요.</small>}
            </label>
          )}
          {sc.foot != null && (
            <label>맨 아래 작은 글
              <textarea rows={2} value={sc.foot} onChange={(e) => onText({ foot: e.target.value })} />
            </label>
          )}
        </div>
      </div>

      {adjusting ? (
        <div className="adjust">
          <label>크기
            <input type="range" min="1" max="3" step="0.01" value={media.adj.zoom || 1}
              onChange={(e) => onAdj({ ...media.adj, zoom: +e.target.value })} />
          </label>
          <button className="btn small" onClick={() => setAdjusting(false)}>✔ 다 됐어요</button>
        </div>
      ) : (
        <div className="row">
          <button className="btn primary" onClick={() => inputRef.current.click()}>📷 {kind === 'default' ? '내 사진·영상 넣기' : '다른 것으로'}</button>
          <button className="btn" onClick={() => setAdjusting(true)}>↔ 위치</button>
          {kind !== 'default' && <button className="btn" onClick={onReset}>↺ 기본 사진</button>}
          <button className="btn" onClick={onSeek}>▶ 여기부터 보기</button>
          <button className="btn" disabled={!canOff} onClick={() => onOff(true)}>🗑 이 장면 빼기</button>
        </div>
      )}
      {kind === 'video' && media.src.duration > sc.dur + 0.2 && (
        <div className="adjust">
          <label>영상 어디부터 {fmt(media.start)}
            <input type="range" min="0" max={Math.max(0, media.src.duration - sc.dur)} step="0.1" value={media.start}
              onChange={(e) => onStart(+e.target.value)} />
          </label>
        </div>
      )}
      {kind === 'video' && media.src.duration < sc.dur - 0.2 && (
        <div className="hint">영상이 {sc.dur}초보다 짧아서 끝 장면에서 잠깐 멈춰 보여요.</div>
      )}
      <input ref={inputRef} type="file" accept="image/*,video/*" hidden
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onPick(f); }} />
    </section>
  );
}

export default function ReelEditor({ t }) {
  const key = 'reel:' + t.id + ':' + t.ver;
  const vkey = (i) => `reelvid:${t.id}:${t.ver}:${i}`;
  const fresh = () => ({
    name: t.nameDef,
    caption: t.caption,
    tag: t.nameDef,
    scenes: t.scenes.map(({ photo, ...s }) => ({ ...s })),
    picks: t.scenes.map(() => ({ kind: 'default', photo: null, adj: { zoom: 1, ox: 0, oy: 0 }, start: 0 })),
  });
  const [st, setSt] = useState(fresh);
  const [loaded, setLoaded] = useState(false);
  const [fontOk, setFontOk] = useState(false);
  const [media, setMedia] = useState([]); // 장면마다 {kind, src, w, h, adj, photo, video, start}
  const [vblobs, setVblobs] = useState({}); // 장면 번호 → 영상 파일
  const [playing, setPlaying] = useState(false);
  const [now, setNow] = useState(2);
  const [job, setJob] = useState(null); // {p} 만드는 중 / {blob,url,file} 완성 / {err}
  const [copied, setCopied] = useState(false);
  const pcRef = useRef(null);
  const playRef = useRef({ raf: 0, t0: 0, from: 0 });

  // 뺀 장면(off)은 미리보기·영상에서 건너뛴다. on = 남은 장면의 원래 번호
  const on = useMemo(() => st.scenes.map((s, i) => (s.off ? -1 : i)).filter((i) => i >= 0), [st.scenes]);
  const act = useMemo(() => on.map((i) => st.scenes[i]), [on, st.scenes]);
  const total = totalDur(act);
  const starts = sceneStarts(act);

  // 예전에 고친 내용 불러오기 (불러오기 전에는 절대 저장하지 않음)
  useEffect(() => {
    (async () => {
      const v = await load(key);
      if (v && Array.isArray(v.scenes) && v.scenes.length === t.scenes.length) {
        const vb = {};
        for (let i = 0; i < v.picks.length; i++) {
          if (v.picks[i].kind === 'video') {
            const b = await load(vkey(i));
            if (b) vb[i] = b; else v.picks[i] = fresh().picks[i];
          }
        }
        setVblobs(vb);
        setSt({ ...fresh(), ...v });
      }
      setLoaded(true);
    })();
    Promise.all(['GowunB', ...(t.scenes[0].cal ? ['pen-nanumpen'] : [])].map((f) => document.fonts.load(`80px ${f}`, '가나다'))).then(() => setFontOk(true), () => setFontOk(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const id = setTimeout(() => save(key, st), 400);
    return () => clearTimeout(id);
  }, [st, loaded, key]);

  // 장면마다 그림·영상 준비
  const mediaKey = st.picks.map((p, i) => p.kind + (p.kind === 'photo' ? p.photo.length + p.photo.slice(-30) : '') + (p.kind === 'video' ? (vblobs[i]?.size || 0) : '')).join('|');
  useEffect(() => {
    if (!loaded) return;
    let alive = true;
    (async () => {
      const arr = await Promise.all(st.picks.map(async (p, i) => {
        try {
          if (p.kind === 'video' && vblobs[i]) {
            const v = await makeVideoEl(vblobs[i]);
            v.currentTime = p.start || 0;
            return { kind: 'video', video: true, src: v, w: v.videoWidth, h: v.videoHeight, start: p.start || 0 };
          }
          const im = await loadImg(p.kind === 'photo' ? p.photo : `/r/${t.id}/${t.scenes[i].photo}`);
          return { kind: p.kind === 'photo' ? 'photo' : 'default', src: im, w: im.naturalWidth, h: im.naturalHeight, photo: true };
        } catch { return null; }
      }));
      if (!alive) { arr.forEach((m) => m?.video && URL.revokeObjectURL(m.src.src)); return; }
      setMedia((old) => { old.forEach((m) => m?.video && URL.revokeObjectURL(m.src.src)); return arr; });
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mediaKey, loaded]);

  // 위치·시작점은 다시 불러오지 않고 바로 반영
  const view = media.map((m, i) => (m ? { ...m, adj: st.picks[i].adj, start: st.picks[i].start || 0 } : null));
  const viewRef = useRef(view);
  viewRef.current = view;
  const stRef = useRef(st);
  stRef.current = st;
  const actRef = useRef({ on, act });
  actRef.current = { on, act };

  // 큰 미리보기 그리기
  const drawAt = useCallback((tt) => {
    const c = pcRef.current;
    if (!c) return;
    const s = stRef.current, a = actRef.current;
    const ctx = c.getContext('2d');
    ctx.setTransform(c.width / RW, 0, 0, c.width / RW, 0, 0);
    drawFrame(ctx, { scenes: a.act, name: s.name, t: tt, media: (k) => viewRef.current[a.on[k]] });
  }, []);
  useEffect(() => { if (!playing && fontOk) drawAt(Math.min(now, total)); });

  const stopVideos = () => viewRef.current.forEach((m) => m?.video && !m.src.paused && m.src.pause());
  const play = (from = 0) => {
    cancelAnimationFrame(playRef.current.raf);
    const { on: ons, act: sc } = actRef.current;
    const sts = sceneStarts(sc);
    const tot = totalDur(sc);
    playRef.current.t0 = performance.now();
    playRef.current.from = from >= tot - 0.1 ? 0 : from;
    setPlaying(true);
    const tick = () => {
      const tt = playRef.current.from + (performance.now() - playRef.current.t0) / 1000;
      if (tt >= tot) { stopVideos(); setPlaying(false); setNow(0); return; }
      viewRef.current.forEach((m, j) => {
        if (!m?.video) return;
        const v = m.src;
        const k = ons.indexOf(j);
        const vis = k >= 0 && tt >= sts[k] - 0.5 && tt < sts[k] + sc[k].dur;
        if (vis) {
          const want = m.start + Math.max(0, tt - sts[k]);
          if (Math.abs(v.currentTime - want) > 0.35 && want < v.duration) v.currentTime = want;
          if (v.paused) v.play().catch(() => {});
        } else if (!v.paused) v.pause();
      });
      drawAt(tt);
      setNow(tt);
      playRef.current.raf = requestAnimationFrame(tick);
    };
    playRef.current.raf = requestAnimationFrame(tick);
  };
  const pause = () => { cancelAnimationFrame(playRef.current.raf); stopVideos(); setPlaying(false); };
  useEffect(() => () => cancelAnimationFrame(playRef.current.raf), []);

  const setPick = (i, patch) => setSt((p) => ({ ...p, picks: p.picks.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
  const setScene = (i, patch) => { setJob(null); setSt((p) => ({ ...p, scenes: p.scenes.map((x, j) => (j === i ? { ...x, ...patch } : x)) })); };

  const pick = async (i, f) => {
    setJob(null);
    if (f.type.startsWith('video/') || /\.(mov|mp4|m4v|webm|3gp)$/i.test(f.name)) {
      try { await makeVideoEl(f).then((v) => URL.revokeObjectURL(v.src)); } catch { alert('이 영상은 열 수 없어요. 다른 영상을 골라 주세요.'); return; }
      await save(vkey(i), f);
      setVblobs((p) => ({ ...p, [i]: f }));
      setPick(i, { kind: 'video', photo: null, adj: { zoom: 1, ox: 0, oy: 0 }, start: 0 });
    } else {
      try {
        const photo = await fileToDataUrl(f);
        setPick(i, { kind: 'photo', photo, adj: { zoom: 1, ox: 0, oy: 0 }, start: 0 });
      } catch { alert('고르신 사진이 열리지 않아 지금 사진을 그대로 두었어요. 이대로 저장하셔도 되고, 다른 사진을 고르셔도 돼요.'); }
    }
  };

  // 어린이집 이름: 영상 맨 아래 + 게시물 글의 #해시태그
  const setName = (v) => {
    setJob(null);
    setSt((p) => {
      const tag = p.tag || t.nameDef.replace(/\s+/g, '');
      const nv = v.replace(/[\s#]+/g, '');
      let caption = p.caption, ntag = tag;
      if (nv) {
        const esc = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp('#' + esc + '(?=\\s|$)', 'g');
        if (re.test(caption)) { caption = caption.replace(re, '#' + nv); ntag = nv; }
      }
      return { ...p, name: v, caption, tag: ntag };
    });
  };

  const make = async () => {
    pause();
    const s = stRef.current;
    if (!s.name.trim() || s.name.trim() === t.nameDef) {
      if (!confirm(`어린이집 이름이 「${s.name || '(비어 있음)'}」이에요. 이대로 만들까요?`)) return;
    }
    let lock = null;
    try { lock = await navigator.wakeLock?.request('screen'); } catch {}
    setJob({ p: 0 });
    try {
      const mod = await import('../../reelExport');
      const { on: ons, act: scenes } = actRef.current;
      const medias = ons.map((i) => {
        const p = s.picks[i];
        const m = viewRef.current[i];
        if (p.kind === 'video') return { kind: 'video', blob: vblobs[i], start: p.start || 0, dur: m?.src?.duration, adj: p.adj };
        return { kind: 'photo', def: p.kind === 'default', img: m?.src, adj: p.adj };
      });
      const fast = await mod.supportsFastExport();
      const fn = fast ? mod.exportReel : mod.exportReelRealtime;
      const blob = await fn({ scenes, name: s.name, medias, onProgress: (p) => setJob({ p, slow: !fast }) });
      const ext = blob.type.includes('mp4') ? 'mp4' : 'webm';
      const fname = `${(s.name || '릴스').replace(/[\\/:*?"<>|\s]/g, '')}_릴스.${ext}`;
      setJob({ blob, url: URL.createObjectURL(blob), file: new File([blob], fname, { type: blob.type }), name: fname });
    } catch (e) {
      console.error(e);
      setJob({ err: String(e && e.message || e) });
    } finally {
      try { lock && lock.release(); } catch {}
    }
  };

  const canShare = job?.file && typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [job.file] });
  const mine = on.filter((i) => st.picks[i].kind !== 'default').length;
  const k = starts.findIndex((s0, i) => now < s0 + act[i].dur);

  return (
    <main className="wrap">
      <header className="top">
        <a href="/" className="back">← 처음</a>
        <h1>🎬 {t.title}</h1>
        <p className="safe">🔒 사진·영상은 이 휴대폰 안에서만 쓰이고 인터넷 어디에도 올라가지 않아요.</p>
      </header>

      <section className="steps">
        <b>이렇게 하세요</b>
        <ol>
          <li>어린이집 이름을 적어요</li>
          <li>장면마다 <b>📷 내 사진·영상 넣기</b> (안 바꾸면 기본 사진 그대로)</li>
          <li>필요 없는 달(장면)은 <b>빼기</b>를 눌러 빼요</li>
          <li>글을 고치고 싶으면 장면 옆 글칸을 눌러 고쳐요</li>
          <li>맨 아래 <b>🎬 영상 만들기</b> → <b>사진첩에 저장</b></li>
        </ol>
      </section>

      <section className="nameBox">
        <label htmlFor="kname">🏫 우리 어린이집 이름</label>
        <input id="kname" value={st.name} placeholder={t.nameDef}
          onFocus={(e) => { if (st.name === t.nameDef) e.target.select(); }}
          onChange={(e) => setName(e.target.value)} />
        <div className="hint">영상 맨 아래와 게시물 글의 #해시태그가 함께 바뀌어요.</div>
      </section>

      <section className="nameBox pickBox">
        <b>{t.scenes.some((s) => s.m) ? '📅 영상에 넣을 달 고르기' : '🎞 영상에 넣을 장면 고르기'}</b>
        <div className="chips">
          {st.scenes.map((sc, i) => {
            const label = sc.m ? `${sc.m}월` : i === 0 ? '첫 장면' : i === st.scenes.length - 1 ? '끝 장면' : `장면 ${i + 1}`;
            return (
              <button key={i} className={'chip' + (sc.off ? '' : ' on')}
                disabled={!sc.off && on.length <= 1}
                onClick={() => { pause(); setNow(0); setScene(i, { off: !sc.off }); }}>
                {sc.off ? '' : '✔ '}{label}
              </button>
            );
          })}
        </div>
        <div className="hint">눌러서 빼거나 다시 넣어요. 뺀 달은 달력이 그냥 넘어가고, 남은 장면으로만 영상을 만들어요.</div>
      </section>

      <section className="player">
        <div className="playerBox">
          <canvas ref={pcRef} width={540} height={960} onClick={() => (playing ? pause() : play(now))} />
          {!playing && <button className="playBig" onClick={() => play(now)} aria-label="재생">▶</button>}
        </div>
        <div className="playerBar">
          <button className="btn small" onClick={() => (playing ? pause() : play(now))}>{playing ? '❚❚ 멈춤' : '▶ 미리 보기'}</button>
          <input type="range" min="0" max={total} step="0.05" value={now}
            onChange={(e) => { pause(); setNow(+e.target.value); }} />
          <span className="time">{fmt(now)} / {fmt(total)}</span>
        </div>
        <div className="hint">지금 장면 {(on[k] ?? on[on.length - 1]) + 1} · 음악은 인스타그램에 올릴 때 「오디오」에서 골라요.</div>
      </section>

      {st.scenes.map((sc, i) => (
        <Scene key={i} i={i} sc={sc} total={st.scenes.length} name={st.name} media={view[i]}
          onText={(p) => setScene(i, p)}
          onPick={(f) => pick(i, f)}
          onReset={() => { setJob(null); setPick(i, fresh().picks[i]); }}
          onAdj={(adj) => { setJob(null); setPick(i, { adj }); }}
          onStart={(v) => { setJob(null); setPick(i, { start: v }); const m = viewRef.current[i]; if (m?.video) m.src.currentTime = v; }}
          canOff={on.length > 1}
          onOff={(off) => { pause(); setNow(0); setScene(i, { off }); }}
          onSeek={() => { play(starts[on.indexOf(i)]); document.querySelector('.player')?.scrollIntoView({ behavior: 'smooth' }); }} />
      ))}

      <section className="caption">
        <b>✍️ 게시물에 쓸 글</b>
        <textarea value={st.caption} rows={10} onChange={(e) => setSt((p) => ({ ...p, caption: e.target.value }))} />
        <button className="btn" onClick={async () => {
          try { await navigator.clipboard.writeText(st.caption); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { alert('복사가 안 돼요. 글을 길게 눌러 복사해 주세요.'); }
        }}>{copied ? '✔ 복사했어요' : '📋 글 복사'}</button>
      </section>

      {job?.url && (
        <section className="result">
          <b>✅ 영상이 완성됐어요!</b>
          <video src={job.url} controls playsInline muted />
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
        {job && 'p' in job ? (
          <>
            <div className="saveInfo">🎬 영상 만드는 중… {Math.round(job.p * 100)}% — 다른 화면으로 가지 말고 기다려 주세요{job.slow ? ' (약 ' + Math.ceil(total) + '초 걸려요)' : ''}</div>
            <div className="bar"><i style={{ width: `${job.p * 100}%` }} /></div>
          </>
        ) : (
          <>
            <div className="saveInfo">{job?.err ? '⚠ 만들지 못했어요: ' + job.err : `영상 ${Math.round(total)}초 · 장면 ${act.length}개${act.length < st.scenes.length ? ` (${st.scenes.length - act.length}개 뺌)` : ''} (내 사진·영상 ${mine}개)`}</div>
            <div className="row">
              {job?.url ? (
                <button className="btn primary big" onClick={() => document.querySelector('.result')?.scrollIntoView({ behavior: 'smooth' })}>✅ 완성된 영상 보기·저장</button>
              ) : (
                <button className="btn primary big" disabled={!fontOk || media.length !== st.scenes.length || media.some((m) => !m)} onClick={make}>🎬 영상 만들기</button>
              )}
            </div>
          </>
        )}
        <button className="reset" onClick={() => {
          if (confirm('넣은 사진·영상과 고친 글을 모두 처음으로 되돌릴까요?')) { setJob(null); setVblobs({}); setSt(fresh()); }
        }}>처음으로 되돌리기</button>
      </footer>
    </main>
  );
}
