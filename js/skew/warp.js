// The skew resampler. Pure: no DOM, used in the Worker (and on the main thread for tiny thumbs).
//
// Inverse-mapped, one pass: every output pixel centre goes through the whole transform (crop, straighten, skew, turn,
// flip) to one source position and is rebuilt there with Lanczos-3 (6 × 6 source pixels; a whole-pixel map copies
// exactly). Where the map squeezes the photo, the kernel widens along each source axis by the local derivatives, so
// detail is averaged instead of aliasing. Half of any overshoot beyond the nearest four pixels is taken back, which
// keeps roof lines against a bright sky free of halos. Edges repeat; alpha is premultiplied.
const LOBES = 3, STEPS = 1024, sinc = x => (x ? Math.sin(Math.PI * x) / (Math.PI * x) : 1);
const lanczos = x => { x = Math.abs(x); return x < LOBES ? sinc(x) * sinc(x / LOBES) : 0; };
const TABLE = (() => { // six weights per sub-pixel step, summing to 1
  const table = new Float32Array((STEPS + 1) * 6);
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS; let sum = 0;
    for (let k = 0; k < 6; k++) sum += table[i * 6 + k] = lanczos(k - 2 - t);
    for (let k = 0; k < 6; k++) table[i * 6 + k] /= sum;
  }
  return table;
})();

/** Resamples `src` ({ data, width, height }, RGBA) into `width` × `height`. `m` maps output px to source px (3 × 3).
 *  `antiring`: 0–1. Returns a Uint8ClampedArray. */
export function warp(src, m, width, height, { antiring = .5 } = {}) {
  const { data, width: sw, height: sh } = src, out = new Uint8ClampedArray(width * height * 4);
  let opaque = true; for (let i = 3; i < data.length; i += 4) if (data[i] !== 255) { opaque = false; break; }
  const [A, B, C, D, E, F, G, H, I] = m;
  let widest = 1; // squeezed anywhere? (the derivatives are largest at a corner)
  for (const [x, y] of [[0, 0], [width, 0], [0, height], [width, height]]) {
    const w = G * x + H * y + I, u = (A * x + B * y + C) / w, v = (D * x + E * y + F) / w;
    widest = Math.max(widest, Math.hypot(A - u * G, B - u * H) / w, Math.hypot(D - v * G, E - v * H) / w);
  }
  const adaptive = widest > 1.02, taps = Math.ceil(2 * LOBES * widest) + 2;
  const wx = new Float32Array(taps), wy = new Float32Array(taps);
  const cx = new Int32Array(taps);
  const fill = (weights, centre, scale) => { // weights for a widened kernel; returns the first index
    const first = Math.ceil(centre - LOBES * scale), count = Math.min(taps, Math.floor(centre + LOBES * scale) - first + 1);
    let sum = 0; for (let k = 0; k < count; k++) sum += weights[k] = lanczos((first + k - centre) / scale);
    for (let k = 0; k < count; k++) weights[k] /= sum;
    return first;
  };
  const maxX = sw - 1, maxY = sh - 1;
  for (let y = 0, o = 0; y < height; y++) {
    const py = y + .5;
    for (let x = 0; x < width; x++, o += 4) {
      const px = x + .5, w = 1 / (G * px + H * py + I), U = (A * px + B * py + C) * w, V = (D * px + E * py + F) * w;
      const u = U - .5, v = V - .5, fx = Math.floor(u), fy = Math.floor(v);
      let x0 = fx - 2, y0 = fy - 2, nx = 6, ny = 6, ox = 0, oy = 0, kx = TABLE, ky = TABLE;
      let wide = 1, tall = 1;
      if (adaptive) { wide = Math.hypot(A - U * G, B - U * H) * w; tall = Math.hypot(D - V * G, E - V * H) * w; }
      if (wide > 1.02) { x0 = fill(wx, u, wide); nx = Math.min(taps, Math.floor(u + LOBES * wide) - x0 + 1); kx = wx; } else ox = Math.round((u - fx) * STEPS) * 6;
      if (tall > 1.02) { y0 = fill(wy, v, tall); ny = Math.min(taps, Math.floor(v + LOBES * tall) - y0 + 1); ky = wy; } else oy = Math.round((v - fy) * STEPS) * 6;
      for (let i = 0; i < nx; i++) { const c = x0 + i; cx[i] = (c < 0 ? 0 : c > maxX ? maxX : c) * 4; }
      let r = 0, g = 0, b = 0, a = 0;
      if (opaque) {
        for (let j = 0; j < ny; j++) {
          const c = y0 + j, row = (c < 0 ? 0 : c > maxY ? maxY : c) * sw * 4, q = ky[oy + j];
          let rr = 0, gg = 0, bb = 0;
          for (let i = 0; i < nx; i++) { const p = row + cx[i], k = kx[ox + i]; rr += data[p] * k; gg += data[p + 1] * k; bb += data[p + 2] * k; }
          r += rr * q; g += gg * q; b += bb * q;
        }
        if (antiring && wide <= 1.02 && tall <= 1.02) {
          const xa = (fx < 0 ? 0 : fx > maxX ? maxX : fx) * 4, xb = (fx + 1 < 0 ? 0 : fx + 1 > maxX ? maxX : fx + 1) * 4;
          const ya = (fy < 0 ? 0 : fy > maxY ? maxY : fy) * sw * 4, yb = (fy + 1 < 0 ? 0 : fy + 1 > maxY ? maxY : fy + 1) * sw * 4;
          const p0 = ya + xa, p1 = ya + xb, p2 = yb + xa, p3 = yb + xb;
          for (let ch = 0; ch < 3; ch++) {
            const e = data[p0 + ch], f = data[p1 + ch], s = data[p2 + ch], t = data[p3 + ch];
            const ef = e > f ? e : f, st = s > t ? s : t, hi = ef > st ? ef : st, el = e < f ? e : f, sl = s < t ? s : t, lo = el < sl ? el : sl;
            const value = ch === 0 ? r : ch === 1 ? g : b, over = value > hi ? value - hi : value < lo ? value - lo : 0;
            if (over) { if (ch === 0) r -= over * antiring; else if (ch === 1) g -= over * antiring; else b -= over * antiring; }
          }
        }
        out[o] = r; out[o + 1] = g; out[o + 2] = b; out[o + 3] = 255;
      } else {
        for (let j = 0; j < ny; j++) {
          const c = y0 + j, row = (c < 0 ? 0 : c > maxY ? maxY : c) * sw * 4, q = ky[oy + j];
          for (let i = 0; i < nx; i++) { const p = row + cx[i], k = kx[ox + i] * q * data[p + 3]; r += data[p] * k; g += data[p + 1] * k; b += data[p + 2] * k; a += k; }
        }
        if (a > 0) { out[o] = r / a; out[o + 1] = g / a; out[o + 2] = b / a; out[o + 3] = a; }
      }
    }
  }
  return out;
}
