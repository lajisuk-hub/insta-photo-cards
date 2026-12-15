'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { W, H, photoBox } from '../../card';
import { load, save } from '../../store';
import { TEXT_KEYS, withName } from '../../snap';
import { drawSnap, groups, capSize, CAP_FONT, SNAP_FONTS, PROPS } from '../../snapDraw';

const ADJ0 = { zoom: 1, ox: 0, oy: 0 };

// 미리보기 글을 눌러 바로 고치기. 원 이름 자리는 바뀐 이름으로 보이고, 고치지 않았으면 그대로 둔다
function EditableText({ value, name, onChange, style, off }) {
  const ref = useRef(null);
  const shown = withName(value, name);
  useEffect(() => {
    if (ref.current && document.activeElement !== ref.current && ref.current.innerText !== shown) ref.current.innerText = shown;
  }, [shown]);
  return (
    <div ref={ref} className={'editable' + (value ? '' : ' emptyBody')} style={style} contentEditable={!off} suppressContentEditableWarning
      onBlur={(e) => {
        const t = e.currentTarget.innerText.replace(/\n+$/, '');
        if (t !== shown) onChange(t);
      }}
      onPaste={(e) => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); }} />
  );
}

const loadImg = (src) => new Promise((res, rej) => {
  const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src;
});
// 휴대폰 사진은 크니까 긴 쪽 2000px로 줄여 둔다
async function fileToDataUrl(file) {
  const url = URL.createObjectURL(file);
  try {
    const im = await loadImg(url);
    const s = Math.min(1, 2000 / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.9);
  } finally { URL.revokeObjectURL(url); }
}

// 자리에 들어갈 사진: 내 사진 → (첫 장과 같은 사진 자리면) 그 자리 사진 → 기본 사진
function srcOf(t, st, i, j) {
  const p = st.cards[i].photos[j], s = t.pages[i].slots[j];
  if (p.photo) return p.photo;
  if (s.same) return srcOf(t, st, s.same[0], s.same[1]);
  return `/s/${t.id}/${s.photo}`;
}

async function buildSet(t, st, imgs, props) {
  const files = [], zip = new JSZip();
  for (let i = 0; i < t.pages.length; i++) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    drawSnap(c.getContext('2d'), { pg: t.pages[i], card: st.cards[i], imgs: imgs[i], props, name: st.name });
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.93));
    const fn = `${t.id}_${String(i + 1).padStart(2, '0')}.jpg`;
    files.push({ name: fn, url: URL.createObjectURL(blob), file: new File([blob], fn, { type: 'image/jpeg' }) });
    zip.file(fn, blob);
  }
  return { files, zipUrl: URL.createObjectURL(await zip.generateAsync({ type: 'blob' })) };
}
const freeSet = (o) => { if (o) { o.files.forEach((f) => URL.revokeObjectURL(f.url)); URL.revokeObjectURL(o.zipUrl); } };

