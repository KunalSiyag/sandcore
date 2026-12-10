import { level } from '../dune/terrain.js';
import { personPose, beastPose, birdPose } from '../dune/figures.js';

// A line-up of the jointed figures, for checking them close up.
export function figtest(ctx) {
  const ops = [level({ bb: [0, 0, 60, 34], height: 0, sand: 'beach', poses: 1 })];
  const q = new URLSearchParams(location.search), ph = +(q.get('ph') || 0.8), rot = +(q.get('rot') || 0);
  const P = (kind, pose, x, o = {}) => { const ob = ctx.add({ kind, pos: [x, 0, 20], rot, scale: 1, wet: 0.3, ...o }); ob.pose = [...pose, 0, 0, 0, 0].slice(0, 12); return ob; };
  P('person', personPose('walk', ph), 16, { param: 0 });
  P('person', personPose('run', ph, { holds: 2 }), 21, { param: 1 });
  P('person', personPose('wave', ph), 26, { param: 0, sand: 'coral' });
  P('beast', beastPose('trot', ph), 32, { param: 0, scale: 0.8, sand: { a: 'beach', b: 'desert', mix: 0.4 } });
  P('beast', beastPose('walk', ph), 38, { param: 1, scale: 0.8, sand: 'coral' });
  P('beast', beastPose('run', ph), 46, { param: 2, scale: 0.8, sand: 'desert' });
  const b = P('bird', birdPose('fly', ph), 53, { sand: 'coral' }); b.pos = [53, 3, 20];
  ops.push({ cue: () => ctx.view({ pos: [34, 7, 42], target: [34, 3, 20], fov: 34 }) });
  return { ops };
}
