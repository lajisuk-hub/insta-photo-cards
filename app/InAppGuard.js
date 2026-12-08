'use client';
// 카카오톡·인스타 등 앱 안 브라우저에서는 사진이 저장되지 않는다(「지원하지 않는 파일 형식」).
// → 처음 열 때 한 번 크롬(아이폰은 사파리)으로 자동으로 넘기고, 위에 안내 띠를 띄우고,
//   저장 단추를 누르면 저장 대신 외부 브라우저로 연다. (winter-insta-challenge 와 같은 방식)
import { useEffect, useState } from 'react';

function inAppBrowser() {
  if (typeof navigator === 'undefined') return '';
  const ua = navigator.userAgent;
  if (/KAKAOTALK/i.test(ua)) return 'kakao';
  if (/Instagram|FBAN|FBAV|NAVER\(inapp|Line\//i.test(ua)) return 'other';
  return '';
}
function openExternal() {
  const url = location.href;
  if (inAppBrowser() === 'kakao') {
    location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url);
    return true;
  }
  if (/Android/i.test(navigator.userAgent)) {
    location.href = 'intent://' + url.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end';
    return true;
  }
  return false;
}

export default function InAppGuard() {
  const [kind, setKind] = useState('');
  const [msg, setMsg] = useState('');
  const ios = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent);

  useEffect(() => {
    const k = inAppBrowser();
    setKind(k);
    if (!k) return;
    try {
      if (k === 'kakao' && !sessionStorage.getItem('kakao-out')) {
        sessionStorage.setItem('kakao-out', '1');
        openExternal();
      }
    } catch {}
    // 저장(내려받기) 단추를 누르면 저장 대신 바깥 브라우저로
    const onClick = (e) => {
      const a = e.target.closest && e.target.closest('a[download]');
      if (!a) return;
      e.preventDefault();
      e.stopPropagation();
      setMsg('카카오톡 안에서는 사진이 저장되지 않아요. 열린 크롬(아이폰은 사파리)에서 다시 저장해 주세요.');
      if (!openExternal()) setMsg('오른쪽 아래(또는 위) ⋯ 단추 → 「다른 브라우저로 열기」 또는 「Safari로 열기」를 눌러 주세요.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  if (!kind) return null;
  return (
    <div className="inapp">
      <b>⚠ {kind === 'kakao' ? '카카오톡' : '앱'} 안에서는 사진 저장이 안 돼요</b>
      <span>{ios ? '사파리' : '크롬'}에서 열어야 카드를 사진첩에 저장할 수 있어요.</span>
      <button className="btn primary" onClick={() => { if (!openExternal()) setMsg('오른쪽 아래(또는 위) ⋯ 단추 → 「다른 브라우저로 열기」 또는 「Safari로 열기」를 눌러 주세요.'); }}>
        {ios ? 'Safari로 열기' : '크롬으로 열기'}
      </button>
      {msg && <em>{msg}</em>}
    </div>
  );
}
