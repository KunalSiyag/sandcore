// The sand bed of the tray: a height field (cm) and, per texel, which sands lie there (two sand
// types and the share of grains of the second), whether it is packed (sculpted, holds any
// slope), how wet it is, how many pebbles and shell bits are in it, and a grain seed that is
// re-rolled wherever sand moves.
import { vn, fbm, clamp, smooth } from '../sand/noise.js';
import { sandSpec, SAND_ID } from './sands.js';
export { SANDS, SAND_ID } from './sands.js';

export class Terrain {
  constructor({ w = 60, d = 34, nx = 2048 } = {}) {
    this.w = w; this.d = d; this.nx = nx; this.nz = Math.round((nx * d) / w); this.dx = w / nx;
    const n = this.nx * this.nz;
    this.H = new Float32Array(n); this.C = new Uint8Array(n * 4); this.M = new Uint8Array(n * 4); this.G = new Uint8Array(n);
    this.seed = 12345; this.dirty = true;
    this.clear();
  }
  rand() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; }
  clear(h = 0, sand = 'beach') {
    const sp = sandSpec(sand);
    this.H.fill(h); this.M.fill(0);
    for (let i = 0; i < this.nx * this.nz; i++) { this.C[i * 4] = sp.a; this.C[i * 4 + 1] = sp.b; this.C[i * 4 + 2] = sp.mix * 255; this.C[i * 4 + 3] = 0; this.G[i] = (Math.random() * 255) | 0; }
    this.dirty = true;
  }
  box(x0, z0, x1, z1) {
    const i0 = Math.max(0, Math.floor(x0 / this.dx)), j0 = Math.max(0, Math.floor(z0 / this.dx));
    const i1 = Math.min(this.nx - 1, Math.ceil(x1 / this.dx)), j1 = Math.min(this.nz - 1, Math.ceil(z1 / this.dx));
    return { i0, j0, i1, j1 };
  }
  snap(b) {
    const w = b.i1 - b.i0 + 1, h = b.j1 - b.j0 + 1, H = new Float32Array(w * h), C = new Uint8Array(w * h * 4), M = new Uint8Array(w * h * 4), G = new Uint8Array(w * h);
    for (let j = 0; j < h; j++) {
      const o = (b.j0 + j) * this.nx + b.i0;
      H.set(this.H.subarray(o, o + w), j * w); C.set(this.C.subarray(o * 4, (o + w) * 4), j * w * 4); M.set(this.M.subarray(o * 4, (o + w) * 4), j * w * 4); G.set(this.G.subarray(o, o + w), j * w);
    }
    return { b, w, h, H, C, M, G };
  }
  restore(s) {
    for (let j = 0; j < s.h; j++) {
      const o = (s.b.j0 + j) * this.nx + s.b.i0;
      this.H.set(s.H.subarray(j * s.w, (j + 1) * s.w), o); this.C.set(s.C.subarray(j * s.w * 4, (j + 1) * s.w * 4), o * 4); this.M.set(s.M.subarray(j * s.w * 4, (j + 1) * s.w * 4), o * 4); this.G.set(s.G.subarray(j * s.w, (j + 1) * s.w), o);
    }
    this.dirty = true;
  }
  /** fn(idx, x, z) over a world-space box */
  each(bb, fn) {
    const b = this.box(...bb);
    for (let j = b.j0; j <= b.j1; j++) { const z = (j + 0.5) * this.dx; for (let i = b.i0; i <= b.i1; i++) fn(j * this.nx + i, (i + 0.5) * this.dx, z); }
    this.dirty = true;
  }
  hAt(x, z) { const i = clamp(Math.floor(x / this.dx), 0, this.nx - 1), j = clamp(Math.floor(z / this.dx), 0, this.nz - 1); return this.H[j * this.nx + i]; }
  /** Lay sand of a spec at texel i with probability k (grains either belong to the new sand or not). */
  setSand(i, sp, k = 1, packed) {
    const o = i * 4;
    if (sp && (k >= 1 || this.rand() < k)) { this.C[o] = sp.a; this.C[o + 1] = sp.b; this.C[o + 2] = sp.mix * 255; }
    if (packed != null && k > 0.5) this.C[o + 3] = packed * 255;
  }
  /** Immediate dent (a footprint, a pawprint): an ellipse pressed in, sand pushed to its rim. */
  dent(x, z, rx, rz, ang, depth) {
    const c = Math.cos(ang), s = Math.sin(ang), R = Math.max(rx, rz) * 1.8;
    let removed = 0; const rim = [];
    this.each([x - R, z - R, x + R, z + R], (i, px, pz) => {
      const dx = px - x, dz = pz - z, u = (dx * c + dz * s) / rx, v = (-dx * s + dz * c) / rz, r = Math.hypot(u, v);
      if (r < 1) { const d = depth * (1 - r * r) * (0.85 + 0.3 * vn(px * 20, pz * 20)); this.H[i] -= d; removed += d; this.G[i] = (this.rand() * 255) | 0; }
      else if (r < 1.6) rim.push(i, Math.exp(-(((r - 1.2) / 0.22) ** 2)));
    });
    let w = 0; for (let k = 1; k < rim.length; k += 2) w += rim[k];
    if (w > 0) for (let k = 0; k < rim.length; k += 2) this.H[rim[k]] += (removed * rim[k + 1]) / w;
    this.dirty = true;
  }
  /** Dry sand slumps to its angle of repose (packed cells hold). */
  relax(bb, iters = 4, slope = 0.68) {
    const b = this.box(...bb), nx = this.nx, H = this.H, C = this.C, thr = slope * this.dx;
    for (let it = 0; it < iters; it++) {
      const flip = it & 1;
      for (let jj = b.j0 + 1; jj < b.j1; jj++) {
        const j = flip ? b.j1 - (jj - b.j0) : jj;
        for (let ii = b.i0 + 1; ii < b.i1; ii++) {
          const i = flip ? b.i1 - (ii - b.i0) : ii, k = j * nx + i;
          if (C[k * 4 + 3] > 128) continue;
          const h = H[k];
          for (const o of [1, -1, nx, -nx]) {
            const dlt = h - H[k + o] - thr;
            if (dlt > 0) { const m = dlt * 0.22; H[k] -= m; H[k + o] += m; this.G[k] = (this.rand() * 255) | 0; this.G[k + o] = (this.rand() * 255) | 0; }
          }
        }
      }
    }
    this.dirty = true;
  }
}

