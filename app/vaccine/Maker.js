'use client';
// 찰칵백신 카드뉴스: 디자인 고르기 + 원 이름 넣기. 카드 그림은 insta-photo-vaccine/build.py web 으로 만든다(이름 자리만 비어 있음).
import { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import s from '../meal/meal.module.css';

const N = 7, KEY = 'vaccine:1';
const VER = { photo: '사진', cute: '그림' };
const FONT = { photo: ['VacP', '/fonts/pretendard-bold.woff2', 30], cute: ['VacC', '/fonts/jua.woff2', 32] };
const CAPTION = "우리 원이 아이를 지키는 방법!\n아이들의 추억은 남기고, 아이는 보호합니다.\n\n아이의 초상권은 부모님이 동의해도 어린이집에서 지켜 줍니다.\n무조건적으로 아이의 최선이 가장 우선이 되어야 하니까요.\n\n우리 원에서는 사진 보호 전용 프로그램 「찰칵백신」으로 아이들의 사진을 보호하고 있습니다.\n\n아이의 사진 활용이 필요할 때, 매체 제작을 할 때\n아이의 얼굴을 보호하고 즐거운 순간은 그대로 담겠습니다.\n\n인공지능 사이트 채팅에도 사용을 자제하여\n서버에 학습되는 것도 방지하겠습니다.\n\n우리 원의 찰칵백신!\n✔ 아이를 보호합니다\n✔ 인공지능 서버에 아이 사진 활용을 자제합니다\n✔ 매체는 교사가 직접 제작합니다\n✔ 보호자가 동의한 범위에서만 협의하여 사용합니다\n\n우리 원의 약속, 저장해 두고 지켜봐 주세요.\n\n사진 속 인물과 장면은 이해를 돕기 위해 만든 이미지입니다.\n\n#어린이집사진 #아이초상권 #아이개인정보보호 #어린이집일상 #어린이집입소";
const fonts = {};
const font = (v) => (fonts[v] ||= new FontFace(FONT[v][0], `url(${FONT[v][1]})`).load().then((f) => document.fonts.add(f)).catch((e) => { delete fonts[v]; throw e; }));
const img = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

async function draw(ver, i, name) {
  const [im] = await Promise.all([img(`/vaccine/${ver}-${i + 1}.jpg`), font(ver)]);
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const g = c.getContext('2d'); g.drawImage(im, 0, 0, 1080, 1350);
  if (name) {
    let z = FONT[ver][2]; const set = () => { g.font = `${z}px ${FONT[ver][0]}`; return g.measureText(name).width; };
    let w = set(); while (w > 760 && z > 16) { z -= 1; w = set(); }   // 이름이 길면 글씨를 줄여 쪽 번호와 겹치지 않게
    g.fillStyle = 'rgba(255,255,255,.88)'; g.beginPath(); g.roundRect(44, 1276, w + 44, 50, 25); g.fill();
    g.fillStyle = '#17324d'; g.textBaseline = 'middle'; g.fillText(name, 66, 1302);
  }
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('blob'))), 'image/jpeg', 0.93));
}

