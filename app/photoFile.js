// 고른 사진 파일을 여는 곳(모든 틀이 함께 씀). 사진은 이 휴대폰 안에서만 처리된다.
// 갤럭시 「고효율」·아이폰 사진(HEIC)은 크롬이 못 열어서, 그때만 변환 도구를 내려받아 JPG로 바꿔 다시 연다.
const loadImg = (src) => new Promise((res, rej) => {
  const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src;
});

async function heicToJpg(file) {
  const note = document.createElement('div');
  note.className = 'photoWait'; note.setAttribute('role', 'status');
  note.textContent = '📷 사진을 여는 중이에요… 잠시만 기다려 주세요';
  document.body.appendChild(note);
  try {
    const { heicTo } = await import('heic-to');
    return await heicTo({ blob: file, type: 'image/jpeg', quality: 0.92 });
  } finally { note.remove(); }
}

// 휴대폰 사진은 크니까 긴 쪽 2000px로 줄여 둔다
export async function fileToDataUrl(file) {
  let url = URL.createObjectURL(file);
  try {
    let im;
    try { im = await loadImg(url); } catch {
      const jpg = await heicToJpg(file);
      URL.revokeObjectURL(url);
      url = URL.createObjectURL(jpg);
      im = await loadImg(url);
    }
    const s = Math.min(1, 2000 / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.9);
  } finally { URL.revokeObjectURL(url); }
}
