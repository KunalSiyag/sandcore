// Letters drawn into the sand with a fingertip (the stroke alphabet from the light-table kit).
import { LETTERS, jag } from '../sand/kit.js';
import { carve } from './terrain.js';
export function writeSand(text, x, z, size, { r = 0.3, depth = 0.3, framesPerCm = 1.2, seed = 1 } = {}) {
  const ops = []; let cx = x, k = 0;
  for (const ch of text) {
    if (ch === ' ') { cx += size * 0.55; continue; }
    for (const st of LETTERS[ch]) {
      const pts = jag(st.map(([a, b]) => [cx + a * size, z - b * size]), size * 0.01, seed + k++);
      const len = pts.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
      ops.push(carve({ pts, r, depth, poses: Math.max(3, Math.round(len * framesPerCm)), seed: seed + k * 7 }));
    }
    cx += size * (ch === 'O' || ch === 'D' ? 0.92 : 0.86);
  }
  return ops;
}
export const sandTextWidth = (text, size) => [...text].reduce((w, ch) => w + size * (ch === ' ' ? 0.55 : ch === 'O' || ch === 'D' ? 0.92 : 0.86), 0) - size * 0.24;
