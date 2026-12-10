// What hands do to sand on a light table. Each op is { bbox, poses, apply(F, p, phase) }; apply
// redraws the op at progress p (0..1] over the sand that was there before it started.
// Positions in cm, sand thickness in mm. Sand is conserved where a hand pushes it: what a
// finger clears piles up in ridges beside the line and in a heap at the fingertip.
import { vn, fbm, clamp, smooth } from './noise.js';

function pathInfo(pts) {
  const cum = [0];
  for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { cum, len: cum[cum.length - 1], bb: [x0, y0, x1, y1] };
}
const pad = (b, r) => [b[0] - r, b[1] - r, b[2] + r, b[3] + r];
function pointAt(pts, cum, l) {
  for (let k = 1; k < pts.length; k++) if (cum[k] >= l) {
    const f = (l - cum[k - 1]) / ((cum[k] - cum[k - 1]) || 1);
    return [pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * f, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * f, pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]];
  }
  const n = pts.length - 1; return [pts[n][0], pts[n][1], pts[n][0] - pts[n - 1][0], pts[n][1] - pts[n - 1][1]];
}

/** Drop a heap of sand (gaussian) at a point, with stray grains round it. */
function heap(F, x, y, r, mass) {
  if (mass <= 0) return;
  const peak = mass / (Math.PI * r * r);   // mm: a gaussian of radius r holding mass (mm*cm^2)
  const R = r * 2.2;
  F.eachBox([x - R, y - R, x + R, y + R], (i, px, py) => {
    const d2 = ((px - x) ** 2 + (py - y) ** 2) / (r * r);
    if (d2 > 4.84) return;
    F.S[i] += peak * Math.exp(-d2) * (0.8 + 0.4 * F.rand());
    if (d2 < 3) F.G[i] = F.rand();
  });
}

/**
 * A fingertip drawn through the sand: a clean line of light with grain ridges along both
 * sides and a little heap pushed ahead of the tip. o: { pts, r, clean, tip, seed }
 */
export function finger(o) {
  const { pts } = o, info = pathInfo(pts), seed = o.seed ?? 1;
  const clean = o.clean ?? 0.97, tip = o.tip ?? 0.3, W = 2.2;
  const rad = pts.map((_, k) => o.r * W * (1 + 0.12 * (vn(seed + info.cum[k] * 2.3, 1.7) - 0.5)) * (o.taper ? 1 - o.taper * info.cum[k] / (info.len || 1) : 1));
  const bin = 0.3;
  return {
    bbox: pad(info.bb, o.r * W + 0.6), poses: o.poses ?? 1,
    apply(F, p) {
      const len = Math.max(1e-3, p * info.len);
      const b = F.stampPath(pts, rad, len);
      if (!b) return;
      const nb = Math.ceil(len / bin) + 2, rem = new Float32Array(nb), ks = new Float32Array(nb);
      const S = F.S, G = F.G;
      F.eachStroke(b, (i, us, l, r, x, y) => {
        const a = Math.abs(us) * W, k = Math.min(nb - 1, Math.floor(l / bin));
        const edge = a + 0.22 * (vn(x * 38 + seed, y * 38) - 0.5) + 0.12 * (vn(l * 4, seed) - 0.5);
        if (edge < 1.08) {
          const f = clean * (1 - smooth(0.78, 1.08, edge));
          const s = S[i], m = s * f;
          S[i] = s - m; rem[k] += m;
          if (f > 0.05) G[i] = F.rand();
          if (a < 0.85 && F.rand() < 0.01 * clean) S[i] += 0.1 + 0.15 * F.rand();   // a stray grain left behind
        } else {
          ks[k] += Math.exp(-(((a - 1.32) / 0.3) ** 2));
        }
      }, false);
      let total = 0;
      for (let k = 0; k < nb; k++) total += rem[k];
      F.eachStroke(b, (i, us, l) => {
        const a = Math.abs(us) * W, k = Math.min(nb - 1, Math.floor(l / bin));
        const edge = a + 0.22 * (vn(l * 38 + seed, us * 9) - 0.5);
        if (edge < 1.08 || ks[k] <= 0) return;
        const kk = Math.exp(-(((a - 1.32) / 0.3) ** 2));
        S[i] += rem[k] * (1 - tip) * kk / ks[k] * (0.75 + 0.5 * F.rand());
        G[i] = F.rand();
      });
      const [ex, ey, dx, dy] = pointAt(pts, info.cum, len), dl = Math.hypot(dx, dy) || 1;
      heap(F, ex + dx / dl * o.r * 0.9, ey + dy / dl * o.r * 0.9, o.r * 0.9, total * tip * F.dx * F.dx);
      F.relax([b[0] * F.dx, b[1] * F.dx, b[2] * F.dx, b[3] * F.dx], 2);
    },
  };
}

