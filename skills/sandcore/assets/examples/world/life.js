import { level, mound, sea, wet, scatter } from '../dune/terrain.js';
import { walk, act } from '../dune/figures.js';
import { fbm } from '../sand/noise.js';

// Life on a sand beach: a sand sea rolling at the back, a galley rowing on it, a man walking the
// shore with his dog, a woman waving, sheep grazing, gulls overhead.
export function life3d(ctx) {
  const ops = [], W = 60, D = 34, R = ctx.R;
  ops.push(level({ bb: [0, 0, W, D], height: (x, z) => 0.3 * (fbm(x * 0.1, z * 0.1, 3) - 0.5) - 0.6 * Math.max(0, 1 - z / 13), sand: 'beach', poses: 1 }));
  ops.push(level({ bb: [0, 0, W, 14], height: (x, z) => -0.7 + 0.2 * (fbm(x * 0.1, z * 0.1, 3) - 0.5), sand: { a: 'beach', b: 'volcanic', mix: 0.18 }, poses: 1, soft: 0.6 }));
  ops.push(sea({ sdf: (x, z) => 11 - z, bb: [0, 0, W, 16], soft: 2.5, poses: 1 }));
  ops.push(wet({ sdf: (x, z) => 15.5 - z, bb: [0, 0, W, 19], amount: 0.75, soft: 1.5, poses: 1 }));
  ops.push(scatter({ bb: [0, 15, W, 30], pebbles: 0.22, shells: 0.3 }));
  ops.push(mound({ sdf: (x, z) => 6 - Math.hypot((x - 50) * 0.8, z - 27), bb: [40, 18, 60, 34], height: 1.6, soft: 4, packed: 0, poses: 1 }));
  ctx.look({ ripAmp: 0.07, ripLen: 1.4, ripDir: 0.4, swellAmp: 0.75, swellLen: 8, swellDir: 1.5 });
  ctx.live(() => { R.look.swellPhase += 0.045; R.look.ripPhase += 0.002; });

  const ship = ctx.add({ kind: 'ship', pos: [8, 0, 6], scale: 0.62, rot: 0, sand: { a: 'beach', b: 'desert', mix: 0.2 }, wet: 0.3 });
  ctx.live((f) => {
    const x = 8 + f * 0.05, z = 6;
    ship.pos = [x, R.swellAt(x, z) + ctx.T.hAt(x, z) - 0.2, z];
    const front = R.swellAt(x + 3, z), back = R.swellAt(x - 3, z);
    ship.tilt = [0, Math.atan2(front - back, 6) * 0.9];
    ship.pose[0] = f * 0.14; ship.pose[1] = 1; ship.pose[2] = 0.25 * Math.sin(f * 0.05);
  });
  const man = ctx.add({ kind: 'person', pos: [6, 0, 21], scale: 1, param: 1, sand: 'beach', wet: 0.3 });
  const dog = ctx.add({ kind: 'beast', pos: [4, 0, 23], scale: 0.7, param: 0, sand: { a: 'beach', b: 'desert', mix: 0.4 }, wet: 0.2 });
  walk(ctx, man, [[6, 21], [20, 22], [34, 20.5], [46, 22]], { gait: 'walk', speed: 0.075, holds: 1 });
  walk(ctx, dog, [[3, 24], [15, 25.5], [24, 23], [33, 25], [44, 24]], { gait: 'trot', speed: 0.085 });
  const woman = ctx.add({ kind: 'person', pos: [50, 1.2, 27], scale: 0.95, param: 0, rot: -0.9, sand: 'coral', wet: 0.2 });
  act(ctx, woman, 'wave', { rate: 0.09 });
  for (let k = 0; k < 3; k++) {
    const sh = ctx.add({ kind: 'beast', pos: [28 + k * 4.2, 0, 29 + (k % 2) * 1.6], scale: 0.6, param: 1, rot: 2.2 + k, sand: 'coral', wet: 0.1 });
    act(ctx, sh, 'graze', { rate: 0.05 + 0.01 * k });
  }
  for (let k = 0; k < 2; k++) {
    const g = ctx.add({ kind: 'bird', pos: [10, 9, 10], scale: 0.9, sand: 'coral', wet: 0 });
    const pts = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 3 + k * 2; pts.push([28 + Math.cos(a) * (14 - k * 3), 14 + Math.sin(a) * 6]); }
    walk(ctx, g, pts, { gait: k ? 'glide' : 'fly', speed: 0.22, alt: 9 + k * 2 });
  }
  ops.push({ cue: () => ctx.view({ pos: [30, 21, 55], target: [30, 1, 17], fov: 33 }) });
  ops.push({ wait: 600 });
  return { ops };
}