const pad = (bb, r) => [bb[0] - r, bb[1] - r, bb[2] + r, bb[3] + r];
const bbOfPts = (pts) => [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))];
function segDist(x, z, pts) {
  let best = 1e9, bu = 0, acc = 0, total = 0;
  for (let k = 1; k < pts.length; k++) total += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
  for (let k = 1; k < pts.length; k++) {
    const [ax, az] = pts[k - 1], [bx, bz] = pts[k], vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1e-9;
    const t = clamp(((x - ax) * vx + (z - az) * vz) / L2), dx = x - ax - vx * t, dz = z - az - vz * t, d = Math.hypot(dx, dz), L = Math.sqrt(L2);
    if (d < best) { best = d; bu = (acc + t * L) / (total || 1); }
    acc += L;
  }
  return [best, bu];
}
function cut(pts, u) { // the path up to fraction u
  if (u >= 1) return pts;
  let total = 0; const L = [];
  for (let k = 1; k < pts.length; k++) { const l = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); L.push(l); total += l; }
  let want = u * total; const out = [pts[0]];
  for (let k = 1; k < pts.length; k++) {
    if (want <= L[k - 1]) { const t = want / (L[k - 1] || 1); out.push([pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * t, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * t]); return out; }
    want -= L[k - 1]; out.push(pts[k]);
  }
  return out;
}