/**
 * The side of the hand or the palm swept across: pushes sand to one side (or both), leaves a
 * thin streaky haze behind and a soft bank at the edge. o: { pts, r, strength, haze, side, tip }
 */
export function sweep(o) {
  const { pts } = o, info = pathInfo(pts), seed = o.seed ?? 3;
  const W = 1.35, strength = o.strength ?? 0.85, haze = o.haze ?? 0.12, side = o.side ?? 0, tip = o.tip ?? 0.25;
  const rad = pts.map(() => o.r * W);
  const bin = 0.5;
  return {
    bbox: pad(info.bb, o.r * W + 1.2), poses: o.poses ?? 1,
    apply(F, p) {
      const len = Math.max(1e-3, p * info.len);
      const b = F.stampPath(pts, rad, len);
      if (!b) return;
      const nb = Math.ceil(len / bin) + 2, rem = new Float32Array(nb), ks = new Float32Array(nb);
      const S = F.S, G = F.G;
      const onSide = (us) => side === 0 || Math.sign(us) === side;
      F.eachStroke(b, (i, us, l, r, x, y) => {
        const a = Math.abs(us) * W, k = Math.min(nb - 1, Math.floor(l / bin));
        const e = a + 0.16 * (vn(x * 20 + seed, y * 20) - 0.5);
        if (e < 1) {
          // streaks: the skin's ridges and the gaps between fingers drag lines along the sweep
          const streak = 0.82 + 0.36 * vn(us * r * 26 + seed, l * 0.6) * (0.6 + 0.4 * vn(us * r * 7, l * 0.2 + seed));
          const f = clamp(strength * (1 - smooth(0.7, 1.0, e)) * streak);
          const s = S[i], keep = Math.min(s, haze * (0.4 + 1.2 * fbm(x * 9 + seed, y * 9, 3)));
          const ns = s * (1 - f) + keep * f;
          rem[k] += s - ns; S[i] = ns;
          if (f > 0.05) G[i] = F.rand();
        } else if (onSide(us)) ks[k] += Math.exp(-(((a - 1.12) / 0.13) ** 2));
      }, false);
      let total = 0;
      for (let k = 0; k < nb; k++) total += rem[k];
      F.eachStroke(b, (i, us, l) => {
        const a = Math.abs(us) * W, k = Math.min(nb - 1, Math.floor(l / bin));
        if (a < 1 || !onSide(us) || ks[k] <= 0) return;
        S[i] += rem[k] * (1 - tip) * Math.exp(-(((a - 1.12) / 0.13) ** 2)) / ks[k] * (0.7 + 0.6 * F.rand());
        G[i] = F.rand();
      });
      const [ex, ey, dx, dy] = pointAt(pts, info.cum, len), dl = Math.hypot(dx, dy) || 1;
      heap(F, ex + dx / dl * o.r * 0.7, ey + dy / dl * o.r * 0.7, o.r * 0.55, total * tip * F.dx * F.dx);
      F.relax([b[0] * F.dx, b[1] * F.dx, b[2] * F.dx, b[3] * F.dx], 2);
    },
  };
}

