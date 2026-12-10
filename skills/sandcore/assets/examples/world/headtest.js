import { level } from '../dune/terrain.js';
import { fbm } from '../sand/noise.js';
export function headtest(ctx) {
  const ops = [level({ bb: [0, 0, 60, 34], height: (x, z) => 0.5 * (fbm(x * 0.08, z * 0.08, 3) - 0.5), poses: 1 })];
  const h = ctx.add({ kind: 'head', pos: [30, 1.2, 11], scale: 1.05, rise: 1, param: +(new URLSearchParams(location.search).get('blind') || 0) });
  ops.push({ cue: () => { ctx.look({ sunDir: [0.85, 0.35, -0.2], sunCol: [2.4, 1.9, 1.4], sky: [0.1, 0.11, 0.14], bounce: [0.1, 0.07, 0.05], rimCol: [0.3, 0.35, 0.5], exposure: 1.1 }); ctx.view({ pos: [30, 11, 34], target: [30, 8.5, 10], fov: 30 }); } });
  return { ops };
}