/** Set the bed toward a height (and colour) with a front moving across: the tray reset by a palm or the wind. */
export function level({ bb, height, sand, col, wet, packed = 0, dir = 0, poses = 24, rough = 0, seed = 3, soft = 0.04 }) {
  const cx = Math.cos(dir), cz = Math.sin(dir), hf = typeof height === 'function' ? height : () => height;
  const ps = [[bb[0], bb[1]], [bb[2], bb[1]], [bb[0], bb[3]], [bb[2], bb[3]]].map(([x, z]) => x * cx + z * cz);
  const pmin = Math.min(...ps), pmax = Math.max(...ps), sp = sandSpec(sand ?? col);
  return {
    bbox: bb, poses,
    apply(T, p) {
      T.each(bb, (i, x, z) => {
        const f = ((x * cx + z * cz) - pmin) / (pmax - pmin || 1);
        const fr = p * 1.12 - 0.06 * vn(x * 0.3 + seed, z * 0.3) - 0.02 * vn(x * 3, z * 3);
        const m = smooth(0, soft, fr - f);
        if (m <= 0) return;
        const t = hf(x, z) + rough * (fbm(x * 0.5 + seed, z * 0.5, 3) - 0.5);
        const d = t - T.H[i];
        T.H[i] += d * m;
        if (sp) T.setSand(i, sp, m, packed); else if (m > 0.5) T.C[i * 4 + 3] = packed * 255;
        if (wet != null) T.M[i * 4] += (wet * 255 - T.M[i * 4]) * m;
        if (Math.abs(d * m) > 0.004) T.G[i] = (T.rand() * 255) | 0;
      });
    },
  };
}

/** Sand poured from above onto a point or along a path: piles at the angle of repose. */
export function pile({ pts, mass, slope = 0.66, sand, col, poses = 24, wobble = 0.12, seed = 5, colK = 1, wet = 0 }) {
  const sp = sandSpec(sand ?? col);
  const path = pts.length === 1 ? [pts[0], [pts[0][0] + 1e-3, pts[0][1]]] : pts;
  const reach = Math.sqrt(mass / slope) * 1.6 + 2;
  const bb = pad(bbOfPts(path), reach);
  return {
    bbox: bb, poses,
    apply(T, p) {
      const want = mass * smooth(0, 1, p);
      if (want <= 0) return;
      const b = T.box(...bb), cells = [];
      T.each(bb, (i, x, z) => { const [d] = segDist(x, z, path); cells.push(i, d * (1 + wobble * (vn(x * 1.3 + seed, z * 1.3) - 0.5))); });
      const da = T.dx * T.dx;
      const vol = (apex) => { let v = 0; for (let k = 0; k < cells.length; k += 2) { const t = apex - slope * cells[k + 1] - T.H[cells[k]]; if (t > 0) v += t; } return v * da; };
      let lo = -10, hi = 30;
      for (let it = 0; it < 32; it++) { const mid = (lo + hi) / 2; if (vol(mid) < want) lo = mid; else hi = mid; }
      for (let k = 0; k < cells.length; k += 2) {
        const i = cells[k], t = lo - slope * cells[k + 1] - T.H[i];
        if (t > 0) { T.H[i] += t; if (sp) T.setSand(i, sp, Math.min(1, t * 6) * colK, 0); if (t > 0.08) { T.C[i * 4 + 3] = 0; T.M[i * 4] = wet * 255; T.M[i * 4 + 1] = 0; T.M[i * 4 + 2] = 0; } T.G[i] = (T.rand() * 255) | 0; }
      }
      void b;
    },
  };
}