/** A thin stream poured from the fist along a path. o: { pts, w, amt, scatter, mask, seed } */
export function pour(o) {
  const { pts } = o, info = pathInfo(pts), seed = o.seed ?? 5, A = 2.6;
  const amt = o.amt ?? 1.2, scatter = o.scatter ?? 0.08;
  const rad = pts.map((_, k) => o.w * A * (1 + 0.25 * (vn(seed + info.cum[k] * 1.3, 4.4) - 0.5)));
  return {
    bbox: pad(info.bb, o.w * A * 1.3 + 0.3), poses: o.poses ?? 1,
    apply(F, p) {
      const len = Math.max(1e-3, p * info.len);
      const b = F.stampPath(pts, rad, len);
      const S = F.S, G = F.G, mask = o.mask;
      F.eachStroke(b, (i, us, l, r, x, y) => {
        const a = Math.abs(us) * A;
        let add = amt * Math.exp(-Math.pow(a * 0.62, 4)) * (0.65 + 0.7 * vn(x * 30 + seed, y * 30)) * (0.8 + 0.4 * vn(l * 2 + seed, 1.1));
        if (F.rand() < scatter * Math.exp(-a * a * 0.2)) add += 0.15 + 0.2 * F.rand();
        if (mask) add *= smooth(-0.06, 0.06, mask(x, y) + 0.08 * (vn(x * 25, y * 25) - 0.5));
        if (add <= 0.004) return;
        S[i] += add; G[i] = F.rand();
      });
      if (b) F.relax([b[0] * F.dx, b[1] * F.dx, b[2] * F.dx, b[3] * F.dx], 2);
    },
  };
}

/**
 * Sand thrown and patted level over an area, arriving as a front moving across it.
 * o: { sdf, bb, thick (mm), dir (rad), rough, seed, add (true: add to what is there) }
 */
export function spread(o) {
  const seed = o.seed ?? 7, dir = o.dir ?? 0, cx = Math.cos(dir), cy = Math.sin(dir), rough = o.rough ?? 0.35;
  const [x0, y0, x1, y1] = o.bb;
  const ps = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => x * cx + y * cy);
  const pmin = Math.min(...ps), pmax = Math.max(...ps);
  return {
    bbox: pad(o.bb, 0.4), poses: o.poses ?? 1,
    apply(F, p) {
      const S = F.S, G = F.G;
      F.eachBox(this.bbox, (i, x, y) => {
        const f = ((x * cx + y * cy) - pmin) / (pmax - pmin);
        const front = p * 1.1 - 0.07 * vn(x * 0.5 + seed, y * 0.5) - 0.025 * vn(x * 3, y * 3) - 0.006 * vn(x * 30, y * 30);
        if (f > front) return;
        const m = smooth(-0.12, 0.12, o.sdf(x, y) + 0.14 * (vn(x * 6 + seed, y * 6) - 0.5) + 0.06 * (vn(x * 40, y * 40) - 0.5));
        if (m <= 0) return;
        const t = o.thick * (1 - rough + 2 * rough * fbm(x * 0.9 + seed, y * 0.9, 4)) * (0.9 + 0.2 * vn(x * 25, y * 25));
        const s = S[i];
        const ns = o.add ? s + t * m : s + Math.max(0, t - s) * m;
        if (ns !== s) { S[i] = ns; G[i] = F.rand(); }
      });
    },
  };
}

/** A pinch of sand sprinkled grain by grain. o: { list:[{x,y,r,n}] } */
export function sprinkle(o) {
  let bb = [1e9, 1e9, -1e9, -1e9];
  for (const d of o.list) bb = [Math.min(bb[0], d.x - d.r), Math.min(bb[1], d.y - d.r), Math.max(bb[2], d.x + d.r), Math.max(bb[3], d.y + d.r)];
  return {
    bbox: pad(bb, 0.2), poses: o.poses ?? 1,
    apply(F, p) {
      const n = Math.ceil(p * o.list.length);
      for (let k = 0; k < n; k++) {
        const d = o.list[k];
        for (let g = 0; g < d.n; g++) {
          const a = F.rand() * 6.283, rr = d.r * Math.sqrt(F.rand()) * (F.rand() < 0.8 ? 0.6 : 1);
          const i = Math.floor((d.x + Math.cos(a) * rr) / F.dx), j = Math.floor((d.y + Math.sin(a) * rr) / F.dx);
          if (i < 0 || j < 0 || i >= F.nx || j >= F.ny) continue;
          const idx = j * F.nx + i;
          F.S[idx] += 0.2 + 0.25 * F.rand(); F.G[idx] = F.rand();
        }
      }
      F.dirty = true;
    },
  };
}

