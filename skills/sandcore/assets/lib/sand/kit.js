// Drawing helpers: smooth curves, shapes from control points, a finger-written letter set.
import { finger, pour, spread, wipe, sweep, poly, bbOf } from './ops.js';
import { vn } from './noise.js';

/** Catmull-Rom through control points; closed for shapes. */
export function smoothPts(ctrl, closed = false, per = 8) {
  const n = ctrl.length, out = [];
  const P = (i) => (closed ? ctrl[(i + n) % n] : ctrl[Math.max(0, Math.min(n - 1, i))]);
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((c) => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3)));
    }
  }
  if (!closed) out.push(ctrl[n - 1]);
  return out;
}
/** A shape from control points: { sdf, bb, pts }. */
export function shape(ctrl, { smooth = true, at = [0, 0], s = 1, flip = false } = {}) {
  const c = ctrl.map(([x, y]) => [at[0] + (flip ? -x : x) * s, at[1] + y * s]);
  const pts = smooth ? smoothPts(c, true, 6) : c;
  return { sdf: poly(pts), bb: bbOf(pts), pts };
}
export const tf = (pts, at = [0, 0], s = 1, flip = false) => pts.map(([x, y]) => [at[0] + (flip ? -x : x) * s, at[1] + y * s]);
export const arc = (cx, cy, rx, ry, a0, a1, n = 40) => Array.from({ length: n + 1 }, (_, k) => { const a = a0 + (a1 - a0) * k / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
export const wave = (x0, x1, y, amp, len, ph = 0, step = 0.2) => { const out = []; for (let x = x0; x <= x1 + 1e-6; x += step) out.push([x, y + amp * Math.sin((x / len) * 6.283 + ph)]); return out; };
export const jag = (pts, amt, seed = 1) => pts.map(([x, y], k) => [x + amt * (vn(k * 0.7 + seed, 1) - 0.5) * 2, y + amt * (vn(k * 0.7 + seed, 2) - 0.5) * 2]);

// a hand-written stroke alphabet, cap height 1
export const LETTERS = {
  T: [[[0, 1], [0.62, 1]], [[0.31, 1], [0.31, 0]]],
  H: [[[0, 1], [0, 0]], [[0.6, 1], [0.6, 0]], [[0, 0.52], [0.6, 0.52]]],
  E: [[[0.56, 1], [0, 1], [0, 0], [0.58, 0]], [[0, 0.52], [0.46, 0.52]]],
  O: [arc(0.33, 0.5, 0.34, 0.5, Math.PI / 2, Math.PI / 2 + 6.4, 36)],
  D: [[[0, 0], [0, 1]], [[0, 1], ...arc(0.12, 0.5, 0.48, 0.5, Math.PI / 2, -Math.PI / 2, 24), [0, 0]]],
  Y: [[[0, 1], [0.31, 0.5]], [[0.63, 1], [0.31, 0.5], [0.31, 0]]],
  S: [smoothPts([[0.56, 0.86], [0.3, 1], [0.06, 0.86], [0.1, 0.62], [0.33, 0.5], [0.54, 0.37], [0.57, 0.14], [0.3, 0], [0.02, 0.14]], false, 6)],
  N: [[[0, 0], [0, 1], [0.6, 0], [0.6, 1]]],
};
/** Finger-write a word; returns ops (one per stroke). */
export function write(text, x, y, size, { r = 0.22, framesPerCm = 2.2, seed = 1, clean = 0.97 } = {}) {
  const ops = []; let cx = x, k = 0;
  for (const ch of text) {
    if (ch === ' ') { cx += size * 0.55; continue; }
    for (const st of LETTERS[ch]) {
      const pts = jag(st.map(([a, b]) => [cx + a * size, y + b * size]), size * 0.012, seed + k++);
      const len = pts.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
      ops.push(finger({ pts, r, clean, tip: 0.2, seed: seed + k * 7, poses: Math.max(3, Math.round(len * framesPerCm)) }));
    }
    cx += size * (ch === 'O' || ch === 'D' ? 0.92 : 0.86);
  }
  return ops;
}
export const textWidth = (text, size) => [...text].reduce((w, ch) => w + size * (ch === ' ' ? 0.55 : ch === 'O' || ch === 'D' ? 0.92 : 0.86), 0) - size * 0.24;

/** Fill a shape with sand: arrives as a front, then its edges are tidied. */
export function fillShape(sh, thick, poses = 10, o = {}) { return spread({ sdf: sh.sdf, bb: sh.bb, thick, poses, dir: o.dir ?? 0, rough: o.rough ?? 0.22, seed: o.seed ?? 3, add: o.add }); }
export function clearShape(sh, poses = 8, o = {}) { return wipe({ sdf: sh.sdf, bb: sh.bb, keep: o.keep ?? 0, poses, dir: o.dir ?? 0, rim: o.rim ?? 0.3, seed: o.seed ?? 4 }); }
export const lineOp = (pts, r, poses, o = {}) => finger({ pts, r, poses, clean: o.clean ?? 0.97, tip: o.tip ?? 0.25, seed: o.seed ?? 1, taper: o.taper });
export const pourOp = (pts, w, amt, poses, o = {}) => pour({ pts, w, amt, poses, seed: o.seed ?? 2, scatter: o.scatter ?? 0.06, mask: o.mask });
export const sweepOp = (pts, r, poses, o = {}) => sweep({ pts, r, poses, side: o.side ?? 0, strength: o.strength ?? 0.9, haze: o.haze ?? 0.1, tip: o.tip ?? 0.25, seed: o.seed ?? 3 });
