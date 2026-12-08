'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import JSZip from 'jszip';
import { W, H, L, headSize, photoBox, drawCard, photoTone } from '../../card';
import { load, save } from '../../store';
import { LAYOUTS, FONTS, drawLayout, photoFrame } from '../../layouts';

const SHADOW = '0 2px 12px rgba(0,0,0,.35)';

// 미리보기 글을 눌러 바로 고치기 (다른 곳을 누르면 저장)
function EditableText({ value, onChange, className, style, disabled }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current && document.activeElement !== ref.current && ref.current.innerText !== value) {
      ref.current.innerText = value;
    }
  }, [value]);
  return (
    <div
      ref={ref}
      className={'editable ' + (className || '')}
      style={style}
      contentEditable={!disabled}
      suppressContentEditableWarning
      onBlur={(e) => {
        const t = e.currentTarget.innerText.replace(/\n+$/, '');
        if (t !== value) onChange(t);
      }}
      onPaste={(e) => {
        e.preventDefault();
        document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
      }}
    />
  );
}

function loadImg(src) {
  return new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = src;
  });
}

// 휴대폰 사진은 크니까 긴 쪽 2000px로 줄여 둔다
async function fileToDataUrl(file) {
  const url = URL.createObjectURL(file);
  try {
    const im = await loadImg(url);
    const s = Math.min(1, 2000 / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * s);
    c.height = Math.round(im.naturalHeight * s);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.9);
  } finally {
    URL.revokeObjectURL(url);
  }
}

// 카드 묶음(7장 JPEG + zip)을 휴대폰 안에서 만든다
async function buildSet(t, st, imgs) {
  const files = [];
  const zip = new JSZip();
  for (let i = 0; i < st.cards.length; i++) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const card = st.cards[i];
    const layout = t.slides[i].layout;
    if (layout) {
      const lay = LAYOUTS[layout];
      drawLayout(c.getContext('2d'), {
        layout, img: imgs[i], adj: card.adj, card, index: i + 1, total: st.cards.length,
        tone: lay.tone && card.photo ? photoTone(imgs[i], card.adj) : 0,
      });
    } else {
      drawCard(c.getContext('2d'), {
        img: imgs[i], adj: card.adj, brand: st.brand, head: card.head, body: card.body,
        index: i + 1, total: st.cards.length, tone: card.photo ? photoTone(imgs[i], card.adj) : 0,
      });
    }
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92));
    const name = `${t.id}_${String(i + 1).padStart(2, '0')}.jpg`;
    files.push({ name, url: URL.createObjectURL(blob), file: new File([blob], name, { type: 'image/jpeg' }) });
    zip.file(name, blob);
  }
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  return { files, zipBlob };
}

async function shareFiles(files, title) {
  try {
    await navigator.share({ files: files.map((f) => f.file), title });
  } catch (e) {
    if (e && e.name !== 'AbortError') alert('공유 창을 열 수 없어요. 옆의 「한 번에 받기」를 눌러 주세요.');
  }
}
function canShareFiles(set) {
  return typeof navigator !== 'undefined' && set && navigator.canShare && navigator.canShare({ files: set.files.map((f) => f.file) });
}