/** A soft pat of the palm: sand settles smoother, edges blur (smoke, clouds, mist). */
export function soften(o) {
  return {
    bbox: pad(o.bb, 0.3), poses: o.poses ?? 1,
    apply(F, p) {
      const [i0, j0, i1, j1] = F.box(...this.bbox), w = i1 - i0 + 1, h = j1 - j0 + 1;
      const R = Math.max(1, Math.round((o.rad ?? 0.2) / F.dx));
      const src = new Float32Array(w * h), tmp = new Float32Array(w * h), out = new Float32Array(w * h);
      for (let j = 0; j < h; j++) src.set(F.S.subarray((j0 + j) * F.nx + i0, (j0 + j) * F.nx + i0 + w), j * w);
      const blur = (a, b2, horiz) => {
        const n = horiz ? w : h, m = horiz ? h : w;
        for (let q = 0; q < m; q++) {
          const at = (k) => (horiz ? q * w + k : k * w + q);
          let acc = 0;
          for (let k = -R; k <= R; k++) acc += a[at(Math.min(n - 1, Math.max(0, k)))];
          for (let k = 0; k < n; k++) { b2[at(k)] = acc / (2 * R + 1); acc += a[at(Math.min(n - 1, k + R + 1))] - a[at(Math.max(0, k - R))]; }
        }
      };
      blur(src, tmp, true); blur(tmp, out, false);
      const k = (o.k ?? 0.8) * p;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const x = (i0 + i + 0.5) * F.dx, y = (j0 + j + 0.5) * F.dx;
        const m = o.sdf ? smooth(-0.3, 0.3, o.sdf(x, y)) : 1;
        if (m <= 0) continue;
        const idx = (j0 + j) * F.nx + i0 + i, s = src[j * w + i];
        F.S[idx] = s + (out[j * w + i] - s) * k * m;
        if (Math.abs(out[j * w + i] - s) > 0.05) F.G[idx] = F.rand();
      }
      F.dirty = true;
    },
  };
}

// ---------- shapes: signed distance, positive inside ----------
export const circle = (cx, cy, r) => (x, y) => r - Math.hypot(x - cx, y - cy);
export const ellipse = (cx, cy, rx, ry) => (x, y) => (1 - Math.hypot((x - cx) / rx, (y - cy) / ry)) * Math.min(rx, ry);
export const rect = (x0, y0, x1, y1) => (x, y) => Math.min(x - x0, x1 - x, y - y0, y1 - y);
export function poly(pts) {
  return (x, y) => {
    let d = Infinity, s = 1;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [ax, ay] = pts[j], [bx, by] = pts[i];
      const ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay;
      const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey));
      d = Math.min(d, Math.hypot(wx - ex * t, wy - ey * t));
      const c1 = y >= ay, c2 = y < by, c3 = ex * wy > ey * wx;
      if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
    }
    return -s * d;
  };
}
export const union = (...f) => (x, y) => { let m = -Infinity; for (const g of f) m = Math.max(m, g(x, y)); return m; };
export const inter = (...f) => (x, y) => { let m = Infinity; for (const g of f) m = Math.min(m, g(x, y)); return m; };
export const minus = (a, b) => (x, y) => Math.min(a(x, y), -b(x, y));
export const bbOf = (pts) => [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))];

/**
 * Sand cleared out of a shape by fingers working across it (a lit window, an eye, a moon),
 * leaving `keep` mm behind and banking what was moved into a rim round the edge.
 * o: { sdf, bb, keep, dir, rim, seed }
 */
