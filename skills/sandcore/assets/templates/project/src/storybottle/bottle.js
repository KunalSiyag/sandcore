// A first sand bottle: earth, two poured hills, scrub poked in, a sky darkening upward.
// Angle PI/2 faces the camera; a point cm right of the front centre is at PI/2 - cm / 4.
import { pour, poke, lift } from '../bottle/model.js';

export function bottle(ctx) {
  const at = (cm) => Math.PI / 2 - cm / 4, ops = [];
  ops.push({ cue: () => ctx.view({ pos: [0, 8.5, 34], target: [0, 7.4, 0], fov: 31 }) });
  ops.push(pour({ sand: 'volcanic', thick: 0.9 }));
  ops.push(pour({ sand: 'desert', thick: 0.4, at: at(-2), peak: 2, spread: 1 }));
  ops.push(pour({ sand: 'green', thick: 0.5 }));
  ops.push(pour({ sand: 'turquoise', thick: 0.6 }));
  for (const cm of [-4, -2, 0, 2, 4]) ops.push(poke({ angle: at(cm), depth: 1.1, width: 0.22, poses: 14 }));
  ops.push(lift());
  ops.push(pour({ sand: 'blue', thick: 1.2 }));
  ops.push(pour({ sand: 'navy', thick: 1.5 }));
  ops.push({ wait: 24 });
  return { ops };
}
bottle.world = 'bottle';
