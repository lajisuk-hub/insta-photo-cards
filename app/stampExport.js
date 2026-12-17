// 완성 영상에 어린이집 이름을 박아 새 mp4 로 (휴대폰 안에서만, 소리는 그대로 복사)
import { Input, Output, Conversion, BlobSource, ALL_FORMATS, Mp4OutputFormat, BufferTarget, canEncodeVideo } from 'mediabunny';
import { SW, SH, drawName } from './stamped';

export async function supportsStamp() {
  try {
    return typeof VideoEncoder !== 'undefined' && typeof VideoDecoder !== 'undefined' &&
      (await canEncodeVideo('avc', { width: SW, height: SH }));
  } catch { return false; }
}

export async function stampVideo({ t, base, name, onProgress }) {
  const canvas = document.createElement('canvas');
  canvas.width = SW; canvas.height = SH;
  const ctx = canvas.getContext('2d');
  const input = new Input({ source: new BlobSource(base), formats: ALL_FORMATS });
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target });
  const conversion = await Conversion.init({
    input, output,
    video: {
      forceTranscode: true,
      codec: 'avc',
      bitrate: 2_500_000,
      keyFrameInterval: 2,
      process: (sample) => {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, SW, SH);
        sample.draw(ctx, 0, 0, SW, SH);
        drawName(ctx, t, name);
        return canvas;
      },
      processedWidth: SW,
      processedHeight: SH,
    },
  });
  if (!conversion.isValid) throw new Error('이 휴대폰에서는 영상을 바꿀 수 없어요');
  conversion.onProgress = (p) => onProgress && onProgress(p);
  await conversion.execute();
  onProgress && onProgress(1);
  return new Blob([target.buffer], { type: 'video/mp4' });
}
