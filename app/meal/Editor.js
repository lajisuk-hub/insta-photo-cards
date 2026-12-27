'use client';
import { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { load, save } from '../store';
import { fileToDataUrl } from '../photoFile';
import { CARDS, CAPTIONS } from './data';
import { drawCard } from './draw';
import s from './meal.module.css';

const KEY = 'meal:1';
const VER = { cute: '귀여운 캐릭터', photo: '사진' };
const fresh = () => ({
  ver: 'cute',
  cards: CARDS.map(({ tag, h, p }) => ({ tag, h, p, photo: null, adj: { x: 0.5, y: 0.5, z: 1 }, hide: false })),
  cap: 0, caps: CAPTIONS.map((c) => c.text),
});

function Card({ ver, i, card, set, reset }) {
  const cv = useRef(null), file = useRef(null), busy = useRef(Promise.resolve());
  const [err, setErr] = useState('');
  useEffect(() => {
    let off = false;
    busy.current = busy.current.then(async () => {   // 앞 그림을 다 그린 뒤 다음 그림
      if (off || !cv.current) return;
      try { await drawCard(cv.current, ver, i, card, 0.5); } catch { setErr('그림을 불러오지 못했어요. 새로고침해 주세요.'); }
    });
    return () => { off = true; };
  }, [ver, i, card]);
  const pick = async (e) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    try { const photo = await fileToDataUrl(f); setErr(''); set({ photo, adj: { x: 0.5, y: 0.5, z: 1 } }); }
    catch { setErr('이 사진은 열 수 없어요. 다른 사진을 골라 주세요.'); }
  };
  const adj = (k) => (e) => set((c) => ({ adj: { ...c.adj, [k]: +e.target.value } }));
  const n = i === 0 ? '표지' : i === CARDS.length - 1 ? '마지막 장' : `${i}번 이야기`;
  return (
    <section className={s.card}>
      <canvas ref={cv} width={540} height={675} className={s.cv} role="img" aria-label={`${n} 미리보기`} onClick={() => file.current.click()} />
      <div className={s.form}>
        <b className={s.name}>{i + 1}장 · {n}</b>
        <div className={s.row}>
          <button className="btn primary small" onClick={() => file.current.click()}>📷 {ver === 'cute' ? '배경 사진 바꾸기' : '사진 바꾸기'}</button>
          {card.photo && <button className="btn small" onClick={() => set({ photo: null })}>처음 사진으로</button>}
          {ver === 'cute' && <button className="btn small" onClick={() => set((c) => ({ hide: !c.hide }))}>{card.hide ? '캐릭터 넣기' : '캐릭터 빼기'}</button>}
        </div>
        <input ref={file} type="file" accept="image/*,.heic,.heif" hidden onChange={pick} />
        {err && <p className={s.err} role="alert">{err}</p>}
        {card.photo && (
          <div className={s.adj}>
            <label>크기<input type="range" min="1" max="3" step="0.02" value={card.adj.z} onChange={adj('z')} /></label>
            <label>좌우<input type="range" min="0" max="1" step="0.01" value={card.adj.x} onChange={adj('x')} /></label>
            <label>위아래<input type="range" min="0" max="1" step="0.01" value={card.adj.y} onChange={adj('y')} /></label>
          </div>
        )}
        {i === 0 && <label className={s.f}>작은 글<input value={card.tag} onChange={(e) => set({ tag: e.target.value })} /></label>}
        <label className={s.f}>큰 글씨<textarea rows={2} value={card.h} onChange={(e) => set({ h: e.target.value })} /></label>
        <label className={s.f}>설명<textarea rows={i === 11 ? 3 : 2} value={card.p} onChange={(e) => set({ p: e.target.value })} /></label>
        {CARDS[i].note && <p className={s.note}>⚠ {CARDS[i].note}</p>}
        <button className={s.undo} onClick={reset}>이 카드만 처음으로</button>
      </div>
    </section>
  );
}