export default function Maker() {
  const [ver, setVer] = useState('photo');
  const [name, setName] = useState('');
  const [ready, setReady] = useState(false);
  const [out, setOut] = useState(null);
  const [fail, setFail] = useState(false);
  const [copied, setCopied] = useState(false);
  const old = useRef([]);
  useEffect(() => {
    try { const v = JSON.parse(localStorage.getItem(KEY)); if (v) { setName(String(v.name || '')); if (VER[v.ver]) setVer(v.ver); } } catch {}
    setReady(true);
  }, []);
  // 바뀌고 잠깐 쉬면 받을 카드를 미리 만들어 둔다(눌렀을 때 바로 받아지게)
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify({ name, ver })); } catch {}
    let off = false; setFail(false); setOut((o) => o && { ...o, stale: true });
    const t = setTimeout(async () => {
      try {
        const blobs = await Promise.all(Array.from({ length: N }, (_, i) => draw(ver, i, name.trim())));
        const zip = new JSZip(), names = blobs.map((_, i) => `찰칵백신카드_${i + 1}.jpg`);
        blobs.forEach((b, i) => zip.file(names[i], b));
        const z = await zip.generateAsync({ type: 'blob' });
        if (off) return;
        old.current.forEach((u) => URL.revokeObjectURL(u));
        const files = blobs.map((b, i) => ({ name: names[i], url: URL.createObjectURL(b), file: new File([b], names[i], { type: 'image/jpeg' }) }));
        const zu = URL.createObjectURL(z); old.current = [...files.map((f) => f.url), zu];
        setOut({ files, zip: zu, ver });
      } catch { if (!off) setFail(true); }
    }, 500);
    return () => { off = true; clearTimeout(t); };
  }, [ready, ver, name]);

  const ok = out && !out.stale;
  const canShare = ok && matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: out.files.map((f) => f.file) });
  const share = async () => {
    try { await navigator.share({ files: out.files.map((f) => f.file) }); }
    catch (e) { if (e?.name !== 'AbortError') alert('공유 창을 열 수 없어요. 「한 번에 받기」를 눌러 주세요.'); }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(CAPTION); }
    catch { document.getElementById('vaccap').select(); document.execCommand('copy'); }
    setCopied(true); setTimeout(() => setCopied(false), 2500);
  };
  return (
    <main className={s.wrap}>
      <h1 className={s.h1}>찰칵백신 카드뉴스 받기</h1>
      <p className={s.lead}>「우리 원이 아이를 지키는 방법!」 카드 7장이에요. 디자인을 고르고 어린이집 이름만 넣으면 완성돼요.</p>

      <h2 className={s.h2}>1. 디자인 고르기</h2>
      <div className={s.vers}>
        {Object.entries(VER).map(([k, n]) => (
          <button key={k} className={s.ver} aria-pressed={ver === k} onClick={() => setVer(k)}>
            <img src={`/vaccine/${k}-cover.jpg`} alt="" /><b>{ver === k ? '✓ ' : ''}{n} 버전</b>
          </button>
        ))}
      </div>

      <h2 className={s.h2}>2. 어린이집 이름 넣기</h2>
      <label className={s.f} style={{ maxWidth: 520 }}>카드마다 왼쪽 아래에 들어가요. 비워 두면 이름 없이 나와요.
        <input value={name} maxLength={30} placeholder="예: 해오라기어린이집" onChange={(e) => setName(e.target.value)} />
      </label>

      <h2 className={s.h2}>3. 카드 확인하기</h2>
      <p className={s.note} style={{ fontSize: 15 }}>⚠ 카드에 적힌 약속은 부모님과의 약속이에요. 우리 원에서 실제로 지키는 내용인지 읽어 보고 올려 주세요.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 230px), 1fr))', gap: 14, marginTop: 12, opacity: ok ? 1 : 0.5 }}>
        {Array.from({ length: N }, (_, i) => (
          <div key={i}>
            <img src={out ? out.files[i].url : `/vaccine/${ver}-${i + 1}.jpg`} alt={`카드 ${i + 1}장`} style={{ width: '100%', aspectRatio: '4/5', borderRadius: 12, display: 'block' }} />
            {ok && <a className="btn small" style={{ marginTop: 6 }} href={out.files[i].url} download={out.files[i].name}>{i + 1}장만 받기</a>}
          </div>
        ))}
      </div>

      <h2 className={s.h2}>4. 게시글에 올릴 글</h2>
      <textarea id="vaccap" aria-label="게시글에 올릴 글" className={s.cap} readOnly value={CAPTION} />
      <button className="btn primary big" onClick={copy}>{copied ? '✓ 복사했어요' : '📋 글 복사하기'}</button>

      <h2 className={s.h2}>우리 원 사진도 지켜 주세요</h2>
      <p className={s.lead}>카드에 나온 「찰칵백신」은 누구나 쓸 수 있어요. 사진을 넣으면 아이 얼굴을 가려 주고, 사진은 내 기기 밖으로 나가지 않아요.</p>
      <a className="btn" href="https://kid-photo-safe.vercel.app" target="_blank" rel="noreferrer">📷 찰칵백신 열기</a>
      <p className={s.lead} style={{ marginTop: 24 }}>카드의 사진과 그림은 AI로 만들었어요. 인스타에 올릴 때 「AI 정보」 표시를 켜 주세요.</p>
      <p className={s.lead}>영유아교육디자인연구소 제작 · 무단 복제·배포를 금합니다</p>

      <div className={s.bar}>
        {fail ? <span role="alert">카드를 만들지 못했어요. 새로고침해 주세요.</span> : !ok ? <button className="btn primary big" disabled>카드 준비 중…</button> : <>
          {canShare && <button className="btn primary big" onClick={share}>📲 사진첩에 저장</button>}
          <a className={'btn big' + (canShare ? '' : ' primary')} href={out.zip} download={`찰칵백신카드_${VER[ver]}버전.zip`}>📦 7장 한 번에 받기</a>
        </>}
      </div>
    </main>
  );
}
