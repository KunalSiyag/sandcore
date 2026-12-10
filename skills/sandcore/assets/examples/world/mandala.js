import { level, fill, trickleLine, pile, mound } from '../dune/terrain.js';
import { act } from '../dune/figures.js';
import { SAND_ID } from '../dune/sands.js';
const SW = SAND_ID.swept;

// A sand mandala: laid grain by grain on a dark board, ring by ring, by a kneeling figure;
// then swept to the middle into a heap of mixed colour.
export function mandala(ctx) {
  const ops = [], C = [30, 17], TAU = Math.PI * 2;
  const pol = (x, z) => [Math.hypot(x - C[0], z - C[1]), Math.atan2(z - C[1], x - C[0])];
  const bbR = (r) => [C[0] - r - 1, C[1] - r - 1, C[0] + r + 1, C[1] + r + 1];
  const ring = (r0, r1, sand, poses = 30) => fill({ sdf: (x, z) => { const [r] = pol(x, z); return Math.min(r - r0, r1 - r); }, bb: bbR(r1), sand, height: 0.1, soft: 0.06, poses });
  const circle = (r, sand, width = 0.2, n = 120) => { const pts = []; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU; pts.push([C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r]); } return trickleLine({ pts, sand, width, height: 0.1, poses: 40 }); };
  const petals = (n, r0, r1, w, sand, rot = 0) => fill({ sdf: (x, z) => {
    const [r, a] = pol(x, z); const k = TAU / n; let d = ((a - rot) % k + k) % k - k / 2;
    const t = (r - r0) / (r1 - r0); if (t < 0 || t > 1) return -1;
    return w * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 0.7 - Math.abs(d) * r;
  }, bb: bbR(r1), sand, height: 0.12, soft: 0.05, poses: 40 });
  const square = (h, sand, width = 0.22) => {
    const g = 1.6, pts = [[C[0] - h, C[1] - h]];
    for (const [sx, sz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const last = pts[pts.length - 1], ex = last[0] + sx * 2 * h, ez = last[1] + sz * 2 * h, mx = (last[0] + ex) / 2, mz = (last[1] + ez) / 2, ox = sz * -1, oz = sx;
      pts.push([mx - sx * g, mz - sz * g], [mx - sx * g - ox * 1.1, mz - sz * g - oz * 1.1], [mx + sx * g - ox * 1.1, mz + sz * g - oz * 1.1], [mx + sx * g, mz + sz * g], [ex, ez]);
    }
    return trickleLine({ pts, sand, width, height: 0.1, poses: 60 });
  };
  ops.push(level({ bb: [0, 0, 60, 34], height: 0, sand: 'navy', packed: 1, poses: 1 }));
  ops.push(level({ bb: [10, 0, 50, 34], height: 0.05, sand: { a: 'black', b: 'white', mix: 0.03 }, packed: 1, poses: 1 }));
  const monk = ctx.add({ kind: 'person', pos: [C[0] + 17.5, 0, C[1] - 6], scale: 1.15, rot: -2.3, param: 0, sand: 'red', wet: 0.3 });
  ctx.live((f) => { monk.pose[4] = 0.35 + 0.12 * Math.sin(f * 0.05); monk.pose[5] = 0.25; monk.pose[6] = 0.5 + 0.15 * Math.sin(f * 0.06 + 1); monk.pose[7] = 0.3; });
  ops.push({ cue: () => ctx.view({ pos: [30, 30, 40], target: [30, 0, 17.5], fov: 40 }) });
  ops.push({ cue: () => ctx.view({ pos: [30, 34, 33], target: [30, 0, 17], fov: 46 }, 900) });
  ops.push(ring(0, 1.2, 'yellow'));
  ops.push(circle(1.5, 'red', 0.25));
  ops.push(petals(8, 1.6, 4.2, 0.55, 'turquoise'));
  ops.push(petals(8, 2.2, 3.7, 0.22, 'white'));
  ops.push(circle(4.6, 'orange', 0.22));
  ops.push(ring(4.9, 5.9, 'blue'));
  ops.push(petals(16, 6.0, 8.2, 0.35, 'pink', TAU / 32));
  ops.push(petals(16, 6.0, 7.6, 0.3, 'yellow'));
  ops.push(circle(8.5, 'white', 0.18));
  ops.push(ring(8.8, 9.6, 'red'));
  ops.push(circle(10.0, 'green', 0.2));
  ops.push(square(10.6, 'yellow', 0.24));
  ops.push(square(11.4, 'turquoise', 0.2));
  ops.push(circle(15.4, 'orange', 0.22));
  ops.push(circle(16.0, 'purple', 0.3));
  ops.push({ wait: 48 });
  ops.push({ cue: () => ctx.view({ pos: [30, 22, 44], target: [30, 0, 17], fov: 40 }, 200) });
  // the sweep: eight strokes in from the edge, then the colours heaped in the middle
  for (let k = 0; k < 8; k++) {
    const a0 = (k / 8) * TAU + 0.2, R = 16.6;
    ops.push({ bbox: bbR(R), poses: 22, apply(T, p) {
      T.each(bbR(R), (i, x, z) => {
        const [r, a] = pol(x, z); let d = a - a0; d = Math.atan2(Math.sin(d), Math.cos(d));
        if (r > R || Math.abs(d) > TAU / 16 * 1.3 + 0.03 * Math.sin(r * 2)) return;
        const front = R * (1 - p) + 0.6 * Math.sin(a * 9 + r);
        if (r < front) return;
        // swept grains: the colours smeared and mixed, a thin brushed layer with streaks
        const m = Math.min(1, (r - front) / 1.2);
        if (T.rand() < m) T.setSand(i, { a: SW, b: T.C[i * 4], mix: 0.08 + 0.17 * Math.sin(a * 40 + r * 3) ** 2 });
        T.H[i] += (0.04 + 0.02 * Math.sin(a * 60) - T.H[i]) * m * 0.9;
        T.G[i] = (T.rand() * 255) | 0;
      });
    } });
  }
  ops.push(mound({ sdf: (x, z) => 3.4 - pol(x, z)[0], bb: bbR(4), height: 1.6, soft: 2.5, sand: 'swept', packed: 0, poses: 50 }));
  ops.push(pile({ pts: [C], mass: 18, sand: 'swept', poses: 40 }));
  ops.push({ wait: 48 });
  return { ops };
}
