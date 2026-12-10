// The Odyssey in a sand tray: sculptures rise out of the sand, crumble back into it, the wind
// levels the bed between scenes. World: x 0..60 left to right, z 0..34 (34 nearest the camera), cm.
import { level, pile, carve, mound, funnel } from '../dune/terrain.js';
import { writeSand, sandTextWidth } from '../dune/write.js';
import { fbm, vn, rng } from '../sand/noise.js';

const W = 60, D = 34;
const SANDLIN = [0.68, 0.44, 0.2];
const bedH = (x, z) => 0.5 * (fbm(x * 0.08, z * 0.08, 3) - 0.5);

export function odysseyStill(ctx) {
  const ops = [], R = rng(77), { P } = ctx;
  const add = (...o) => { for (const x of o.flat()) ops.push(x); };
  const cue = (fn) => ops.push({ cue: fn });
  const wait = (n) => ops.push({ wait: n });
  const jitter = (c, k = 0.12) => c.map((v) => v * (1 - k / 2 + k * R()));

  // ---- particle helpers
  const trickle = (ob, frames, rate = 60) => P.emit({
    frames, rate,
    spawn: () => {
      const rad = ob.r ?? 6, a = R() * 6.283, rr = rad * Math.sqrt(R());
      const top = (ob.h ?? 8) * ob.scale * ob.rise;
      return { p: [ob.pos[0] + Math.cos(a) * rr, ob.pos[1] + top * (0.3 + 0.7 * R()), ob.pos[2] + Math.sin(a) * rr * 0.5], v: [(R() - 0.5) * 0.02, 0, (R() - 0.5) * 0.02], c: jitter(SANDLIN), s: 0.05 + 0.04 * R(), life: 80 };
    },
  });
  const crumble = (ob, frames, rate = 90) => P.emit({
    frames, rate,
    spawn: (n) => {
      const rad = ob.r ?? 6, a = R() * 6.283, rr = rad * Math.sqrt(R());
      const top = (ob.h ?? 8) * ob.scale * (1 - n / frames);
      return { p: [ob.pos[0] + Math.cos(a) * rr, ob.pos[1] + top * R(), ob.pos[2] + Math.sin(a) * rr * 0.5], v: [(R() - 0.5) * 0.05, 0.02 * R(), (R() - 0.5) * 0.05], c: jitter(SANDLIN, 0.25), s: 0.05 + 0.06 * R(), life: 90 };
    },
  });
  const windStream = (frames, rate, speed = 0.9, y0 = 0.3, y1 = 4) => P.emit({
    frames, rate, gravity: 0.004, drag: 0.01,
    spawn: () => ({ p: [-1, y0 + (y1 - y0) * R() ** 2, R() * D], v: [speed * (0.6 + 0.6 * R()), (R() - 0.3) * 0.05, (R() - 0.5) * 0.08], c: jitter(SANDLIN, 0.3), s: 0.04 + 0.04 * R(), life: 120 }),
  });
  const pourStream = (x, z, frames, rate = 220, spread = 0.25) => P.emit({
    frames, rate, gravity: 0.09, drag: 0.0,
    spawn: () => ({ p: [x + (R() - 0.5) * spread, 26 + R() * 2, z + (R() - 0.5) * spread], v: [0, -0.5, 0], c: jitter(SANDLIN, 0.2), s: 0.05 + 0.03 * R(), life: 120 }),
  });
  const burst = (p, n, speed = 0.25, col = SANDLIN) => P.emit({
    frames: 3, rate: Math.ceil(n / 3), gravity: 0.05,
    spawn: () => { const a = R() * 6.283, b = R() * 1.4; return { p: [...p], v: [Math.cos(a) * Math.cos(b) * speed * R(), Math.sin(b) * speed * R() + 0.05, Math.sin(a) * Math.cos(b) * speed * R()], c: jitter(col, 0.3), s: 0.05 + 0.05 * R(), life: 70 }; },
  });

  const LOOK = {
    day: { sunDir: [-0.75, 0.55, -0.45], sunCol: [3.0, 2.6, 2.1], sky: [0.3, 0.34, 0.42], bounce: [0.2, 0.15, 0.1], rimCol: [0, 0, 0], ember: 0, exposure: 1.0, grade: [1, 1, 1] },
    fire: { sunDir: [0.7, 0.3, -0.55], sunCol: [2.5, 1.55, 0.85], sky: [0.07, 0.07, 0.11], bounce: [0.22, 0.09, 0.04], rimCol: [0.45, 0.16, 0.05], ember: 0.3, exposure: 1.0, grade: [1.0, 0.97, 0.95] },
    morning: { sunDir: [-0.8, 0.42, -0.3], sunCol: [3.2, 2.7, 2.0], sky: [0.34, 0.4, 0.52], bounce: [0.18, 0.15, 0.12], rimCol: [0, 0, 0], ember: 0, exposure: 1.0, grade: [0.98, 1.0, 1.03] },
    cave: { sunDir: [0.85, 0.35, -0.2], sunCol: [2.4, 1.9, 1.4], sky: [0.1, 0.11, 0.14], bounce: [0.1, 0.07, 0.05], rimCol: [0.3, 0.35, 0.5], ember: 0, exposure: 1.1, grade: [1, 0.98, 0.98] },
    storm: { sunDir: [-0.45, 0.45, -0.6], sunCol: [1.0, 1.15, 1.5], sky: [0.07, 0.09, 0.13], bounce: [0.04, 0.05, 0.06], rimCol: [0.15, 0.2, 0.32], ember: 0, exposure: 1.0, grade: [0.9, 0.96, 1.08] },
    dusk: { sunDir: [-0.9, 0.22, -0.35], sunCol: [3.6, 2.1, 1.0], sky: [0.22, 0.2, 0.28], bounce: [0.24, 0.14, 0.08], rimCol: [0.5, 0.25, 0.1], ember: 0, exposure: 1.08, grade: [1.04, 0.98, 0.94] },
  };
  const light = (name, frames) => cue(() => ctx.look(LOOK[name], frames));
  const cam = (pos, target, fov, frames, focus) => cue(() => ctx.view({ pos, target, fov, focus }, frames));
  const obj = (o) => { const ob = ctx.add({ rise: 0, ...o }); return ob; };

  // ================================================================== title
  add(level({ bb: [0, 0, W, D], height: bedH, poses: 1 }));
  cue(() => { ctx.look({ ...LOOK.day, ripAmp: 0, fade: 1 }, 1); ctx.look({ fade: 0 }, 30); ctx.view({ pos: [28, 21, 49], target: [30, 0, 18.5], fov: 34 }, 1); ctx.view({ pos: [31, 22, 51], target: [30, 0, 18.5], fov: 34 }, 160); });
  wait(14);
  const tsize = 5.2, tw = sandTextWidth('ODYSSEY', tsize);
  add(writeSand('ODYSSEY', 30 - tw / 2, 21.5, tsize, { r: 0.36, depth: 0.4, framesPerCm: 0.75, seed: 3 }));
  wait(26);

  // =========================================================== Troy rises
  cue(() => windStream(70, 70));
  add(level({ bb: [0, 0, W, D], height: bedH, dir: 0, poses: 40, soft: 0.06 }));
  const troy = obj({ kind: 'troy', pos: [30, 0, 9], scale: 1, r: 22, h: 9 });
  cam([30, 22, 60], [30, 4, 14], 32, 90);
  cue(() => { ctx.set(troy, { rise: 1 }, 84); trickle(troy, 84, 120); });
  add(mound({ sdf: (x, z) => 3 - Math.abs(z - 9), bb: [4, 4, 56, 14], height: 0.5, soft: 2.5, packed: 0,  poses: 84 }));
  wait(6);
  // the horse is wheeled up to the gate, leaving tracks
  const horse = obj({ kind: 'horse', pos: [56, 0, 22], rot: 0, scale: 0.72, rise: 1, r: 7, h: 11 });
  cam([34, 14, 52], [34, 4, 17], 30, 100);
  cue(() => ctx.set(horse, { pos: [34, 0, 19.5] }, 96));
  add(carve({ pts: [[56 - 4.6 * 0.72, 22 - 2.85 * 0.72], [34 - 4.6 * 0.72, 19.5 - 2.85 * 0.72]], r: 0.32, depth: 0.12, poses: 96, seed: 3 }));
  add(carve({ pts: [[60, 22 + 2.05], [34 + 5.0 * 0.72, 19.5 + 2.05]], r: 0.32, depth: 0.12, poses: 1, seed: 4 }));
  wait(30);

  // =========================================================== Troy burns and falls
  light('fire', 50);
  cam([30, 18, 56], [30, 4, 14], 32, 70);
  cue(() => P.emit({ frames: 150, rate: 40, gravity: -0.004, drag: 0.02, spawn: () => ({ p: [6 + R() * 48, 8 + R() * 4, 6 + R() * 6], v: [(R() - 0.5) * 0.04, 0.06 + R() * 0.05, 0], c: [1.6, 0.55, 0.12], s: 0.06 + 0.05 * R(), life: 60 }) }));
  wait(24);
  cue(() => { ctx.set(troy, { erode: 1 }, 110, (t) => t * t); crumble(troy, 110, 160); });
  add(pile({ pts: [[6, 11], [54, 11]], mass: 160, poses: 110, slope: 0.6 }));
  cue(() => { ctx.set(horse, { erode: 1 }, 50); crumble(horse, 50, 80); });
  add(pile({ pts: [[30, 19.5], [38, 19.5]], mass: 26, poses: 50, slope: 0.6 }));
  wait(6);

  // =========================================================== the voyage
  light('morning', 60);
  cue(() => { ctx.look({ ripAmp: 0.075, ripLen: 1.5, ripDir: 0 }, 70); windStream(90, 90, 1.1); ctx.live((f) => { ctx.R.look.ripPhase -= 0.012; }); });
  add(level({ bb: [0, 0, W, D], height: (x, z) => bedH(x, z) * 1.6, sand: { a: 'beach', b: 'volcanic', mix: 0.12 }, wet: 0.55, dir: 0, poses: 54, soft: 0.06 }));
  cue(() => { ctx.remove(troy); ctx.remove(horse); });
  const ship = obj({ kind: 'ship', pos: [8, -0.3, 19], rot: 0, scale: 0.72, r: 7, h: 11 });
  cam([22, 13, 48], [22, 3, 18], 30, 60);
  cue(() => { ctx.set(ship, { rise: 1 }, 40); trickle(ship, 40, 100); });
  wait(36);
  cam([40, 14, 50], [40, 3, 18], 30, 150);
  cue(() => { ctx.set(ship, { pos: [40, -0.3, 19] }, 150, (t) => t); ctx.live((f, n) => { ship.tilt = [0.04 * Math.sin(n * 0.11), 0.03 * Math.sin(n * 0.07)]; }, 150); });
  add(carve({ pts: [[8 + 6, 19], [40 + 6, 19]], r: 0.5, depth: 0.1, ridge: 1.3, poses: 150, seed: 9 }));
  wait(6);

  // =========================================================== the Cyclops
  light('cave', 60);
  const head = obj({ kind: 'head', pos: [30, 1.2, 11], scale: 1.05, r: 8, h: 16 });
  cam([30, 15, 54], [30, 7, 12], 32, 80);
  cue(() => { ctx.set(head, { rise: 1 }, 80); trickle(head, 80, 160); ctx.set(ship, { pos: [44, -0.3, 22], rot: 0.5 }, 80); });
  add(mound({ sdf: (x, z) => 9 - Math.hypot(x - 30, (z - 11) * 1.3), bb: [18, 2, 42, 20], height: 0.9, soft: 3, packed: 0, poses: 80 }));
  cam([30, 12, 48], [30, 8, 11], 30, 70);
  wait(40);
  // the stake, its point glowing, driven into the eye
  // the eye is at about (30, 8.1, 17.3); the pole comes in from the front right
  const EYE = [30.3, 10.35, 17.3], SD = [0.765, 0.1, 0.644];
  const stake = obj({ kind: 'stake', pos: EYE.map((v, i) => v + SD[i] * 40), rot: -0.7, tilt: [0, -(Math.PI / 2 - 0.1)], scale: 0.6, rise: 1, glow: 1, r: 3, h: 2 });
  cue(() => ctx.set(stake, { pos: EYE.map((v, i) => v + SD[i] * 0.4) }, 34, (t) => t * t * t));
  wait(34);
  cue(() => { ctx.flash(6, 2.0); ctx.set(head, { param: 1 }, 6); burst([30.4, 10.4, 17.6], 400, 0.35, [1.4, 0.6, 0.2]); ctx.set(stake, { glow: 0 }, 12); });
  wait(10);
  cue(() => ctx.live((f, n) => { head.tilt = [0.02 * Math.sin(n * 0.9) * Math.exp(-n * 0.05), 0]; }, 60));
  wait(40);

  // =========================================================== the storm
  light('storm', 40);
  cam([30, 17, 54], [30, 4, 14], 32, 60);
  cue(() => {
    windStream(220, 260, 1.4, 0.2, 9);
    ctx.look({ ripAmp: 0.11, ripLen: 1.8 }, 60);
    ctx.live((f) => { ctx.R.look.ripPhase -= 0.03; }, 220);
    ctx.set(head, { erode: 1 }, 150, (t) => t * t); crumble(head, 150, 100);
    ctx.set(stake, { rise: 0 }, 40);
    ctx.set(ship, { pos: [22, -0.3, 22], rot: -0.3 }, 200);
    ctx.live((f, n) => { ship.tilt = [0.12 * Math.sin(n * 0.21), 0.08 * Math.sin(n * 0.13)]; }, 220);
  });
  add(level({ bb: [0, 0, W, D], height: (x, z) => bedH(x, z) * 1.6, dir: 0, poses: 50, soft: 0.1 }));
  add(pile({ pts: [[24, 11], [36, 11]], mass: 120, poses: 100, slope: 0.55 }));
  cue(() => ctx.flash(5, 2.6));
  wait(40);
  cue(() => ctx.flash(4, 2.2));
  wait(30);

  // =========================================================== Charybdis
  light('storm', 1);
  cue(() => { ctx.look({ ripAmp: 0.06, sunDir: [0.3, 0.38, -0.85], sunCol: [1.5, 1.6, 1.8], sky: [0.06, 0.08, 0.12], grade: [0.9, 0.97, 1.06] }, 60); ctx.remove(head); ctx.remove(stake); });
  cam([30, 26, 50], [30, 0, 17], 34, 80);
  cue(() => P.emit({
    frames: 200, rate: 140, gravity: 0, drag: 0,
    spawn: () => { const a = R() * 6.283, r = 6 + R() * 8; return { p: [30 + Math.cos(a) * r, 0.25, 17 + Math.sin(a) * r * 0.8], v: [0, 0, 0], c: jitter(SANDLIN, 0.25), s: 0.05 + 0.03 * R(), life: 160 }; },
    swirl: (Pp, V, o) => { const dx = Pp[o] - 30, dz = (Pp[o + 2] - 17) / 0.8, r = Math.hypot(dx, dz) + 0.3; V[o] = (-dz / r) * 0.25 - (dx / r) * 0.04; V[o + 2] = ((dx / r) * 0.25 - (dz / r) * 0.04) * 0.8; V[o + 1] = -0.012 * (14 - r) / 14 - 0.002; },
  }));
  cue(() => { ctx.set(ship, { pos: [30 - 9, -0.3, 17 + 7], rot: -0.9 }, 60); });
  add(funnel({ c: [30, 17], r: 13, depth: 6.5, spiral: 0.35, arms: 3, turn: 1.2, poses: 110 }));
  cue(() => ctx.live((f, n) => { const a = 2.4 + n * 0.035, r = 9.5 - n * 0.02; ship.pos = [30 + Math.cos(a) * r, -0.3 - Math.max(0, n - 50) * 0.02, 17 + Math.sin(a) * r * 0.8]; ship.rot = -a - Math.PI / 2; ship.tilt = [0.25, 0]; }, 90));
  wait(80);

  // =========================================================== Ithaca
  cue(() => { pourStream(30, 17, 110, 260, 0.4); ctx.set(ship, { rise: 0 }, 30); });
  light('dusk', 90);
  cue(() => ctx.look({ ripAmp: 0.05, ripLen: 1.4 }, 60));
  add(pile({ pts: [[30, 17]], mass: 900, poses: 110, slope: 0.62 }));
  add(level({ bb: [0, 0, W, D], height: bedH, dir: Math.PI, poses: 50, soft: 0.08 }));
  cue(() => ctx.remove(ship));
  const isle = (x, z) => 11 - Math.hypot((x - 43) * 0.9, (z - 13) * 1.25);
  add(mound({ sdf: isle, bb: [26, 0, 60, 26], height: (x, z) => 2.6 + 0.6 * Math.max(0, 1 - Math.hypot(x - 45, z - 11) / 8), soft: 3.5, packed: 1, sand: 'beach', wet: 0.15, poses: 60 }));
  let house, tree, dog;
  cue(() => {
    const T = ctx.T;
    house = obj({ kind: 'house', pos: [44, T.hAt(44, 11) - 0.2, 11], rot: 0.25, scale: 0.9, r: 4, h: 6 });
    tree = obj({ kind: 'tree', pos: [50, T.hAt(50, 9) - 0.2, 9], scale: 0.85, r: 5, h: 10 });
    dog = obj({ kind: 'dog', pos: [36.5, T.hAt(36.5, 17) - 0.1, 17], rot: 0.15, scale: 0.75, r: 3, h: 5 });
    ctx.set(house, { rise: 1 }, 50); trickle(house, 50, 50);
  });
  cam([38, 12, 44], [42, 4, 13], 30, 110);
  wait(30);
  cue(() => { ctx.set(tree, { rise: 1 }, 50); trickle(tree, 50, 50); });
  wait(26);
  cue(() => { ctx.set(dog, { rise: 1 }, 40); trickle(dog, 40, 30); });
  wait(20);
  const homeShip = obj({ kind: 'ship', pos: [6, -0.3, 19], rot: 0, scale: 0.55, r: 6, h: 9 });
  cue(() => { ctx.set(homeShip, { rise: 1 }, 36); trickle(homeShip, 36, 60); ctx.set(homeShip, { pos: [24, -0.3, 18] }, 170, (t) => 1 - (1 - t) * (1 - t)); });
  cam([30, 30, 66], [30, 2, 16], 34, 170);
  add(carve({ pts: [[6 + 5, 19], [24 + 5, 18]], r: 0.4, depth: 0.08, ridge: 1.3, poses: 170, seed: 31 }));
  const ew = sandTextWidth('THE END', 2.4);
  add(writeSand('THE END', 30 - ew / 2, 31.5, 2.4, { r: 0.22, depth: 0.28, framesPerCm: 0.9, seed: 41 }));
  wait(44);
  cue(() => ctx.look({ fade: 1 }, 30));
  wait(32);
  return { ops };
}