export function wipe(o) {
  const seed = o.seed ?? 9, dir = o.dir ?? 0, cx = Math.cos(dir), cy = Math.sin(dir), keep = o.keep ?? 0, rimW = o.rim ?? 0.35;
  const [x0, y0, x1, y1] = o.bb;
  const ps = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => x * cx + y * cy);
  const pmin = Math.min(...ps), pmax = Math.max(...ps);
  return {
    bbox: pad(o.bb, rimW + 0.5), poses: o.poses ?? 1,
    apply(F, p) {
      const S = F.S, G = F.G;
      let removed = 0, wsum = 0;
      const front = (x, y) => p * 1.1 - 0.07 * vn(x * 0.8 + seed, y * 0.8) - 0.02 * vn(x * 5, y * 5);
      F.eachBox(this.bbox, (i, x, y) => {
        const f = ((x * cx + y * cy) - pmin) / ((pmax - pmin) || 1);
        if (f > front(x, y)) return;
        const d = o.sdf(x, y) + 0.05 * (vn(x * 36 + seed, y * 36) - 0.5) + 0.04 * (vn(x * 5, y * 5 + seed) - 0.5);
        if (d > 0) {
          const m = smooth(0, 0.08, d);
          const target = keep * (0.6 + 0.8 * fbm(x * 4 + seed, y * 4, 3));
          const s = S[i];
          if (s > target) { const ns = s + (target - s) * m; removed += s - ns; S[i] = ns; G[i] = F.rand(); }
        } else if (d > -rimW) wsum += Math.exp(-(((d + rimW * 0.4) / (rimW * 0.35)) ** 2));
      });
      if (wsum <= 0) return;
      F.eachBox(this.bbox, (i, x, y) => {
        const f = ((x * cx + y * cy) - pmin) / ((pmax - pmin) || 1);
        if (f > front(x, y)) return;
        const d = o.sdf(x, y) + 0.05 * (vn(x * 36 + seed, y * 36) - 0.5) + 0.04 * (vn(x * 5, y * 5 + seed) - 0.5);
        if (d > 0 || d <= -rimW) return;
        S[i] += removed * Math.exp(-(((d + rimW * 0.4) / (rimW * 0.35)) ** 2)) / wsum * (0.7 + 0.6 * F.rand());
        G[i] = F.rand();
      });
    },
  };
}

/**
 * The palm levelling sand to a thickness (raising or lowering it), arriving as a front:
 * how a performer resets the glass for a new image, or lays a toned sky.
 * o: { sdf?, bb, thick: mm or (x,y)=>mm, dir, rough, seed, soft }
 */
export function level(o) {
  const seed = o.seed ?? 13, dir = o.dir ?? 0, cx = Math.cos(dir), cy = Math.sin(dir), rough = o.rough ?? 0.12, soft = o.soft ?? 0.12;
  const thick = typeof o.thick === 'function' ? o.thick : () => o.thick;
  const [x0, y0, x1, y1] = o.bb;
  const ps = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => x * cx + y * cy);
  const pmin = Math.min(...ps), pmax = Math.max(...ps);
  return {
    bbox: pad(o.bb, 0.3), poses: o.poses ?? 1,
    apply(F, p) {
      const S = F.S, G = F.G;
      F.eachBox(this.bbox, (i, x, y) => {
        const f = ((x * cx + y * cy) - pmin) / ((pmax - pmin) || 1);
        const fr = p * 1.1 - 0.07 * vn(x * 0.5 + seed, y * 0.5) - 0.025 * vn(x * 3, y * 3) - 0.006 * vn(x * 30, y * 30);
        if (f > fr) return;
        const edge = smooth(0, 0.03, fr - f);
        let m = edge;
        if (o.sdf) m *= smooth(-soft, soft, o.sdf(x, y) + 0.1 * (vn(x * 5 + seed, y * 5) - 0.5) + 0.05 * (vn(x * 36, y * 36) - 0.5));
        if (m <= 0) return;
        const t = Math.max(0, thick(x, y) * (1 - rough + 2 * rough * fbm(x * 0.8 + seed, y * 0.8, 3)) * (0.92 + 0.16 * vn(x * 28, y * 28)));
        const s = S[i];
        S[i] = s + (t - s) * m;
        if (Math.abs(t - s) * m > 0.03) G[i] = F.rand();
      });
    },
  };
}