// 여러 모양 카드의 화면 미리보기 (layouts.js 숫자를 그대로 사용 → 저장 그림과 같음)
function LayoutStage({ lay, card, box, src, tone, i, total, adjusting, onChange }) {
  const f = photoFrame(lay);
  const bx = lay.box;
  const center = bx.align === 'center';
  let first = true;
  return (
    <div className="lstage" style={{ background: lay.bg || '#222' }}>
      {box && lay.photo === 'full' && (
        <img className="photo" src={src} alt="" draggable={false}
          style={{ left: box.x, top: box.y, width: box.w, height: box.h }} />
      )}
      {box && lay.photo === 'frame' && (
        <div className="lframe" style={{ left: f.x, top: f.y, width: f.w, height: f.h, borderRadius: f.r }}>
          <img className="photo" src={src} alt="" draggable={false}
            style={{ left: box.x - f.x, top: box.y - f.y, width: box.w, height: box.h }} />
        </div>
      )}
      {tone > 0 && (
        <div className="tone" style={{
          background: `linear-gradient(180deg, rgba(15,20,10,${tone}) 0%, rgba(15,20,10,${tone * 0.5}) 60%, rgba(15,20,10,0) 85%), rgba(15,20,10,${tone * 0.55})`,
        }} />
      )}
      {lay.shade && <div className="tone" style={{ background: 'linear-gradient(180deg, rgba(15,20,10,.5) 0%, rgba(15,20,10,.2) 42%, rgba(0,0,0,0) 66%)' }} />}
      {lay.wash && <div className="tone" style={{ background: lay.wash }} />}
      {lay.panel && (
        <div className="lpanel" style={{ left: lay.panel.x, top: lay.panel.y, width: lay.panel.w, height: lay.panel.h, borderRadius: lay.panel.r }} />
      )}
      {lay.count && <div className="count" style={{ fontFamily: 'Pretendard', background: 'rgba(40,40,40,.8)' }}>{i + 1}/{total}</div>}
      <div className="ltext" style={{
        left: bx.x, width: bx.w, textAlign: center ? 'center' : 'left',
        top: center ? bx.center : bx.top, transform: center ? 'translateY(-50%)' : undefined,
      }}>
        {lay.blocks.map((bl) => {
          const v = card[bl.k] || '';
          const gap = first ? 0 : bl.gap || 0;
          if (v.trim()) first = false;
          const common = { fontFamily: bl.font, fontSize: bl.size, color: bl.color };
          if (bl.pill) {
            return (
              <div key={bl.k} style={{ marginTop: gap }}>
                <div className="lpill" style={{ ...common, height: bl.pill.h, lineHeight: bl.pill.h + 'px', padding: `0 ${bl.pill.pad}px`, borderRadius: bl.pill.h / 2, background: bl.pill.bg }}>
                  <EditableText value={v} onChange={(x) => onChange({ [bl.k]: x })} disabled={adjusting} />
                </div>
              </div>
            );
          }
          return (
            <EditableText key={bl.k} value={v} onChange={(x) => onChange({ [bl.k]: x })} disabled={adjusting}
              className={v ? '' : 'emptyBody'}
              style={{ ...common, marginTop: gap, lineHeight: bl.lh, textShadow: bl.shadow ? SHADOW : 'none' }} />
          );
        })}
      </div>
    </div>
  );
}