function Page({ t, i, card, name, imgs, props, ready, file, onText, onPhoto }) {
  const pg = t.pages[i];
  const wrapRef = useRef(null), cv = useRef(null), inputRef = useRef(null), target = useRef(0), drag = useRef(null);
  const [k, setK] = useState(0.33);
  const [adjusting, setAdjusting] = useState(-1);

  useEffect(() => {
    const el = wrapRef.current;
    const ro = new ResizeObserver(() => setK(el.clientWidth / W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (ready && imgs && cv.current) drawSnap(cv.current.getContext('2d'), { pg, card, imgs, props, name, text: false });
  }, [ready, imgs, card, name, props, pg]);

  const pick = (j) => { target.current = j; inputRef.current.click(); };
  const many = pg.slots.length > 1;
  const rotate = (s) => ({ left: s.x, top: s.y, width: s.w, height: s.h, transform: `rotate(${s.rot || 0}deg)`, borderRadius: s.round ? '50%' : 0 });
  const a = adjusting, as = a >= 0 ? pg.slots[a] : null, ap = a >= 0 ? card.photos[a] : null;

  const onDown = (e) => {
    const im = imgs?.[a]; if (!im) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const b = photoBox(im.naturalWidth, im.naturalHeight, ap.adj, { x: 0, y: 0, w: as.w, h: as.h });
    drag.current = { x: e.clientX, y: e.clientY, ox: b.ox, oy: b.oy };
  };
  const onMove = (e) => {
    const d = drag.current, im = imgs?.[a]; if (!d || !im) return;
    const r = (-(as.rot || 0) * Math.PI) / 180, dx = (e.clientX - d.x) / k, dy = (e.clientY - d.y) / k;
    const b = photoBox(im.naturalWidth, im.naturalHeight, {
      ...ap.adj, ox: d.ox + dx * Math.cos(r) - dy * Math.sin(r), oy: d.oy + dx * Math.sin(r) + dy * Math.cos(r),
    }, { x: 0, y: 0, w: as.w, h: as.h });
    onPhoto(a, { adj: { ...ap.adj, ox: b.ox, oy: b.oy } });
  };
  const onUp = () => { drag.current = null; };

  return (
    <section className="cardBox">
      <div className="cardHead">
        <b>{i + 1}번째 카드</b>
        <span className={card.photos.some((p) => p.photo) ? 'tag mine' : 'tag'}>{card.photos.some((p) => p.photo) ? '내 사진' : '기본 사진'}{many ? ` · 사진 ${pg.slots.length}장` : ''}</span>
      </div>
      <div className="card" ref={wrapRef} style={{ height: H * k }}>
        <canvas ref={cv} width={W} height={H} className="snapCv" />
        <div className="stage snapStage" style={{ transform: `scale(${k})` }}>
          {a < 0 && pg.slots.map((s, j) => (
            <button key={j} type="button" className="slotHit" style={{ ...rotate(s), zIndex: 1 }} onClick={() => pick(j)} aria-label={`${j + 1}번 사진 바꾸기`}>
              <span>📷 {card.photos[j].photo ? '다른 사진' : '사진 바꾸기'}</span>
            </button>
          ))}
          {groups(pg).map((g, gi) => {
            let first = true;
            return (
              <div key={gi} className="snapText" style={{ top: g.y, left: g.items[0].x, width: g.items[0].w }}>
                {g.items.map((x) => {
                  const v = card[x.k] || '', gap = first ? 0 : x.gap || 0;
                  if (v.trim()) first = false;
                  return (
                    <EditableText key={x.k} value={v} name={name} off={a >= 0} onChange={(n) => onText(x.k, n)}
                      style={{
                        marginTop: gap, marginLeft: x.x - g.items[0].x, width: x.w, fontFamily: x.font, fontSize: x.size, lineHeight: x.lh, color: x.color,
                        textShadow: x.shadow ? '0 2px 12px rgba(0,0,0,.45)' : 'none',
                      }} />
                  );
                })}
              </div>
            );
          })}
          {pg.slots.map((s, j) => s.cap && (
            <div key={'c' + j} className="capBox" style={rotate(s)}>
              <div style={{ position: 'absolute', left: -s.pad, right: -s.pad, top: s.h, height: s.foot, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <EditableText value={card[s.cap] || ''} name="" off={a >= 0} onChange={(n) => onText(s.cap, n.replace(/\n/g, ' '))}
                  style={{ fontFamily: CAP_FONT, fontSize: capSize(s), lineHeight: 1.2, color: '#4a3a2e', minWidth: 120, whiteSpace: 'pre', pointerEvents: 'auto' }} />
              </div>
            </div>
          ))}
          {as && (
            <>
              <div className="adjFrame" style={rotate(as)} />
              <div className="dragLayer" style={{ zIndex: 5 }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
                <span>👆 손가락으로 사진을 움직여 보세요</span>
              </div>
            </>
          )}
        </div>
      </div>

      {as ? (
        <div className="adjust">
          <label>크기
            <input type="range" min="1" max="3" step="0.01" value={ap.adj.zoom || 1} onChange={(e) => onPhoto(a, { adj: { ...ap.adj, zoom: +e.target.value } })} />
          </label>
          <button className="btn small" onClick={() => setAdjusting(-1)}>✔ 다 됐어요</button>
        </div>
      ) : (
        <>
          {pg.slots.map((s, j) => (
            <div className="row slotRow" key={j}>
              {many && <b>{j + 1}번</b>}
              <button className="btn primary" onClick={() => pick(j)}>📷 {card.photos[j].photo ? '다른 사진으로' : '내 사진 넣기'}</button>
              <button className="btn" onClick={() => setAdjusting(j)}>↔ 위치</button>
              {card.photos[j].photo && <button className="btn" onClick={() => onPhoto(j, { photo: null, adj: pg.slots[j].adj || ADJ0 })}>↺ 기본</button>}
            </div>
          ))}
          {pg.slots[0].same && !card.photos[0].photo && <div className="hint">첫 번째 카드의 사진이 저절로 들어와요. 다른 사진으로 바꿔도 돼요.</div>}
          {file && <div className="row"><a className="btn" href={file.url} download={file.name}>⬇ 이 장만 받기</a></div>}
        </>
      )}
      <input ref={inputRef} type="file" accept="image/*" hidden onChange={async (e) => {
        const f = e.target.files?.[0]; e.target.value = '';
        if (!f) return;
        try { onPhoto(target.current, { photo: await fileToDataUrl(f), adj: ADJ0 }); } catch { alert('이 사진은 열 수 없어요. 다른 사진을 골라 주세요.'); }
      }} />
    </section>
  );
}

export default function SnapEditor({ t }) {
  const key = `snap:${t.id}:${t.ver}`;
  const fresh = () => ({
    name: '', caption: t.caption,
    cards: t.pages.map((p) => ({ ...Object.fromEntries(TEXT_KEYS.map((k) => [k, p[k] || ''])), photos: p.slots.map((s) => ({ photo: null, adj: s.adj || ADJ0 })) })),
  });
  const [st, setSt] = useState(fresh);
  const [loaded, setLoaded] = useState(false);
  const [fontOk, setFontOk] = useState(false);
  const [props, setProps] = useState(null);
  const [imgs, setImgs] = useState(null);
  const [out, setOut] = useState(null);
  const [busy, setBusy] = useState(true);
  const [copied, setCopied] = useState(false);
  const [got, setGot] = useState(false);
  const [ios, setIos] = useState(false);
  useEffect(() => setIos(/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)), []);

  useEffect(() => {
    // 불러오기 전에는 절대 저장하지 않는다
    load(key).then((v) => {
      if (v && Array.isArray(v.cards) && v.cards.length === t.pages.length) setSt({ ...fresh(), ...v });
      setLoaded(true);
    });
    const ok = () => setFontOk(true);
    Promise.all(SNAP_FONTS.map((f) => document.fonts.load(`40px ${f}`, '가나다'))).then(ok, ok);
    Promise.all(Object.entries(PROPS).map(async ([k, p]) => [k, await loadImg(p.src).catch(() => null)])).then((a) => setProps(Object.fromEntries(a)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!loaded) return;
    const id = setTimeout(() => save(key, st), 400);
    return () => clearTimeout(id);
  }, [st, loaded, key]);

  const srcs = st.cards.map((c, i) => c.photos.map((_, j) => srcOf(t, st, i, j)));
  const srcKey = srcs.flat().map((s) => s.slice(-40) + s.length).join('|');
  const cache = useRef(new Map());
  useEffect(() => {
    let alive = true;
    const get = (s) => {
      if (!cache.current.has(s)) cache.current.set(s, loadImg(s).catch(() => null));
      return cache.current.get(s);
    };
    Promise.all(srcs.map((a) => Promise.all(a.map(get)))).then((v) => {
      if (!alive) return;
      const used = new Set(srcs.flat());
      for (const s of [...cache.current.keys()]) if (!used.has(s)) cache.current.delete(s);
      setImgs(v);
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [srcKey]);

  const ready = loaded && fontOk && !!props && !!imgs;
  // 바뀔 때마다 저장할 그림을 미리 만들어 둔다 (단추를 누르면 바로 저장되게)
  useEffect(() => {
    if (!ready) return;
    setBusy(true);
    let alive = true;
    const id = setTimeout(async () => {
      const set = await buildSet(t, st, imgs, props);
      if (!alive) { freeSet(set); return; }
      setOut((old) => { freeSet(old); return set; });
      setBusy(false);
    }, 700);
    return () => { alive = false; clearTimeout(id); };
  }, [st.cards, st.name, imgs, ready, props, t]);

  const onText = useCallback((i, k, v) => setSt((p) => ({ ...p, cards: p.cards.map((c, n) => (n === i ? { ...c, [k]: v } : c)) })), []);
  const onPhoto = useCallback((i, j, patch) => setSt((p) => ({
    ...p, cards: p.cards.map((c, n) => (n === i ? { ...c, photos: c.photos.map((x, m) => (m === j ? { ...x, ...patch } : x)) } : c)),
  })), []);

  const canShare = typeof navigator !== 'undefined' && out && navigator.canShare && navigator.canShare({ files: out.files.map((f) => f.file) });
  const share = async () => {
    try { await navigator.share({ files: out.files.map((f) => f.file), title: t.title }); } catch (e) {
      if (e && e.name !== 'AbortError') alert('공유 창을 열 수 없어요. 옆의 「한 번에 받기」를 눌러 주세요.');
    }
  };
  // 사진 9장을 압축 없이 이미지로 잇달아 내려받는다 (갤럭시는 갤러리 앱에 바로 보임)
  const downAll = async () => {
    for (const f of out.files) {
      const a = document.createElement('a'); a.href = f.url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
      await new Promise((r) => setTimeout(r, 900));
    }
    setGot(true); setTimeout(() => setGot(false), 4000);
  };
  const caption = withName(st.caption, st.name);
  const n = t.pages.length, mine = st.cards.reduce((s, c) => s + c.photos.filter((p) => p.photo).length, 0);

  return (
    <main className="wrap">
      <header className="top">
        <a href="/" className="back">← 처음</a>
        <h1>{t.title}</h1>
        <p className="safe">🔒 사진은 이 휴대폰 안에서만 쓰이고 인터넷 어디에도 올라가지 않아요.</p>
      </header>
      <section className="steps">
        <b>이렇게 하세요</b>
        <ol>
          <li>어린이집 이름을 적어요.</li>
          <li>카드 속 <b>사진을 누르면</b> 내 사진으로 바뀌어요. 안 바꾼 자리는 기본 사진 그대로예요.</li>
          <li><b>글을 누르면</b> 바로 고칠 수 있어요.</li>
          <li>맨 아래 저장을 눌러 {n}장을 받고, 인스타그램 「게시물」로 순서대로 올려요.</li>
        </ol>
      </section>
      <section className="nameBox">
        <label htmlFor="kname">🏫 우리 어린이집 이름</label>
        <input id="kname" value={st.name} placeholder={t.nameDef} onChange={(e) => { const v = e.target.value; setSt((p) => ({ ...p, name: v })); }} />
        <div className="hint">첫 장과 마지막 장, 게시물 글의 #해시태그가 함께 바뀌어요.</div>
      </section>

      {t.pages.map((_, i) => (
        <Page key={i} t={t} i={i} card={st.cards[i]} name={st.name} imgs={imgs?.[i]} props={props} ready={ready}
          file={!busy && out ? out.files[i] : null} onText={(k, v) => onText(i, k, v)} onPhoto={(j, p) => onPhoto(i, j, p)} />
      ))}

      <section className="caption">
        <b>✍️ 게시물에 쓸 글</b>
        <textarea value={caption} rows={14} onChange={(e) => { const v = e.target.value; setSt((p) => ({ ...p, caption: v })); }} />
        <button className="btn" onClick={async () => {
          try { await navigator.clipboard.writeText(caption); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { alert('복사가 안 돼요. 글을 길게 눌러 복사해 주세요.'); }
        }}>{copied ? '✔ 복사했어요' : '📋 글 복사'}</button>
      </section>

      <div className="spacer" />
      <footer className="saveBar">
        <div className="saveInfo">{busy ? '저장할 그림 만드는 중…' : got ? `✔ 이미지 ${n}장을 내려받았어요` : `이미지 ${n}장 한꺼번에 저장 (내 사진 ${mine}장)`}</div>
        <div className="row">
          {ios && canShare && <button className="btn primary big" disabled={busy} onClick={share}>📲 사진첩에 모두 저장</button>}
          {(!ios || !canShare) && <button className="btn primary big" disabled={busy || !out} onClick={downAll}>⬇ 이미지 {n}장 모두 저장</button>}
        </div>
        <div className="hint">{ios && canShare ? `「사진첩에 모두 저장」 → 「이미지 ${n}개 저장」을 누르세요.` : '「여러 파일을 다운로드할까요?」라고 물으면 「허용」을 누르세요.'}</div>
        <button className="reset" onClick={() => { if (confirm('사진과 고친 글을 모두 처음으로 되돌릴까요?')) setSt(fresh()); }}>처음으로 되돌리기</button>
        {out && !busy && <a className="reset zipLink" href={out.zipUrl} download={`${t.id}_카드${n}장.zip`}>컴퓨터용 압축 파일로 받기</a>}
      </footer>
    </main>
  );
}
