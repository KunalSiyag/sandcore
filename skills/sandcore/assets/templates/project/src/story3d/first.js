// A first sand world: a beach with a mixed, wet-edged bed; a castle rises out of the sand; a
// walker and a dog cross, leaving prints; gulls pass; the castle crumbles back.
// World: x 0..60 left to right, z 0..34 (34 nearest the camera), cm.
import { level, pile, mound, wet, scatter } from '../dune/terrain.js';
import { walk } from '../dune/figures.js';
import { fbm } from '../sand/noise.js';

export function first(ctx) {
  const ops = [], cue = (fn) => ops.push({ cue: fn }), wait = (n) => ops.push({ wait: n });
  ops.push(level({ bb: [0, 0, 60, 34], height: (x, z) => 0.4 * (fbm(x * 0.08, z * 0.08, 3) - 0.5), sand: { a: 'beach', b: 'volcanic', mix: 0.06 }, poses: 1 }));
  ops.push(wet({ sdf: (x, z) => 8 - z, bb: [0, 0, 60, 12], amount: 0.8, soft: 2, poses: 1 }));
  ops.push(scatter({ bb: [0, 10, 60, 34], pebbles: 0.12, shells: 0.2 }));
  ctx.look({ ripAmp: 0.06, ripLen: 1.5 });
  cue(() => ctx.view({ pos: [30, 18, 52], target: [30, 2, 15], fov: 32 }, 1));
  const castle = ctx.add({ kind: 'castle', pos: [30, 0, 12], rise: 0, sand: 'beach', wet: 0.5 });
  cue(() => ctx.set(castle, { rise: 1 }, 72));
  ops.push(mound({ sdf: (x, z) => 4 - Math.hypot(x - 30, z - 12), bb: [24, 6, 36, 18], height: 0.4, soft: 2, packed: 0, poses: 72 }));
  cue(() => {
    const man = ctx.add({ kind: 'person', pos: [-2, 0, 24], scale: 0.8, param: 1 });
    const dog = ctx.add({ kind: 'beast', pos: [-3, 0, 26], scale: 0.55, param: 0, sand: { a: 'beach', b: 'desert', mix: 0.3 } });
    walk(ctx, man, [[-2, 24], [20, 25], [40, 23], [62, 24]], { gait: 'walk', speed: 0.08 });
    walk(ctx, dog, [[-3, 26.5], [22, 27.5], [44, 26], [63, 27]], { gait: 'trot', speed: 0.085 });
    const g = ctx.add({ kind: 'bird', pos: [0, 10, 10], scale: 0.8, sand: 'coral' });
    walk(ctx, g, [[0, 10], [30, 14], [62, 9]], { gait: 'fly', speed: 0.25, alt: 10 });
  });
  wait(260);
  cue(() => ctx.view({ pos: [30, 24, 58], target: [30, 2, 16], fov: 32 }, 96));
  cue(() => ctx.set(castle, { erode: 1 }, 96));
  ops.push(pile({ pts: [[30, 12]], mass: 40, poses: 96 }));
  wait(24);
  return { ops };
}
