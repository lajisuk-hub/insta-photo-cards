// 휴대폰 안에서 mp4 영상 만들기 (인터넷으로 아무것도 올리지 않음)
import { Output, Mp4OutputFormat, BufferTarget, CanvasSource, Input, BlobSource, ALL_FORMATS, CanvasSink, canEncodeVideo } from 'mediabunny';
import { RW, RH, FPS, drawFrame, sceneStarts, totalDur } from './reel';

const XF = 0.5;

// 영상 장면의 프레임을 순서대로 꺼내 주는 도우미 (mediabunny 로 안 되면 <video> 를 한 장씩 옮겨 가며)
async function makeVideoReader(blob, times) {
  try {
    const input = new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });
    const track = await input.getPrimaryVideoTrack();
    if (!track || !(await track.canDecode())) throw new Error('no-decode');
    const w0 = track.displayWidth, h0 = track.displayHeight;
    const s = Math.min(1, Math.max(RW / w0, RH / h0) * 1.6); // 확대 여유를 남기고 줄임
    const sink = new CanvasSink(track, { width: Math.round(w0 * s), height: Math.round(h0 * s), fit: 'fill', poolSize: 2 });
    const it = sink.canvasesAtTimestamps(times);
    let last = null;
    return {
      async next() {
        const r = await it.next();
        if (!r.done && r.value) last = r.value.canvas;
        return last ? { src: last, w: last.width, h: last.height } : null;
      },
      close() { try { it.return(); } catch {} },
    };
  } catch {
    // 대체: <video> 를 원하는 시각으로 옮겨 가며 그림
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.src = URL.createObjectURL(blob);
    await new Promise((res, rej) => { v.onloadeddata = res; v.onerror = rej; });
    let n = 0;
    return {
      async next() {
        const tt = times[n++];
        if (tt == null) return { src: v, w: v.videoWidth, h: v.videoHeight };
        if (Math.abs(v.currentTime - tt) > 0.001) {
          await new Promise((res) => { v.onseeked = res; v.currentTime = tt; setTimeout(res, 1500); });
        }
        return { src: v, w: v.videoWidth, h: v.videoHeight };
      },
      close() { URL.revokeObjectURL(v.src); },
    };
  }
}

// 장면 k 가 화면에 보이는 프레임들의 「영상 안 시각」 목록
function timesForScene(scenes, k, clip) {
  const starts = sceneStarts(scenes);
  const n = Math.round(totalDur(scenes) * FPS);
  const out = [];
  const max = Math.max(0, (clip.dur || 999) - 0.05);
  for (let f = 0; f < n; f++) {
    const t = f / FPS;
    const vis = (t >= starts[k] && t < starts[k] + scenes[k].dur) ||
      (k > 0 && t >= starts[k] - XF && t < starts[k]);
    if (vis) out.push(Math.min(max, (clip.start || 0) + Math.max(0, t - starts[k])));
  }
  return out;
}

export async function supportsFastExport() {
  try { return typeof VideoEncoder !== 'undefined' && (await canEncodeVideo('avc', { width: RW, height: RH })); } catch { return false; }
}

/**
 * scenes: [{dur, small, big}], name, medias: [{kind:'photo', img, adj} | {kind:'video', blob, start, dur}]
 * onProgress(0~1). 돌려주는 값: mp4 Blob
 */
export async function exportReel({ scenes, name, medias, onProgress }) {
  const canvas = document.createElement('canvas');
  canvas.width = RW; canvas.height = RH;
  const ctx = canvas.getContext('2d');
  const starts = sceneStarts(scenes);
  const n = Math.round(totalDur(scenes) * FPS);

  const readers = await Promise.all(medias.map((m, k) =>
    m.kind === 'video' ? makeVideoReader(m.blob, timesForScene(scenes, k, m)) : null));
  const current = medias.map(() => null);

  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target });
  const source = new CanvasSource(canvas, { codec: 'avc', bitrate: 7_000_000, keyFrameInterval: 2 });
  output.addVideoTrack(source, { frameRate: FPS });
  await output.start();

  try {
    for (let f = 0; f < n; f++) {
      const t = f / FPS;
      // 이번 프레임에 보이는 영상 장면만 한 장씩 꺼낸다
      for (let k = 0; k < medias.length; k++) {
        if (!readers[k]) continue;
        const vis = (t >= starts[k] && t < starts[k] + scenes[k].dur) || (k > 0 && t >= starts[k] - XF && t < starts[k]);
        if (vis) current[k] = await readers[k].next();
      }
      drawFrame(ctx, {
        scenes, name, t,
        media: (k) => {
          const m = medias[k];
          if (!m) return null;
          if (m.kind === 'video') return current[k] ? { ...current[k], adj: m.adj, photo: false } : null;
          return m.img ? { src: m.img, w: m.img.naturalWidth, h: m.img.naturalHeight, adj: m.adj, photo: true, kind: m.def ? 'default' : 'photo' } : null;
        },
      });
      await source.add(t, 1 / FPS);
      if (f % 10 === 0) onProgress && onProgress(f / n);
    }
    await output.finalize();
  } finally {
    readers.forEach((r) => r && r.close());
  }
  onProgress && onProgress(1);
  return new Blob([target.buffer], { type: 'video/mp4' });
}

// 오래된 휴대폰용 대체 방법: 화면을 실제 시간대로 녹화 (영상 장면은 <video> 를 재생)
export async function exportReelRealtime({ scenes, name, medias, onProgress }) {
  const canvas = document.createElement('canvas');
  canvas.width = RW; canvas.height = RH;
  const ctx = canvas.getContext('2d');
  const starts = sceneStarts(scenes);
  const total = totalDur(scenes);
  const vids = await Promise.all(medias.map(async (m) => {
    if (m.kind !== 'video') return null;
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.src = URL.createObjectURL(m.blob);
    await new Promise((res) => { v.onloadeddata = res; v.onerror = res; });
    v.currentTime = m.start || 0;
    return v;
  }));
  const types = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
  const mime = types.find((x) => window.MediaRecorder && MediaRecorder.isTypeSupported(x)) || '';
  const stream = canvas.captureStream(FPS);
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 7_000_000 } : undefined);
  const chunks = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise((res) => (rec.onstop = res));
  const media = (k) => {
    const m = medias[k];
    if (!m) return null;
    if (m.kind === 'video') return vids[k] ? { src: vids[k], w: vids[k].videoWidth, h: vids[k].videoHeight, adj: m.adj } : null;
    return m.img ? { src: m.img, w: m.img.naturalWidth, h: m.img.naturalHeight, adj: m.adj, photo: true, kind: m.def ? 'default' : 'photo' } : null;
  };
  drawFrame(ctx, { scenes, name, t: 0, media });
  rec.start(500);
  const t0 = performance.now();
  await new Promise((res) => {
    const tick = () => {
      const t = (performance.now() - t0) / 1000;
      if (t >= total) return res();
      vids.forEach((v, k) => {
        if (!v) return;
        const vis = t >= starts[k] - XF && t < starts[k] + scenes[k].dur;
        if (vis && v.paused) v.play().catch(() => {});
        if (!vis && !v.paused) v.pause();
      });
      drawFrame(ctx, { scenes, name, t, media });
      onProgress && onProgress(t / total);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  rec.stop();
  await done;
  vids.forEach((v) => v && URL.revokeObjectURL(v.src));
  onProgress && onProgress(1);
  return new Blob(chunks, { type: (mime || 'video/webm').split(';')[0] });
}