export default function Editor() {
  const [st, setSt] = useState(null);
  const [out, setOut] = useState(null);
  const [fail, setFail] = useState(false);
  const [copied, setCopied] = useState(false);
  const made = useRef([]);
  useEffect(() => { load(KEY).then((v) => {
    const f = fresh();   // 본문글 가짓수가 바뀌면 글만 새것으로, 카드에 넣은 사진·글은 그대로
    if (v?.cards?.length !== CARDS.length) return setSt(f);
    setSt(v.caps?.length === f.caps.length ? v : { ...v, cap: 0, caps: f.caps });
  }); }, []);
  // 바뀔 때마다 저장하고, 잠깐 쉬면 받을 그림을 미리 만들어 둔다(눌렀을 때 바로 받아지게)
  const ver = st?.ver, cards = st?.cards;
  useEffect(() => { if (!st) return; const t = setTimeout(() => save(KEY, st), 400); return () => clearTimeout(t); }, [st]);
  useEffect(() => {
    if (!cards) return;
    let off = false; setOut(null); setFail(false);
    const t = setTimeout(async () => {
      try {
        const files = [], zip = new JSZip(), c = document.createElement('canvas');
        for (let i = 0; i < cards.length; i++) {
          let m = made.current[i];
          if (!m || m.ver !== ver || m.card !== cards[i]) {
            await drawCard(c, ver, i, cards[i]);
            const blob = await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('blob'))), 'image/jpeg', 0.93));
            if (off) return;
            if (m) URL.revokeObjectURL(m.url);
            m = made.current[i] = { ver, card: cards[i], blob, url: URL.createObjectURL(blob) };
          }
          const name = `식단표카드_${String(i + 1).padStart(2, '0')}.jpg`;
          files.push({ name, url: m.url, file: new File([m.blob], name, { type: 'image/jpeg' }) }); zip.file(name, m.blob);
        }
        const z = await zip.generateAsync({ type: 'blob' });
        if (off) return;
        setOut({ files, zip: URL.createObjectURL(z) });
      } catch { if (!off) setFail(true); }
    }, 900);
    return () => { off = true; clearTimeout(t); };
  }, [ver, cards]);
  useEffect(() => () => { if (out) URL.revokeObjectURL(out.zip); }, [out]);

  if (!st) return <main className={s.wrap}><p>불러오는 중이에요…</p></main>;
  const setCard = (i) => (v) => setSt((p) => ({ ...p, cards: p.cards.map((c, k) => (k === i ? { ...c, ...(typeof v === 'function' ? v(c) : v) } : c)) }));
  const canShare = out && matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: out.files.map((f) => f.file) });
  const share = async () => {
    try { await navigator.share({ files: out.files.map((f) => f.file) }); }
    catch (e) { if (e?.name !== 'AbortError') alert('공유 창을 열 수 없어요. 「한 번에 받기」를 눌러 주세요.'); }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(st.caps[st.cap]); }
    catch { const t = document.getElementById('mealcap'); t.select(); document.execCommand('copy'); }
    setCopied(true); setTimeout(() => setCopied(false), 2500);
  };
  return (
    <main className={s.wrap}>
      <a className="back" href="/">← 다른 틀 보기</a>
      <h1 className={s.h1}>어린이집 식단표 카드 만들기</h1>
      <p className={s.lead}>디자인을 고르고, 사진과 글씨를 바꾼 다음 받으세요. 그대로 받아도 돼요. 넣은 사진은 이 기기 안에만 저장돼요.</p>

      <h2 className={s.h2}>1. 디자인 고르기</h2>
      <div className={s.vers}>
        {Object.entries(VER).map(([k, n]) => (
          <button key={k} className={s.ver} aria-pressed={st.ver === k} onClick={() => setSt((p) => ({ ...p, ver: k }))}>
            <img src={`/meal/${k}-cover.jpg`} alt="" /><b>{st.ver === k ? '✓ ' : ''}{n} 버전</b>
          </button>
        ))}
      </div>

      <h2 className={s.h2}>2. 사진과 글씨 바꾸기</h2>
      <p className={s.lead}>글씨는 칸에 쓰면 그림에 바로 나와요. 별표 사이에 쓴 *글자*는 색 글씨가 돼요. 디자인을 바꿔도 고친 글과 사진은 그대로 남아요.</p>
      <div className={s.list}>
        {st.cards.map((c, i) => <Card key={i} ver={st.ver} i={i} card={c} set={setCard(i)} reset={() => { const f = fresh().cards[i]; setCard(i)(f); }} />)}
      </div>

      <h2 className={s.h2}>3. 게시물에 쓸 본문글</h2>
      <div className={s.tabs}>
        {CAPTIONS.map((c, i) => <button key={i} aria-pressed={st.cap === i} onClick={() => setSt((p) => ({ ...p, cap: i }))}>{c.name}{c.best ? ' (추천)' : ''}</button>)}
      </div>
      <textarea id="mealcap" aria-label="본문글" className={s.cap} value={st.caps[st.cap]} onChange={(e) => { const v = e.target.value; setSt((p) => ({ ...p, caps: p.caps.map((t, k) => (k === p.cap ? v : t)) })); }} />
      {CAPTIONS[st.cap].note && <p className={s.note}>⚠ {CAPTIONS[st.cap].note}</p>}
      <button className="btn primary big" style={{ marginTop: 10 }} onClick={copy}>{copied ? '✓ 복사했어요' : '📋 본문글 복사하기'}</button>

      <h2 className={s.h2}>4. 카드 한 장씩 받기</h2>
      <div className={s.ones}>
        {st.cards.map((_, i) => out ? <a key={i} className="btn small" href={out.files[i].url} download={out.files[i].name}>{i + 1}장</a> : <button key={i} className="btn small" disabled>{i + 1}장</button>)}
      </div>
      <p className={s.lead}>기본 사진과 그림은 AI로 만들었어요. 그대로 쓰면 인스타에 올릴 때 「AI 정보」 표시를 켜 주세요. 아이 얼굴이 나오는 사진은 보호자 동의를 받은 것만 넣어 주세요.</p>
      <button className={s.undo} onClick={() => { if (confirm('바꾼 사진과 글을 모두 처음으로 되돌릴까요?')) setSt((p) => ({ ...fresh(), ver: p.ver })); }}>모두 처음으로 되돌리기</button>

      <div className={s.bar}>
        {fail ? <span role="alert">그림을 만들지 못했어요. 새로고침해 주세요.</span> : !out ? <button className="btn primary big" disabled>카드 준비 중…</button> : <>
          {canShare && <button className="btn primary big" onClick={share}>📲 사진첩에 저장</button>}
          <a className={'btn big' + (canShare ? '' : ' primary')} href={out.zip} download={`식단표카드_${VER[st.ver]}버전.zip`}>📦 12장 한 번에 받기</a>
        </>}
      </div>
    </main>
  );
}
