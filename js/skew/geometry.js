// Vertical / horizontal skew (perspective correction): the geometry. Pure, no DOM.
//
// The photo is re-projected as if the camera had been turned: H = K·R·K⁻¹, with R the rotation about the axis
// (skewV, skewH) in the picture's own axes (after Straighten) and K a lens whose focal length is the photo's diagonal
// (a "normal" lens; the real one isn't known). One rotation vector for both sliders keeps them independent of order,
// so 90° turns and flips only turn or mirror the vector.
// The "plane" is the skewed photo in the oriented photo's axes: its centre stays at (W/2, H/2), and crop.x / crop.y /
// the crop box are measured in it exactly as without skew. Straighten turns the box in it.
// Matrices are 3 × 3, row by row, acting on column vectors.
export const SKEW_MAX = 30;
const angleOf = value => Math.max(-SKEW_MAX, Math.min(SKEW_MAX, Number(value) || 0));
export const isSkewed = crop => Boolean(crop && (angleOf(crop.skewV) || angleOf(crop.skewH)));

export const mul = (a, b) => [0, 3, 6].flatMap(r => [0, 1, 2].map(c => a[r] * b[c] + a[r + 1] * b[c + 3] + a[r + 2] * b[c + 6]));
export const translate = (x, y) => [1, 0, x, 0, 1, y, 0, 0, 1];
export const scaling = (x, y = x) => [x, 0, 0, 0, y, 0, 0, 0, 1];
export function rotation(degrees) { const t = degrees * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return [c, -s, 0, s, c, 0, 0, 0, 1]; }
export function invert([a, b, c, d, e, f, g, h, i]) {
  const A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, det = a * A + b * B + c * C;
  return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map(v => v / det);
}
export function project(m, x, y) { const w = m[6] * x + m[7] * y + m[8]; return { x: (m[0] * x + m[1] * y + m[2]) / w, y: (m[3] * x + m[4] * y + m[5]) / w }; }
/** Local derivatives of the map at (x, y): [du/dx, du/dy, dv/dx, dv/dy]. */
export function jacobian(m, x, y) {
  const w = m[6] * x + m[7] * y + m[8], p = project(m, x, y);
  return [(m[0] - p.x * m[6]) / w, (m[1] - p.x * m[7]) / w, (m[3] - p.y * m[6]) / w, (m[4] - p.y * m[7]) / w];
}
/** Largest local stretch of the map at (x, y) (the Jacobian's larger singular value). */
export function stretch(m, x, y) {
  const [a, b, c, d] = jacobian(m, x, y), e = (a * a + b * b + c * c + d * d) / 2, det = a * d - b * c;
  return Math.sqrt(e + Math.sqrt(Math.max(0, e * e - det * det)));
}

/** Oriented photo px → plane px. */
export function skewMatrix(W, H, crop) {
  const s = (Number(crop.straighten) || 0) * Math.PI / 180, v = angleOf(crop.skewV), h = angleOf(crop.skewH);
  const ax = v * Math.cos(s) + h * Math.sin(s), ay = h * Math.cos(s) - v * Math.sin(s); // picture axes → photo axes
  const degrees = Math.hypot(ax, ay), t = degrees * Math.PI / 180, x = degrees ? ax / degrees : 0, y = degrees ? ay / degrees : 0;
  const c = Math.cos(t), n = Math.sin(t), k = 1 - c, f = Math.hypot(W, H);
  // Rodrigues' formula with z scaled by the focal length; then the centre goes back to 0 with its shorter scale at 1.
  const R = [c + x * x * k, x * y * k, y * n * f, x * y * k, c + y * y * k, -x * n * f, -y * n / f, x * n / f, c];
  return mul(translate(W / 2, H / 2), mul(scaling(c), mul(translate(-y * n * f / c, x * n * f / c), mul(R, translate(-W / 2, -H / 2)))));
}
export const boxCorners = (cx, cy, width, height, straighten) => {
  const m = rotation(-straighten);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const p = project(m, i * width / 2, j * height / 2); return { x: cx + p.x, y: cy + p.y }; });
};
/** The photo's outline in the plane, clockwise on screen. */
export const planeQuad = (W, H, crop) => { const m = skewMatrix(W, H, crop); return [[0, 0], [W, 0], [W, H], [0, H]].map(([x, y]) => project(m, x, y)); };

/** Output px per plane px: enough that the most squeezed part of the box keeps every source pixel, but never more
 *  pixels than the photo has. */
export function detailScale(W, H, g, crop) {
  const inverse = invert(skewMatrix(W, H, crop));
  const need = Math.max(...boxCorners(g.cx, g.cy, g.width, g.height, crop.straighten).map(p => stretch(inverse, p.x, p.y)));
  return Math.max(1, Math.min(need, Math.sqrt(W * H / (g.width * g.height))));
}

// ---------- The crop box in the skewed photo ----------
/** Half-planes n·centre + scale·e ≤ d: where a box (turned by straighten) may be so that it stays inside the photo. */
function limits(W, H, g, crop) {
  const quad = planeQuad(W, H, crop), corners = boxCorners(0, 0, g.width, g.height, crop.straighten);
  return quad.map((p, i) => {
    const q = quad[(i + 1) % 4], length = Math.hypot(q.x - p.x, q.y - p.y), nx = (q.y - p.y) / length, ny = (p.x - q.x) / length;
    return { nx, ny, d: nx * p.x + ny * p.y, e: Math.max(...corners.map(c => nx * c.x + ny * c.y)) };
  });
}
/** The largest factor the box can be scaled by and still fit somewhere in the photo (a small linear program). */
export function largestFit(W, H, g, crop) {
  const L = limits(W, H, g, crop); let best = 0;
  for (let skip = 0; skip < 4; skip++) {
    const [a, b, c] = L.filter((_, i) => i !== skip), m = [a.nx, a.ny, a.e, b.nx, b.ny, b.e, c.nx, c.ny, c.e];
    const det = m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);
    if (Math.abs(det) < 1e-9 * (a.e + b.e + c.e)) continue;
    const inv = invert(m), [x, y, s] = [0, 3, 6].map(r => inv[r] * a.d + inv[r + 1] * b.d + inv[r + 2] * c.d);
    if (s > best && L.every(l => l.nx * x + l.ny * y + s * l.e <= l.d + 1e-6 * W)) best = s;
  }
  return best;
}
/** How far outside the photo the box reaches (px; ≤ 0 inside). */
export const overhang = (W, H, g, crop) => Math.max(...limits(W, H, g, crop).map(l => l.nx * g.cx + l.ny * g.cy + l.e - l.d));
/** The allowed centre nearest to the box's own (the box must fit). */
export function nearestCentre(W, H, g, crop) {
  const L = limits(W, H, g, crop), c = { x: g.cx, y: g.cy }, inside = p => L.every(l => l.nx * p.x + l.ny * p.y <= l.d - l.e + 1e-6 * W);
  if (inside(c)) return c;
  const candidates = L.map(l => { const t = l.nx * c.x + l.ny * c.y - (l.d - l.e); return { x: c.x - t * l.nx, y: c.y - t * l.ny }; });
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const a = L[i], b = L[j], det = a.nx * b.ny - a.ny * b.nx; if (Math.abs(det) < 1e-9) continue;
    const p = a.d - a.e, q = b.d - b.e; candidates.push({ x: (p * b.ny - q * a.ny) / det, y: (a.nx * q - b.nx * p) / det });
  }
  const distance = p => Math.hypot(p.x - c.x, p.y - c.y);
  return candidates.filter(inside).sort((p, q) => distance(p) - distance(q))[0] || c;
}
