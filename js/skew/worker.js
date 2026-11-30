// Skew off the main thread. In: { bitmap, matrix, width, height } (bitmap transferred). Out: { bitmap } or { error }.
import { warp } from './warp.js';

self.onmessage = ({ data: { bitmap, matrix, width, height } }) => {
  try {
    const { width: sw, height: sh } = bitmap;
    let canvas = new OffscreenCanvas(sw, sh), ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(bitmap, 0, 0); bitmap.close();
    let source = ctx.getImageData(0, 0, sw, sh);
    canvas.width = canvas.height = 1; canvas = ctx = null;
    const pixels = new ImageData(warp(source, matrix, width, height), width, height); source = null;
    const out = new OffscreenCanvas(width, height);
    out.getContext('2d').putImageData(pixels, 0, 0);
    const result = out.transferToImageBitmap();
    self.postMessage({ bitmap: result }, [result]);
  } catch (error) {
    self.postMessage({ error: String(error?.message || error) });
  }
};