/** A groove drawn in the sand (finger, stick, keel): the sand moved goes into ridges either side. */
export function carve({ pts, r = 0.3, depth = 0.25, ridge = 1, poses = 12, seed = 7, flat = false }) {
  const bb = pad(bbOfPts(pts), r * 3 + 0.5);
  return {
    bbox: bb, poses,
    apply(T, p) {
      const path = cut(pts, p);
      if (path.length < 2) return;
      let removed = 0, wsum = 0;
      const hit = [];
      T.each(bb, (i, x, z) => {
        const [d] = segDist(x, z, path), a = d / r;
        if (a > 2.6) return;
        const n = 1 + 0.12 * (vn(x * 9 + seed, z * 9) - 0.5);
        if (a < 1.05 * n) {
          const prof = flat ? smooth(1.05, 0.8, a) : Math.sqrt(Math.max(0, 1 - (a / 1.05) ** 2));
          const cutv = depth * prof;
          T.H[i] -= cutv; removed += cutv; T.G[i] = (T.rand() * 255) | 0;
        }
        const w = Math.exp(-(((a - 1.45) / 0.38) ** 2));
        if (w > 0.01) { hit.push(i, w); wsum += w; }
      });
      if (wsum > 0) for (let k = 0; k < hit.length; k += 2) { T.H[hit[k]] += (removed * ridge * hit[k + 1]) / wsum; if (hit[k + 1] > 0.3) T.G[hit[k]] = (T.rand() * 255) | 0; }
    },
  };
}

/** Raise the bed (something pushing up from below, or a sculpted mound of packed sand). */
export function mound({ sdf, bb, height, soft = 1.5, sand, col, wet, packed = 1, poses = 24, rough = 0.15, seed = 9 }) {
  const sp = sandSpec(sand ?? col);
  return {
    bbox: pad(bb, soft + 0.5), poses,
    apply(T, p) {
      const k = smooth(0, 1, p);
      T.each(this.bbox, (i, x, z) => {
        const d = sdf(x, z) + 0.25 * (vn(x * 0.8 + seed, z * 0.8) - 0.5);
        if (d < -soft) return;
        const prof = smooth(-soft, soft, d);
        const hh = (typeof height === 'function' ? height(x, z) : height) * (1 + rough * (fbm(x * 0.6 + seed, z * 0.6, 3) - 0.5));
        T.H[i] += hh * prof * k;
        if (sp) T.setSand(i, sp, prof, prof > 0.5 ? packed : 0);
        if (wet != null && prof > 0.3) T.M[i * 4] = Math.max(T.M[i * 4], wet * 255 * prof);
        if (prof > 0.01) T.G[i] = (T.rand() * 255) | 0;
      });
    },
  };
}

/** A drain opens: sand runs down into a funnel, with spiral grooves. */
export function funnel({ c, r, depth, spiral = 0.4, arms = 3, turn = 0, poses = 48, seed = 4 }) {
  const bb = [c[0] - r - 1, c[1] - r - 1, c[0] + r + 1, c[1] + r + 1];
  return {
    bbox: bb, poses,
    apply(T, p) {
      const k = smooth(0, 1, p);
      T.each(bb, (i, x, z) => {
        const dx = x - c[0], dz = z - c[1], d = Math.hypot(dx, dz);
        if (d > r) return;
        const a = Math.atan2(dz, dx), u = d / r;
        const cone = -depth * k * (1 - u) ** 1.3;
        const sp = spiral * k * Math.sin(arms * a + Math.log(u + 0.05) * 6 + turn * p * 6.283) * Math.sin(Math.PI * u) * (0.6 + 0.4 * vn(x * 2 + seed, z * 2));
        T.H[i] += cone + sp;
        T.G[i] = (T.rand() * 255) | 0;
      });
    },
  };
}

/** Wet the sand (a wave, a pour of water, a sculptor's spray) or let it dry: amount 0..1 toward
 *  the target, inside a shape (sdf < 0) with a soft edge. Wet sand is darker, glossier, packed. */
