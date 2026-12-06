// 이 휴대폰(브라우저) 안에만 저장. 사진은 인터넷 어디에도 올라가지 않는다.
const DB = 'insta-photo-cards';
function open() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('s');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
export async function load(key) {
  try {
    const db = await open();
    return await new Promise((res) => {
      const q = db.transaction('s').objectStore('s').get(key);
      q.onsuccess = () => res(q.result || null);
      q.onerror = () => res(null);
    });
  } catch { return null; }
}
export async function save(key, val) {
  try {
    const db = await open();
    await new Promise((res) => {
      const t = db.transaction('s', 'readwrite');
      t.objectStore('s').put(val, key);
      t.oncomplete = res; t.onerror = res;
    });
  } catch {}
}
