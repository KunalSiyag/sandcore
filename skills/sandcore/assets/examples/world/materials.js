import { level, pile, carve, mound, wet, scatter, trickleLine, fill } from '../dune/terrain.js';
import { fbm } from '../sand/noise.js';

// A sampler of sands: four natural sands side by side, a wet shore with standing water, pebbles
// and shells, coloured sand lines, a wet castle and a dry one, a layered sculpture.
export function materials3d(ctx) {
  const ops = [], W = 60, D = 34;
  const bed = (x, z) => 0.35 * (fbm(x * 0.09, z * 0.09, 3) - 0.5);
  ops.push(level({ bb: [0, 0, W, D], height: bed, sand: 'beach', poses: 1 }));
  ops.push(level({ bb: [0, 0, 15, 17], height: bed, sand: 'desert', poses: 1 }));
  ops.push(level({ bb: [15, 0, 30, 17], height: bed, sand: 'volcanic', poses: 1 }));
  ops.push(level({ bb: [30, 0, 45, 17], height: bed, sand: 'coral', poses: 1 }));
  ops.push(level({ bb: [45, 0, 60, 17], height: bed, sand: { a: 'beach', b: 'volcanic', mix: 0.3 }, poses: 1 }));
  // the shore: wetter toward the front right, standing water at the edge
  ops.push(wet({ sdf: (x, z) => -((40 - x) * 0.6 + (20 - z)), bb: [20, 17, 60, 34], amount: 0.7, soft: 4, poses: 1 }));
  ops.push(wet({ sdf: (x, z) => -((52 - x) * 0.6 + (29 - z)), bb: [40, 24, 60, 34], amount: 1, soft: 1.5, poses: 1 }));
  ops.push(scatter({ bb: [0, 17, 30, 34], pebbles: 0.5, shells: 0.35 }));
  // coloured sand lines on a white field
  ops.push(level({ bb: [2, 20, 18, 32], height: 0.05, sand: 'white', packed: 0, poses: 1 }));
  const cols = ['red', 'orange', 'yellow', 'green', 'turquoise', 'blue', 'purple', 'pink'];
  cols.forEach((c, k) => {
    const pts = []; for (let i = 0; i <= 40; i++) { const x = 3 + i * 0.35; pts.push([x, 21.5 + k * 1.3 + 0.35 * Math.sin(x * 0.9 + k)]); }
    ops.push(trickleLine({ pts, sand: c, width: 0.3, height: 0.12, poses: 1 }));
  });
  ops.push(fill({ sdf: (x, z) => 1.4 - Math.hypot(x - 14.5, z - 30), bb: [12, 27, 17, 33], sand: 'navy', poses: 1 }));
  ops.push(mound({ sdf: (x, z) => 4.5 - Math.hypot(x - 22, z - 8), bb: [16, 2, 28, 14], height: 0.6, soft: 2, sand: 'volcanic', wet: 0.8, poses: 1 }));
  ctx.add({ kind: 'castle', pos: [22, 0.5, 8], scale: 0.9, sand: 'volcanic', wet: 0.85 });
  ctx.add({ kind: 'castle', pos: [37, 0, 8], scale: 0.9, sand: 'beach', wet: 0.0 });
  ctx.add({ kind: 'castle', pos: [52, 0, 8], scale: 0.9, sand: { a: 'desert', b: 'coral', layers: 0.7 }, wet: 0.2 });
  ops.push({ cue: () => ctx.view({ pos: [30, 24, 58], target: [30, 1, 17], fov: 32 }) });
  return { ops };
}
