// 한 장 → 6초 mp4 하나. 휴대폰 안에서만 만든다.
import { Output, Mp4OutputFormat, BufferTarget, CanvasSource, canEncodeVideo } from 'mediabunny';
import { PW, PH, STEPS, SEC, mk, freeCanvas, buildOverlay, drawMoving } from './movingDraw';
const FPS = 30, HOLD = 5;

export async function supportsFast() {
  try { return typeof VideoEncoder !== 'undefined' && (await canEncodeVideo('avc', { width: PW, height: PH })); } catch { return false; }
}
export async function exportPage({ page, light, pen, img, adj, fast, onProgress }) {
  const ov = await buildOverlay(page, light, pen), c = mk(PW, PH), ctx = c.getContext('2d');
  try {
    if (fast) {
      const target = new BufferTarget(), output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target });
      const src = new CanvasSource(c, { codec: 'avc', bitrate: 6_000_000, keyFrameInterval: 2 });
      output.addVideoTrack(src, { frameRate: FPS });
      await output.start();
      const n = SEC * FPS;
      for (let f = 0; f < n; f++) {
        if (f % HOLD === 0) { drawMoving(ctx, PW, img, adj, ov, (f / HOLD) % STEPS); onProgress(f / n); }
        await src.add(f / FPS, 1 / FPS);
      }
      await output.finalize();
      return new Blob([target.buffer], { type: 'video/mp4' });
    }
    // 오래된 휴대폰: 실제 시간대로 녹화
    const types = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
    const mime = types.find((x) => window.MediaRecorder && MediaRecorder.isTypeSupported(x)) || '';
    const rec = new MediaRecorder(c.captureStream(FPS), mime ? { mimeType: mime, videoBitsPerSecond: 6_000_000 } : undefined), parts = [];
    rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
    const done = new Promise((r) => { rec.onstop = r; });
    drawMoving(ctx, PW, img, adj, ov, 0); rec.start(500);
    const t0 = performance.now();
    await new Promise((res) => { const tick = () => { const t = (performance.now() - t0) / 1000; if (t >= SEC) return res(); drawMoving(ctx, PW, img, adj, ov, Math.floor(t * FPS / HOLD)); onProgress(t / SEC); requestAnimationFrame(tick); }; tick(); });
    rec.stop(); await done;
    return new Blob(parts, { type: (mime || 'video/webm').split(';')[0] });
  } finally { ov.free(); freeCanvas(c); }
}
