// The Odyssey, performed in sand on a light table. One continuous take: every scene is made
// out of the sand of the scene before it.
import { finger, sweep, pour, spread, sprinkle, soften, wipe, level, rect, circle, ellipse, poly, union, inter, minus, bbOf } from '../sand/ops.js';
import { smoothPts, shape, tf, arc, wave, jag, write, textWidth, fillShape, clearShape, lineOp, pourOp, sweepOp } from '../sand/kit.js';
import { rng } from '../sand/noise.js';

const rot = (pts, a, c) => pts.map(([x, y]) => { const dx = x - c[0], dy = y - c[1]; return [c[0] + dx * Math.cos(a) - dy * Math.sin(a), c[1] + dx * Math.sin(a) + dy * Math.cos(a)]; });
// a scene base: ground of `g` mm below the line yG(x), a sky thinning from `top` mm (top edge) to `low` mm (horizon)
const scene = (yG, g, low, top) => (x, y) => { const h = yG(x), k = Math.min(1, Math.max(0, (y - h + 0.15) / 0.3)); return g * (1 - k) + k * (low + (top - low) * Math.max(0, (y - h) / (27 - h))); };
const fromPts = (pts) => ({ sdf: poly(pts), bb: bbOf(pts), pts });

const HULL = [[-7.4, 4.5], [-6.9, 3.6], [-6.3, 2.3], [-5.0, 0.7], [-2, 0.1], [3, 0.1], [5.6, 0.5], [7.7, 0.15], [7.3, 1.1], [6.7, 2.05], [5.0, 1.85], [-5.0, 1.95], [-6.0, 2.9], [-6.55, 4.5]];
const SAIL = [[-4.4, 10.1], [0, 10.4], [4.4, 10.5], [4.6, 7.0], [4.0, 3.9], [0, 3.3], [-4.0, 3.7], [-4.7, 7.0]];

