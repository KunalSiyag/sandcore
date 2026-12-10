import { level, pile, carve, mound, funnel } from '../dune/terrain.js';
import { writeSand, sandTextWidth } from '../dune/write.js';
import { vn, fbm } from '../sand/noise.js';

// The world: x 0..60 left to right, z 0..34 with z = 34 nearest the camera.
export function test3d(ctx) {
  const ops = [];
  ops.push(level({ bb: [0, 0, 60, 34], height: (x, z) => 0.5 * (fbm(x * 0.08, z * 0.08, 3) - 0.5), poses: 1 }));
  ctx.add({ kind: 'troy', pos: [30, 0, 10], scale: 1 });
  ctx.add({ kind: 'horse', pos: [36, 0, 21], rot: -0.35, scale: 0.8 });
  ops.push(pile({ pts: [[14, 26]], mass: 40, poses: 1, sand: 'coral' }));
  ops.push(...writeSand('ODYSSEY', 30 - sandTextWidth('ODYSSEY', 3) / 2, 32, 3, { r: 0.28, depth: 0.32 }));
  ops.push({ cue: () => ctx.view({ pos: [30, 24, 56], target: [30, 3, 19], fov: 30 }) });
  return { ops };
}