export function wet({ sdf, bb, amount = 1, soft = 1.2, poses = 24, seed = 11 }) {
  return {
    bbox: pad(bb, soft + 0.5), poses,
    apply(T, p) {
      const k = smooth(0, 1, p);
      T.each(this.bbox, (i, x, z) => {
        const d = sdf(x, z) + 0.6 * (fbm(x * 0.4 + seed, z * 0.4, 3) - 0.5);
        const m = smooth(-soft, soft, d) * k;
        if (m > 0) T.M[i * 4] += (amount * 255 - T.M[i * 4]) * m;
      });
    },
  };
}

/** Scatter pebbles and shell bits in the bed (density 0..1 each), patchy like a real beach,
 *  fading out over `edge` cm at the box's sides. */
export function scatter({ bb, pebbles = 0, shells = 0, patch = 0.25, seed = 13, edge = 4 }) {
  return {
    bbox: bb, poses: 1,
    apply(T) {
      T.each(bb, (i, x, z) => {
        const e = smooth(0, edge, Math.min(x - bb[0], bb[2] - x, z - bb[1], bb[3] - z) + 1.5 * (vn(x * 0.5 + seed, z * 0.5) - 0.5));
        const f = smooth(0.35, 0.75, fbm(x * patch + seed, z * patch, 3));
        T.M[i * 4 + 1] = Math.min(255, pebbles * 255 * (0.15 + 0.85 * f) * e);
        T.M[i * 4 + 2] = Math.min(255, shells * 255 * (0.3 + 0.7 * (1 - f)) * e);
      });
    },
  };
}

/** Coloured sand trickled from a cone or spout along a path: a fine raised line of one colour,
 *  the way sand painters and mandala makers work. width cm, height cm. */
export function trickleLine({ pts, sand, width = 0.35, height = 0.12, poses = 24, seed = 17 }) {
  const sp = sandSpec(sand), bb = pad(bbOfPts(pts), width * 2 + 0.3);
  return {
    bbox: bb, poses,
    apply(T, p) {
      const path = cut(pts, p);
      if (path.length < 2) return;
      T.each(bb, (i, x, z) => {
        const [d] = segDist(x, z, path), w = width * (0.85 + 0.3 * vn(x * 3 + seed, z * 3));
        const a = d / w;
        if (a > 1.6) return;
        const prof = Math.exp(-a * a * 2.2);
        T.H[i] += height * prof;
        // grains land in a soft stripe: inner grains all new colour, the fringe scattered
        if (prof > 0.55 || T.rand() < prof * 1.4) T.setSand(i, sp, 1);
        T.G[i] = (T.rand() * 255) | 0;
      });
    },
  };
}

/** A region filled with one coloured sand (a flood poured and smoothed with a card). */
export function fill({ sdf, bb, sand, height = 0.15, soft = 0.12, poses = 24 }) {
  const sp = sandSpec(sand);
  return {
    bbox: pad(bb, soft + 0.4), poses,
    apply(T, p) {
      T.each(this.bbox, (i, x, z) => {
        const d = sdf(x, z) + 0.05 * (vn(x * 7, z * 7) - 0.5);
        const fr = smooth(0, 1, p * 1.2 - (vn(x * 0.5, z * 0.5) * 0.2));
        const m = smooth(-soft, soft, d);
        if (m <= 0 || fr <= 0) return;
        if (T.rand() < m * fr * 1.6) T.setSand(i, sp, 1);
        T.H[i] += height * m * fr;
        T.G[i] = (T.rand() * 255) | 0;
      });
    },
  };
}

/** Mark the bed as sea (amount 0..1, sdf > 0 inside, soft edge): it then rolls with the swell set
 *  by the look (swellAmp, swellLen, swellDir, swellPhase). */
export function sea({ sdf, bb, amount = 1, soft = 3, poses = 24 }) {
  return {
    bbox: pad(bb, soft + 0.5), poses,
    apply(T, p) {
      const k = smooth(0, 1, p);
      T.each(this.bbox, (i, x, z) => { const m = smooth(-soft, soft, sdf(x, z)) * k; if (m > 0) T.M[i * 4 + 3] += (amount * 255 - T.M[i * 4 + 3]) * m; });
    },
  };
}