export function odyssey(ctx) {
  const ops = [], R = rng(1793);
  const add = (...o) => { for (const x of o.flat()) ops.push(x); };
  const cue = (fn) => ops.push({ cue: fn });
  const wait = (n) => ops.push({ wait: n });
  const W = 48, Hh = 27;

  // ------------------------------------------------------------------ title
  cue(() => { ctx.look({ gel: [1, 1, 1], gel2: [1, 1, 1], gelRadius: 0, exposure: 1.0, fade: 0 }, 1); ctx.view([24, 13.5], 27, 1); });
  wait(18);
  const band = { sdf: (x, y) => Math.min(y - 9.6, 18.2 - y, x - 3.5, 44.5 - x), bb: [3, 9, 45, 19] };
  add(spread({ ...band, thick: 2.3, dir: 0, rough: 0.25, poses: 26, seed: 11 }));
  wait(6);
  const tw = textWidth('ODYSSEY', 5.2);
  add(write('ODYSSEY', 24 - tw / 2, 11.3, 5.2, { r: 0.34, framesPerCm: 1.05, seed: 21 }));
  wait(36);

  // -------------------------------------------------------- Troy and the horse
  // the palm pushes the title band down into the ground the city will stand on
  add(sweepOp(wave(-2, 50, 14.6, 0.35, 19, 6), 2.8, 14, { side: -1, haze: 0.06, seed: 6 }));
  add(level({ bb: [0, 0, W, Hh], thick: scene((x) => 4.2 + 0.25 * Math.sin(x * 0.6), 2.6, 0.1, 0.4), rough: 0.18, poses: 24, seed: 31 }));
  const towers = [5, 14.5, 33.5, 43];
  const wallParts = [rect(-1, 4, 49, 9.4)];
  for (const c of towers) wallParts.push(rect(c - 1.8, 4, c + 1.8, 12.6));
  for (let x = 0.4; x < 48; x += 1.5) if (!towers.some((c) => Math.abs(x - c) < 2.4)) wallParts.push(rect(x, 9.2, x + 0.75, 10.0));
  for (const c of towers) for (const dx of [-1.8, -0.4, 1.0]) wallParts.push(rect(c + dx, 12.4, c + dx + 0.8, 13.3));
  const walls = { sdf: union(...wallParts), bb: [0, 4, W, 13.4] };
  add(spread({ ...walls, thick: 1.05, dir: 0, rough: 0.2, poses: 20, seed: 32 }));
  for (const y of [5.4, 6.7, 8.0]) add(lineOp(jag([[0, y], [48, y + 0.1]], 0.05, y), 0.055, 10, { clean: 0.75, tip: 0.05 }));
  for (const c of towers) for (const y of [10.5, 11.6]) add(lineOp([[c - 1.7, y], [c + 1.7, y]], 0.05, 2, { clean: 0.7, tip: 0 }));
  for (const c of towers) add(clearShape({ sdf: union(rect(c - 0.35, 9.9, c + 0.35, 11.2), circle(c, 11.2, 0.35)), bb: [c - 0.5, 9.8, c + 0.5, 11.6] }, 3));
  // the wooden horse: boxy and angular, it is a made thing
  const hx = 24, hy = 4.15;
  const H = (pts) => tf(pts, [hx, hy], 1.0);
  const horseParts = [
    H([[-5.8, 0.2], [5.8, 0.2], [5.8, 1.0], [-5.8, 1.0]]),
    H([[-4.5, 0.9], [-3.6, 0.9], [-3.7, 4.3], [-4.4, 4.3]]), H([[-3.1, 0.9], [-2.3, 0.9], [-2.4, 4.3], [-3.0, 4.3]]),
    H([[2.5, 0.9], [3.3, 0.9], [3.3, 4.3], [2.6, 4.3]]), H([[3.8, 0.9], [4.6, 0.9], [4.5, 4.3], [3.9, 4.3]]),
    H([[-5.0, 4.0], [5.0, 4.0], [5.4, 5.0], [5.2, 7.0], [-4.9, 7.0], [-5.3, 5.6]]),
    H([[3.0, 6.6], [5.1, 6.8], [6.3, 10.2], [4.7, 10.7]]),
    H([[4.4, 10.3], [6.3, 11.2], [8.9, 9.5], [8.9, 8.6], [7.9, 8.4], [6.1, 9.4]]),
    H([[4.9, 10.8], [5.3, 12.3], [5.9, 11.0]]),
  ];
  const horse = { sdf: union(...horseParts.map(poly)), bb: [hx - 6.5, hy, hx + 9.2, hy + 12.5] };
  wait(8);
  add(spread({ ...horse, thick: 2.9, dir: Math.PI / 2, rough: 0.15, poses: 26, seed: 33 }));
  add(pourOp(smoothPts(H([[-5.0, 6.6], [-5.9, 6.0], [-6.3, 4.6], [-6.1, 3.2]])), 0.12, 2.6, 8));
  add(pourOp(smoothPts(H([[-5.0, 6.3], [-5.6, 5.2], [-5.6, 3.6]])), 0.08, 2.2, 6));
  for (const wx of [-4.2, -1.4, 1.4, 4.2]) add(lineOp(arc(hx + wx, hy + 0.35, 0.75, 0.75, 0, 6.4, 24), 0.075, 5, { tip: 0.1 }));
  for (const y of [5.1, 6.1]) add(lineOp(H([[-4.6, y], [4.9, y]]), 0.05, 6, { clean: 0.8, tip: 0.05 }));
  for (const x of [-2.5, 0.5, 3.5]) add(lineOp(H([[x, 4.2], [x, 6.8]]), 0.045, 3, { clean: 0.7, tip: 0.05 }));
  add(lineOp(H([[-1.6, 4.6], [1.2, 4.6], [1.2, 6.4], [-1.6, 6.4], [-1.6, 4.6]]), 0.06, 8, { tip: 0.05 }));
  add(lineOp(smoothPts(H([[4.7, 10.6], [4.3, 9.6], [3.9, 8.6], [3.5, 7.6]])), 0.07, 5, { clean: 0.9 }));
  add(lineOp([[hx + 6.9, hy + 9.9], [hx + 6.95, hy + 9.92]], 0.16, 2));
  wait(30);

  // ------------------------------------------------------------- Troy burns
  cue(() => ctx.look({ gel: [0.86, 0.62, 0.46], gel2: [1.35, 0.72, 0.32], gelCenter: [24, 6], gelRadius: 26 }, 40));
  const plumes = [];
  for (const [x0, drift] of [[6, -1.5], [15, 1], [27, 2.5], [38, -1], [46, 1]]) {
    for (let k = 0; k < 6; k++) plumes.push(circle(x0 + drift * k * 0.5 + (R() - 0.5), 12 + k * 2.5, 1.6 + k * 0.62));
  }
  const smoke = { sdf: (x, y) => Math.min(Math.max(...plumes.map((f) => f(x, y))), 26.6 - y), bb: [0, 10.5, W, Hh] };
  add(level({ ...smoke, thick: 1.15, dir: Math.PI / 2, rough: 0.5, soft: 0.55, poses: 30, seed: 41 }));

  const flames = [];
  for (let k = 0; k < 34; k++) {
    const x = 1 + R() * 46, top = towers.some((c) => Math.abs(x - c) < 1.8) ? 13.2 : 10.0;
    if (Math.abs(x - hx - 1) < 6 && R() < 0.7) continue;
    const h = 1.8 + R() * 3.2, lean = (R() - 0.5) * 1.6, pts = [];
    for (let t = 0; t <= 1.0001; t += 0.1) pts.push([x + lean * t * t + 0.35 * Math.sin(t * 7 + k), top - 0.6 + h * t]);
    flames.push(lineOp(pts, 0.17 + R() * 0.2, 4, { clean: 0.92, tip: 0.15, taper: 0.7, seed: k }));
  }
  add(flames);
  wait(34);

  // ------------------------------------------------------------- the voyage
  cue(() => ctx.look({ gel: [1, 1, 1], gel2: [1, 1, 1], gelRadius: 0 }, 50));
  add(sweepOp(wave(-3, 51, 17, 0.6, 16, 2), 3.0, 14, { side: -1, haze: 0.05, seed: 52 }));
  add(level({ bb: [0, 0, W, Hh], thick: scene((x) => 9.2 + 0.4 * Math.sin(x * 0.45), 2.3, 0.12, 0.5), rough: 0.2, poses: 26, seed: 51 }));


  add(clearShape({ sdf: circle(37, 20.5, 2.3), bb: [34.5, 18, 39.5, 23] }, 8));
  for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283 + 0.13; add(lineOp([[37 + Math.cos(a) * 3.0, 20.5 + Math.sin(a) * 3.0], [37 + Math.cos(a) * 4.3, 20.5 + Math.sin(a) * 4.3]], 0.06, 2, { tip: 0.1 })); }
  for (const [y, a, l, r] of [[8.2, 0.25, 5, 0.09], [6.2, 0.35, 6.5, 0.12], [4.0, 0.45, 8, 0.15], [1.8, 0.55, 10, 0.17]]) add(lineOp(wave(-0.5, 48.5, y, a, l, y * 2), r, 18, { tip: 0.08, clean: 0.95 }));
  const sx = 17, sy = 8.0;
  cue(() => ctx.view([20, 13.5], 22, 120));
  const hull = fromPts(smoothPts(tf(HULL, [sx, sy]), true, 6));
  add(fillShape(hull, 2.9, 12, { seed: 61 }));
  for (let k = 0; k < 7; k++) add(pourOp([[sx - 4 + k * 1.25, sy + 1.0], [sx - 5 + k * 1.25, sy - 1.4]], 0.06, 2.6, 3));
  add(pourOp([[sx + 0.2, sy + 1.8], [sx + 0.2, sy + 11.6]], 0.11, 3.2, 10));
  add(pourOp(smoothPts([[sx - 4.8, sy + 10.4], [sx + 0.2, sy + 10.8], [sx + 4.9, sy + 10.6]]), 0.09, 3, 8));
  const sail = fromPts(smoothPts(tf(SAIL, [sx + 0.2, sy]), true, 6));
  add(fillShape(sail, 1.25, 12, { dir: -Math.PI / 2, seed: 62 }));
  for (const x of [-2.4, 0, 2.4]) add(lineOp(smoothPts(tf([[x * 0.95, 10.2], [x * 1.08, 7], [x, 3.7]], [sx + 0.2, sy])), 0.08, 5, { clean: 0.85, tip: 0.05 }));
  add(lineOp(arc(sx + 0.2, sy + 7.0, 1.0, 1.0, 0, 6.4, 24), 0.07, 5, { clean: 0.9 }));
  add(lineOp([[sx + 6.4, sy + 1.1], [sx + 6.42, sy + 1.12]], 0.15, 2));
  for (const [bx, by, s] of [[27, 22, 1], [29.5, 23.5, 0.7], [31, 21.6, 0.8]]) add(pourOp(smoothPts([[bx - 0.8 * s, by + 0.3 * s], [bx - 0.35 * s, by + 0.45 * s], [bx, by], [bx + 0.35 * s, by + 0.45 * s], [bx + 0.8 * s, by + 0.3 * s]]), 0.045, 1.8, 3));
  wait(30);
  cue(() => ctx.view([24, 13.5], 27, 60));

  // ------------------------------------------------------------- the Cyclops
  cue(() => ctx.look({ gel: [0.95, 0.72, 0.52], gel2: [1.25, 0.8, 0.45], gelCenter: [24, 14], gelRadius: 22 }, 60));
  add(level({ bb: [0, 0, W, Hh], thick: 2.5, dir: 0, rough: 0.15, poses: 28, seed: 71 }));
  const C = [24, 14.2];
  const head = fromPts(smoothPts(tf([[0, 11.6], [5.6, 10.4], [8.3, 6.2], [8.7, 1.2], [7.7, -3.2], [5.6, -6.6], [3.0, -9.2], [0, -10.8], [-3.0, -9.2], [-5.6, -6.6], [-7.7, -3.2], [-8.7, 1.2], [-8.3, 6.2], [-5.6, 10.4]], C), true, 6));
  add(wipe({ sdf: head.sdf, bb: head.bb, keep: 0.42, dir: Math.PI / 2, rim: 0.6, poses: 26, seed: 72 }));
  add(soften({ sdf: (x, y) => head.sdf(x, y) + 0.6, bb: head.bb, rad: 0.3, k: 0.6 }));
  cue(() => ctx.view([24, 15.5], 17, 90));
  const eye = fromPts(smoothPts(tf([[-3.3, 0], [-1.7, 1.35], [0, 1.65], [1.7, 1.35], [3.3, 0], [1.7, -1.2], [0, -1.45], [-1.7, -1.2]], [24, 17.6]), true, 6));
  add(clearShape(eye, 10, { rim: 0.35 }));
  add(spread({ sdf: circle(24, 17.5, 1.05), bb: [22.8, 16.3, 25.2, 18.7], thick: 2.6, poses: 4, seed: 73 }));
  add(lineOp([[24.38, 17.92], [24.4, 17.93]], 0.17, 2));
  add(pourOp(smoothPts([[19.6, 18.0], [21.8, 19.4], [24, 19.8], [26.2, 19.4], [28.4, 18.0]]), 0.1, 2.2, 6));
  add(pourOp(smoothPts([[19.0, 20.4], [21.5, 21.6], [24, 21.1], [26.5, 21.6], [29.0, 20.4]]), 0.42, 2.9, 10));
  for (const y of [22.8, 23.8, 24.6]) add(lineOp(smoothPts([[20.5, y - 0.3], [24, y + 0.3], [27.5, y - 0.3]]), 0.06, 4, { clean: 0.55, tip: 0.05 }));
  add(pourOp(smoothPts([[23.4, 16.0], [23.2, 13.6], [22.4, 12.0], [23.2, 11.5], [24.8, 11.5], [25.6, 12.0]]), 0.14, 2.6, 8));
  add(pourOp(smoothPts([[19.8, 8.9], [22, 8.3], [24, 8.1], [26, 8.3], [28.2, 8.9]]), 0.26, 2.8, 8));
  add(pourOp(smoothPts([[20.5, 8.6], [22.5, 7.4], [24, 7.2], [25.6, 7.4], [27.6, 8.6]]), 0.12, 2.2, 6));
  for (let k = 0; k < 16; k++) {
    const x = 17.5 + k * 0.85, y0 = 6.6 - 0.6 * Math.abs(k - 7.5) / 7.5 + R() * 0.4;
    add(pourOp(smoothPts([[x, y0], [x + (R() - 0.5) * 0.9, y0 - 1.6], [x + (R() - 0.5) * 1.3, y0 - 3.4 + Math.abs(k - 7.5) * 0.25]]), 0.07, 1.9, 3));
  }
  for (let k = 0; k < 12; k++) { const a = Math.PI * (0.15 + 0.7 * k / 11); add(lineOp([[24 + Math.cos(a) * 9.2, 14.6 + Math.sin(a) * 11.4], [24 + Math.cos(a) * 10.8, 14.6 + Math.sin(a) * 12.8]], 0.12, 2, { clean: 0.9, taper: 0.6 })); }
  wait(22);
  // the stake, and the eye put out
  add(pourOp([[6, -1], [21.8, 16.4]], 0.42, 3.3, 9));
  cue(() => ctx.flash(5, 1.7));
  add(spread({ sdf: eye.sdf, bb: eye.bb, thick: 2.4, poses: 2, seed: 74 }));
  add(lineOp(smoothPts([[20.9, 17.5], [24, 17.0], [27.1, 17.5]]), 0.08, 3, { tip: 0.1 }));
  for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283 + 0.3; add(lineOp([[24 + Math.cos(a) * 3.4, 17.5 + Math.sin(a) * 2.2], [24 + Math.cos(a) * 5.2, 17.5 + Math.sin(a) * 3.4]], 0.06, 1, { taper: 0.8 })); }
  wait(26);
  cue(() => ctx.view([24, 13.5], 27, 40));

  // ------------------------------------------------------------- the storm
  cue(() => ctx.look({ gel: [0.82, 0.92, 1.18], gel2: [0.82, 0.92, 1.18], gelRadius: 0 }, 40));
  for (const [a, s] of [[0.5, 1], [-0.45, 2], [0.2, 3]]) add(sweepOp(rot(wave(-6, 54, 13.5, 1.2, 20, s), a, [24, 13.5]), 3.2, 12, { side: 0, haze: 0.2, seed: 80 + s, strength: 0.8 }));
  add(level({ bb: [0, 0, W, Hh], thick: 2.0, dir: Math.PI, rough: 0.45, poses: 16, seed: 81 }));

  const crest = (x0, y0, s, seed) => [
    sweepOp(smoothPts(tf([[-4, -0.5], [-1.5, 1.2], [1, 2.6], [2.6, 2.4], [3.0, 1.2], [2.2, 0.5]], [x0, y0], s)), 0.7 * s, 8, { side: 1, haze: 0.12, seed }),
    lineOp(smoothPts(tf([[-4.5, -0.8], [-1.6, 1.6], [1.2, 3.2], [3.4, 2.8], [3.6, 1.0], [2.4, 0.4], [1.9, 1.2]], [x0, y0], s)), 0.09 * s, 6, { tip: 0.1, seed }),
  ];
  for (const [x, y, s] of [[6, 6, 1.4], [17, 4.4, 1.7], [29, 6.4, 1.3], [40, 4.6, 1.6], [12, 1.2, 1.2], [35, 0.8, 1.3]]) add(crest(x, y, s, Math.round(x)));
  const small = (pts, at, s, a) => rot(tf(pts, at, s), a, at);
  const sh = fromPts(smoothPts(small(HULL, [30.5, 10.2], 0.42, -0.32), true, 6));
  add(fillShape(sh, 3, 5, { seed: 82 }));
  add(fillShape(fromPts(smoothPts(small(SAIL.map(([x, y]) => [x * 0.8, y]), [30.5, 10.2], 0.42, -0.32), true, 6)), 1.6, 4, { seed: 83 }));
  const bolt = (x0, seed) => { const pts = [[x0, 27]]; let x = x0, y = 27; const r2 = rng(seed); while (y > 12.5) { x += (r2() - 0.5) * 2.4; y -= 0.9 + r2() * 1.2; pts.push([x, y]); } return pts; };
  const b1 = bolt(14, 7), b2 = bolt(37, 9);
  add(lineOp(b1, 0.11, 4, { tip: 0.05 }));
  cue(() => ctx.flash(4, 2.1));
  add(lineOp([b1[4], [b1[4][0] + 2.5, b1[4][1] - 2.5], [b1[4][0] + 3.2, b1[4][1] - 4.6]], 0.07, 2, { tip: 0.05 }));
  wait(10);
  add(lineOp(b2, 0.12, 4, { tip: 0.05 }));
  cue(() => ctx.flash(5, 2.3));
  const rain = [];
  for (let k = 0; k < 60; k++) { const x = R() * 52 - 2, y = 12 + R() * 15; rain.push(lineOp([[x, y], [x - 0.9, y - 1.8]], 0.035, 1, { clean: 0.8, tip: 0.05, seed: k })); }
  add(rain);
  wait(24);

  // ----------------------------------------------------------- Charybdis
  cue(() => ctx.look({ gel: [0.78, 0.98, 1.08], gel2: [0.6, 0.85, 1.0], gelCenter: [24, 13.5], gelRadius: 14 }, 40));
  const spiral = (r0, r1, turns, a0, cx = 24, cy = 13.5, n = 120) => Array.from({ length: n + 1 }, (_, k) => { const t = k / n, r = r1 + (r0 - r1) * t, a = a0 - turns * 6.283 * t; return [cx + Math.cos(a) * r * 1.25, cy + Math.sin(a) * r]; });
  add(level({ bb: [0, 0, W, Hh], thick: 1.8, dir: Math.PI / 2, rough: 0.3, poses: 16, seed: 89 }));
  for (let k = 0; k < 4; k++) add(sweepOp(spiral(16, 2.5, 1.1, k * 1.57), 1.8, 14, { side: -1, haze: 0.1, seed: 90 + k, strength: 0.75 }));
  add(clearShape({ sdf: ellipse(24, 13.5, 2.0, 1.6), bb: [21.5, 11.5, 26.5, 15.5] }, 6, { rim: 0.6 }));
  for (let k = 0; k < 7; k++) add(lineOp(spiral(13, 2.2, 0.9, k * 0.9 + 0.4), 0.07 + 0.02 * (k % 3), 8, { tip: 0.05, seed: k }));
  const tiny = fromPts(smoothPts(small(HULL, [35.5, 21.0], 0.3, 0.55), true, 6));
  add(fillShape(tiny, 3, 4, { seed: 92 }));
  add(pourOp(small([[0.2, 1.8], [0.2, 9]], [35.5, 21.0], 0.3, 0.55), 0.05, 2.5, 3));
  // the whirl keeps turning
  for (let k = 0; k < 8; k++) add(lineOp(spiral(10.5, 2.4, 0.7, 2.5 + k * 0.8), 0.06, 5, { tip: 0.05, seed: 200 + k, clean: 0.9 }));
  wait(16);

  // ------------------------------------------------------------- Ithaca
  cue(() => ctx.look({ gel: [1.08, 0.96, 0.82], gel2: [1.32, 0.98, 0.6], gelCenter: [20, 8.2], gelRadius: 20 }, 60));
  for (let k = 0; k < 3; k++) add(sweepOp(spiral(2, 17, -1.0, k * 2.1), 2.6, 14, { side: 1, haze: 0.05, seed: 300 + k }));

  add(level({ bb: [0, 0, W, Hh], thick: scene(() => 7.4, 2.0, 0.08, 0.36), rough: 0.2, poses: 26, seed: 311 }));


  add(clearShape({ sdf: (x, y) => Math.min(3.1 - Math.hypot(x - 20, y - 7.6), y - 7.45), bb: [16.5, 7.3, 23.5, 11] }, 8, { rim: 0.2 }));
  for (let k = 0; k < 7; k++) { const y = 6.8 - k * 0.8, w = 2.6 - k * 0.3; add(lineOp([[20 - w + (R() - 0.5) * 0.4, y], [20 + w + (R() - 0.5) * 0.4, y]], 0.07, 3, { tip: 0.05 })); }
  for (const [y, a, l] of [[5.2, 0.12, 4], [3.4, 0.18, 5], [1.6, 0.22, 6]]) add(lineOp(wave(-0.5, 15, y, a, l, y), 0.06, 8, { tip: 0.05 }));
  const hill = fromPts(smoothPts([[28.5, 7.3], [31.5, 8.8], [35, 11.4], [38.5, 12.9], [42, 13.5], [45.5, 13.2], [49, 12.2], [49, 6.9], [38, 6.9]], true, 6));
  add(fillShape(hill, 2.7, 14, { dir: Math.PI / 2, seed: 320 }));
  add(fillShape({ sdf: union(rect(34.4, 10.6, 37.8, 13.3), poly([[33.9, 13.2], [36.1, 15.0], [38.3, 13.2]])), bb: [33.8, 10.5, 38.4, 15.1] }, 2.8, 6, { seed: 321 }));
  add(clearShape({ sdf: rect(35.0, 11.6, 35.8, 12.5), bb: [34.9, 11.5, 35.9, 12.6] }, 3, { rim: 0.12 }));
  add(clearShape({ sdf: rect(36.6, 10.8, 37.2, 12.1), bb: [36.5, 10.7, 37.3, 12.2] }, 2, { rim: 0.1 }));
  add(pourOp(smoothPts([[42.2, 13.3], [41.8, 14.8], [42.3, 16.2], [41.6, 17.6]]), 0.22, 3, 6));
  const crown = { sdf: union(ellipse(41.6, 18.6, 3.0, 1.5), ellipse(39.7, 17.8, 1.8, 1.1), ellipse(43.6, 17.9, 1.9, 1.1), ellipse(41.8, 19.6, 2.0, 1.0)), bb: [37.6, 16.4, 45.8, 20.9] };
  add(spread({ ...crown, thick: 1.7, rough: 0.6, poses: 8, seed: 322 }));
  for (let k = 0; k < 16; k++) { const x = 38.6 + R() * 6.2, y = 17 + R() * 3.2; add(lineOp([[x, y], [x + 0.35 + R() * 0.3, y + 0.25 * (R() - 0.3)]], 0.05, 1, { clean: 0.8, tip: 0.05, seed: k })); }
  const DOG = [[1.6, 0], [1.95, 0.35], [2.75, 0.75], [2.1, 1.0], [1.8, 1.7], [1.3, 2.4], [0.75, 2.95], [0.68, 3.55], [0.45, 4.15], [0.12, 3.62], [-0.55, 3.52], [-1.2, 3.22], [-1.38, 2.96], [-0.7, 2.74], [-0.38, 2.4], [-0.42, 1.25], [-0.62, 0.0], [0.05, 0.0], [0.22, 0.8], [0.55, 0.0]];
  add(fillShape(fromPts(smoothPts(tf(DOG, [29.6, 7.35], 0.95), true, 5)), 2.9, 8, { dir: Math.PI / 2, seed: 330 }));
  cue(() => ctx.view([30, 11.5], 18, 150));
  const far = fromPts(smoothPts(tf(HULL, [8.5, 7.55], 0.3), true, 6));
  add(fillShape(far, 2.6, 4, { seed: 340 }));
  add(pourOp(tf([[0.2, 1.8], [0.2, 9.5]], [8.5, 7.55], 0.3), 0.04, 2.4, 3));
  add(fillShape(fromPts(smoothPts(tf(SAIL, [8.56, 7.55], 0.3), true, 6)), 1.2, 3, { seed: 341 }));
  wait(36);
  cue(() => ctx.view([24, 13.5], 27, 60));
  wait(30);
  add(write('THE END', 28.6, 1.7, 2.5, { r: 0.18, framesPerCm: 1.4, seed: 400 }));
  wait(48);
  cue(() => ctx.look({ fade: 1 }, 30));
  wait(32);
  return { ops };
}