function Card({ t, i, total, card, brand, img, onChange, onBrand, file }) {
  const wrapRef = useRef(null);
  const inputRef = useRef(null);
  const [k, setK] = useState(0.33);
  const [adjusting, setAdjusting] = useState(false);
  const drag = useRef(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setK(el.clientWidth / W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const layout = t.slides[i].layout;
  const lay = layout ? LAYOUTS[layout] : null;
  const hasPhoto = !lay || !!lay.photo;
  const frame = lay ? photoFrame(lay) : undefined;
  const box = img && hasPhoto ? photoBox(img.naturalWidth, img.naturalHeight, card.adj, frame) : null;
  const src = card.photo || `/t/${t.id}/${t.slides[i].photo}`;
  const hs = headSize(card.head);
  const tone = card.photo && img && (!lay || lay.tone) ? photoTone(img, card.adj) : 0;

  const onDown = (e) => {
    if (!adjusting || !box) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, ox: box.ox, oy: box.oy };
  };
  const onMove = (e) => {
    if (!drag.current || !img) return;
    const d = drag.current;
    const nb = photoBox(img.naturalWidth, img.naturalHeight, {
      ...card.adj,
      ox: d.ox + (e.clientX - d.x) / k,
      oy: d.oy + (e.clientY - d.y) / k,
    }, frame);
    onChange({ adj: { ...card.adj, ox: nb.ox, oy: nb.oy } });
  };
  const onUp = () => (drag.current = null);

  return (
    <section className="cardBox">
      <div className="cardHead">
        <b>{i + 1}번째 카드</b>
        <span className={card.photo ? 'tag mine' : 'tag'}>{!hasPhoto ? '글 카드' : card.photo ? '내 사진' : '기본 사진'}</span>
      </div>
      <div className="card" ref={wrapRef} style={{ height: H * k }}>
        <div className="stage" style={{ transform: `scale(${k})` }}>
          {lay ? (
            <LayoutStage lay={lay} card={card} box={box} src={src} tone={tone} i={i} total={total}
              adjusting={adjusting} onChange={onChange} />
          ) : (<>
          {box && (
            <img className="photo" src={src} alt="" draggable={false}
              style={{ left: box.x, top: box.y, width: box.w, height: box.h }} />
          )}
          {tone > 0 && (
            <div className="tone" style={{
              background: `linear-gradient(180deg, rgba(20,15,10,${tone}) 0%, rgba(20,15,10,${tone * 0.5}) 60%, rgba(20,15,10,0) 85%), rgba(20,15,10,${tone * 0.55})`,
            }} />
          )}
          <div className="shade" />
          <div className="count">{i + 1}/{total}</div>
          <div className="text">
            <EditableText value={brand} onChange={onBrand} disabled={adjusting}
              style={{ fontSize: L.brand.size, lineHeight: L.brand.lh }} />
            <EditableText value={card.head} onChange={(v) => onChange({ head: v })} disabled={adjusting}
              style={{ marginTop: L.headGap, fontSize: hs, lineHeight: L.head.lh }} />
            <EditableText value={card.body} onChange={(v) => onChange({ body: v })} disabled={adjusting}
              className={card.body ? '' : 'emptyBody'}
              style={{ marginTop: L.bodyGap, fontSize: L.body.size, lineHeight: L.body.lh, maxWidth: L.body.width }} />
          </div>
          </>)}
          {adjusting && (
            <div className="dragLayer" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
              <span>👆 손가락으로 사진을 움직여 보세요</span>
            </div>
          )}
        </div>
      </div>

      {adjusting ? (
        <div className="adjust">
          <label>
            크기
            <input type="range" min="1" max="3" step="0.01" value={card.adj.zoom || 1}
              onChange={(e) => onChange({ adj: { ...card.adj, zoom: +e.target.value } })} />
          </label>
          <button className="btn small" onClick={() => setAdjusting(false)}>✔ 다 됐어요</button>
        </div>
      ) : (
        <div className="row">
          {hasPhoto && (<>
          <button className="btn primary" onClick={() => inputRef.current.click()}>📷 {card.photo ? '다른 사진으로' : '내 사진 넣기'}</button>
          <button className="btn" onClick={() => setAdjusting(true)}>↔ 사진 위치</button>
          </>)}
          {!hasPhoto && <span className="noPhoto">사진 없이 글만 있는 카드예요. 글을 눌러 고칠 수 있어요.</span>}
          {hasPhoto && card.photo && (
            <button className="btn" onClick={() => onChange({ photo: null, adj: { zoom: 1, ox: 0, oy: 0 } })}>↺ 기본 사진</button>
          )}
          {file && (
            <a className="btn" href={file.url} download={file.name}>⬇ 이 장만</a>
          )}
        </div>
      )}
      <input ref={inputRef} type="file" accept="image/*" hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          try {
            const photo = await fileToDataUrl(f);
            onChange({ photo, adj: { zoom: 1, ox: 0, oy: 0 } });
          } catch {
            alert('이 사진은 열 수 없어요. 다른 사진을 골라 주세요.');
          }
        }} />
    </section>
  );
}

