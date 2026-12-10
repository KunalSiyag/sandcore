import { pour, poke, lift } from '../bottle/model.js';

// A desert landscape built in a bottle: dark earth, dunes poured against the glass in two
// colours, a strip of green poked into spikes for scrub, a sun heaped in yellow, a sky that
// darkens upward. Angle PI/2 faces the camera; larger angles are to the left.
export function landscape(ctx) {
  const F = Math.PI / 2, ops = [];
  const at = (cm) => F - cm / 4; // a point on the front of the glass, cm right of centre
  ops.push({ cue: () => ctx.view({ pos: [0, 8.5, 34], target: [0, 7.4, 0], fov: 31 }) });
  ops.push(pour({ sand: 'volcanic', thick: 0.9, poses: 30 }));
  ops.push(pour({ sand: { a: 'desert', b: 'volcanic', mix: 0.1 }, thick: 0.4, at: at(-2.5), peak: 2.2, spread: 1.1, poses: 40 }));
  ops.push(pour({ sand: 'orange', thick: 0.35, at: at(3), peak: 1.8, spread: 0.9, poses: 40, seed: 3 }));
  ops.push(pour({ sand: 'yellow', thick: 0.25, poses: 24 }));
  ops.push(pour({ sand: 'green', thick: 0.55, poses: 30, wobble: 0.3 }));
  ops.push(pour({ sand: 'turquoise', thick: 0.5, poses: 26 }));
  // scrub: the stick drags the sky colour down into the green
  for (const [cm, d] of [[-5, 1.0], [-3.6, 1.3], [-1.2, 0.8], [0.6, 1.25], [2.4, 0.9], [4.4, 1.15], [6, 0.8]]) ops.push(poke({ angle: at(cm), depth: d, width: 0.22, poses: 14 }));
  ops.push(lift());
  ops.push(pour({ sand: 'yellow', thick: 0.3, at: at(-3.5), peak: 1.6, spread: 0.45, poses: 30, seed: 5 }));
  ops.push(pour({ sand: 'orange', thick: 0.35, at: at(-3.5), peak: 0.6, spread: 0.8, poses: 24, seed: 6 }));
  ops.push(pour({ sand: 'turquoise', thick: 0.7, poses: 26 }));
  ops.push(pour({ sand: 'blue', thick: 1.0, poses: 26 }));
  // birds: two quick pokes each, a V of white pushed into the blue
  ops.push(pour({ sand: 'white', thick: 0.14, at: at(3.8), peak: 0.25, spread: 0.6, poses: 16 }));
  ops.push(pour({ sand: 'blue', thick: 0.6, poses: 20 }));
  for (const [cm, s] of [[2.5, 0.25], [3.3, -0.25], [4.6, 0.2], [5.2, -0.2]]) ops.push(poke({ angle: at(cm), depth: 0.9, width: 0.16, slant: s / 4, poses: 10 }));
  ops.push(lift());
  ops.push(pour({ sand: 'navy', thick: 1.2, poses: 26 }));
  ops.push(pour({ sand: 'purple', thick: 0.5, poses: 20 }));
  ops.push(pour({ sand: 'navy', thick: 1.0, poses: 20 }));
  ops.push({ wait: 48 });
  return { ops };
}
landscape.world = 'bottle';