export default function Editor({ t }) {
  const key = 'state:' + t.id + (t.ver ? ':' + t.ver : ''); // 글을 크게 고치면 ver를 올려 예전 저장분 대신 새 글을 보여 줌
  const fresh = () => ({
    brand: t.brand,
    caption: t.caption,
    cards: t.slides.map((s) => ({ head: s.head, sub: s.sub || '', body: s.body || '', button: s.button || '', photo: null, adj: { zoom: 1, ox: 0, oy: 0 } })),
  });
  const [st, setSt] = useState(fresh);
  const [loaded, setLoaded] = useState(false);
  const [imgs, setImgs] = useState([]);
  const [fontOk, setFontOk] = useState(false);
  const [out, setOut] = useState(null); // { files:[{name,url,file}], zipUrl }
  const [busy, setBusy] = useState(true);
  const [copied, setCopied] = useState(false);
  const [base, setBase] = useState(null); // 원장님이 만든 그대로의 카드 묶음

  // 기본 카드 그대로 받기용 묶음은 한 번만 만든다 (내가 고친 것과 상관없이 늘 원본)
  useEffect(() => {
    if (!fontOk) return;
    let alive = true;
    (async () => {
      const im = await Promise.all(t.slides.map((sl) => (sl.photo ? loadImg(`/t/${t.id}/${sl.photo}`).catch(() => null) : null)));
      const { files, zipBlob } = await buildSet(t, fresh(), im);
      if (alive) setBase({ files, zipUrl: URL.createObjectURL(zipBlob) });
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fontOk]);

  // 예전에 고친 내용 불러오기 (불러오기 전에는 절대 저장하지 않음)
  useEffect(() => {
    load(key).then((v) => {
      if (v && Array.isArray(v.cards) && v.cards.length === t.slides.length) {
        if (!v.caption || (t.oldCaptions || []).includes(v.caption)) v.caption = t.caption;
        setSt({ ...fresh(), ...v });
      }
      setLoaded(true);
    });
    Promise.all(['Suseong', ...FONTS].map((f) => document.fonts.load(`40px ${f}`, '가나다'))).then(() => setFontOk(true), () => setFontOk(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const id = setTimeout(() => save(key, st), 400);
    return () => clearTimeout(id);
  }, [st, loaded, key]);

  // 카드마다 사진 불러오기
  const srcs = st.cards.map((c, i) => c.photo || (t.slides[i].photo ? `/t/${t.id}/${t.slides[i].photo}` : ''));
  const srcKey = srcs.map((s) => s.slice(-40) + s.length).join('|');
  useEffect(() => {
    let alive = true;
    Promise.all(srcs.map((s) => (s ? loadImg(s).catch(() => null) : null))).then((a) => alive && setImgs(a));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [srcKey]);

  // 바뀔 때마다 저장할 그림을 미리 만들어 둔다 (단추를 누르면 바로 저장되게)
  useEffect(() => {
    if (!loaded || !fontOk || imgs.length !== st.cards.length) return;
    setBusy(true);
    let alive = true;
    const id = setTimeout(async () => {
      const { files, zipBlob } = await buildSet(t, st, imgs);
      if (!alive) { files.forEach((f) => URL.revokeObjectURL(f.url)); return; }
      setOut((old) => {
        if (old) { old.files.forEach((f) => URL.revokeObjectURL(f.url)); URL.revokeObjectURL(old.zipUrl); }
        return { files, zipUrl: URL.createObjectURL(zipBlob) };
      });
      setBusy(false);
    }, 600);
    return () => { alive = false; clearTimeout(id); };
  }, [st, imgs, loaded, fontOk, t]);

  const update = useCallback((i, patch) => {
    setSt((p) => ({ ...p, cards: p.cards.map((c, j) => (j === i ? { ...c, ...patch } : c)) }));
  }, []);

  const canShare = canShareFiles(out);
  const baseShare = canShareFiles(base);
  const shareAll = () => shareFiles(out.files, t.title);

  const mine = st.cards.filter((c) => c.photo).length;

  // 어린이집 이름: 마지막 카드 글자 + 게시물 글의 해시태그를 함께 바꿈
  const ns = t.nameSlot;
  const curName = ns ? st.cards[ns.card][ns.key] : '';
  const setName = (v) => setSt((p) => {
    // 해시태그(#이름) 한 덩어리만 바꾼다 (본문 낱말은 건드리지 않음)
    const tag = p.tag || ns.def.replace(/\s+/g, '');
    const nv = v.replace(/[\s#]+/g, '');
    let caption = p.caption, ntag = tag;
    if (nv) {
      const esc = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp('#' + esc + '(?=\\s|$)', 'g');
      if (re.test(caption)) { caption = caption.replace(re, '#' + nv); ntag = nv; }
    }
    return { ...p, caption, tag: ntag, cards: p.cards.map((c, j) => (j === ns.card ? { ...c, [ns.key]: v } : c)) };
  });

  return (
    <main className="wrap">
      <header className="top">
        <a href="/" className="back">← 처음</a>
        <h1>{t.title}</h1>
        <p className="safe">🔒 사진은 이 휴대폰 안에서만 쓰이고 인터넷 어디에도 올라가지 않아요.</p>
      </header>

      <section className="choose">
        <div className="opt">
          <div className="optTitle">① 그대로 받기</div>
          <div className="optDesc">만들어 둔 카드 {t.slides.length}장을 기본 사진 그대로 받아요.</div>
          <div className="row">
            {baseShare && (
              <button className="btn primary" onClick={() => shareFiles(base.files, t.title)}>📲 사진첩에 저장</button>
            )}
            {base ? (
              <a className={'btn ' + (baseShare ? '' : 'primary')} href={base.zipUrl} download={`${t.id}_기본카드${t.slides.length}장.zip`}>📦 {t.slides.length}장 한 번에 받기</a>
            ) : (
              <button className="btn" disabled>준비 중…</button>
            )}
          </div>
          {base && (
            <details className="each">
              <summary>한 장씩 받기</summary>
              <div className="thumbs">
                {base.files.map((f, i) => (
                  <a key={i} href={f.url} download={f.name}><img src={f.url} alt="" /><span>⬇ {i + 1}</span></a>
                ))}
              </div>
            </details>
          )}
        </div>
        <div className="opt">
          <div className="optTitle">② 내 사진 넣어서 받기</div>
          <div className="optDesc">
            아래 카드마다 <b>📷 내 사진 넣기</b>를 누르세요. 안 바꾼 카드는 기본 사진 그대로 들어가요.
            ✏️ 카드 위의 <b>글을 누르면 바로 고칠 수 있어요.</b> 다 되면 맨 아래 「저장」을 누르세요.
          </div>
          <button className="btn" onClick={() => document.querySelector('.cardBox')?.scrollIntoView({ behavior: 'smooth' })}>↓ 카드 고치러 가기</button>
        </div>
      </section>

      {ns && (
        <section className="nameBox">
          <label htmlFor="kname">🏫 우리 어린이집 이름</label>
          <input id="kname" value={curName} placeholder={ns.def}
            onFocus={(e) => { if (curName === ns.def) e.target.select(); }}
            onChange={(e) => setName(e.target.value)} />
          <div className="hint">여기에 적으면 마지막 카드와 게시물 글의 #해시태그가 함께 바뀌어요.</div>
        </section>
      )}

      {st.cards.map((c, i) => (
        <Card key={i} t={t} i={i} total={st.cards.length} card={c} brand={st.brand} img={imgs[i]}
          file={!busy && out ? out.files[i] : null}
          onChange={(p) => update(i, p)} onBrand={(v) => setSt((p) => ({ ...p, brand: v }))} />
      ))}

      <section className="caption">
        <b>✍️ 게시물에 쓸 글</b>
        <textarea value={st.caption} rows={12} onChange={(e) => setSt((p) => ({ ...p, caption: e.target.value }))} />
        <button className="btn" onClick={async () => {
          try { await navigator.clipboard.writeText(st.caption); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { alert('복사가 안 돼요. 글을 길게 눌러 복사해 주세요.'); }
        }}>{copied ? '✔ 복사했어요' : '📋 글 복사'}</button>
      </section>

      <div className="spacer" />
      <footer className="saveBar">
        <div className="saveInfo">{busy ? '저장할 그림 만드는 중…' : `② 내가 고친 카드 ${st.cards.length}장 저장 (내 사진 ${mine}장)`}</div>
        <div className="row">
          {canShare && (
            <button className="btn primary big" disabled={busy} onClick={shareAll}>📲 사진첩에 모두 저장</button>
          )}
          {out && !busy ? (
            <a className={'btn big ' + (canShare ? '' : 'primary')} href={out.zipUrl} download={`${t.id}_카드${st.cards.length}장.zip`}>📦 한 번에 받기</a>
          ) : (
            <button className="btn big" disabled>📦 한 번에 받기</button>
          )}
        </div>
        {canShare && <div className="hint">휴대폰: 「사진첩에 모두 저장」 → 「이미지 {st.cards.length}개 저장」을 누르세요.</div>}
        <button className="reset" onClick={() => { if (confirm('사진과 고친 글을 모두 처음으로 되돌릴까요?')) setSt(fresh()); }}>처음으로 되돌리기</button>
      </footer>
    </main>
  );
}
