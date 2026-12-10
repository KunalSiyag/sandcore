// Life in the sand world: poses for the jointed figures, gaits that cycle them, and walkers
// that carry a figure along a path, turn it to face where it goes, press footprints into the
// bed and kick up grains.
//
// pose layout (12 numbers, see shapes.js):
//   person: [hipL, kneeL, hipR, kneeR,  shoulderL, elbowL, shoulderR, elbowR,  lean, headTurn, holds (0 none, 1 oar/staff, 2 spear), bob]
//   beast:  [front hipL, kneeL, hipR, kneeR,  back hipL, hockL, hipR, hockR,  neck, tail, headTurn, bob]
//   bird:   [flap, fold, ...]
//   head:   [jaw, blink, turn, tilt]      ship: [oarPhase, oarStroke, billow]
// Angles are radians; limbs swing about x, positive = forward.

const S = Math.sin, C = Math.cos, TAU = Math.PI * 2;
const set = (ob, a, from = 0) => { for (let k = 0; k < a.length; k++) if (a[k] != null) ob.pose[from + k] = a[k]; };

/** A person's gait at phase ph (radians). kind: stand, walk, run, row, wave, cheer, sit, kneel */
export function personPose(kind, ph, o = {}) {
  const sw = o.stride ?? 1;
  switch (kind) {
    case 'walk': {
      const a = 0.42 * sw;
      return [a * S(ph), 0.15 + 0.55 * Math.max(0, S(ph - 1.6)), -a * S(ph), 0.15 + 0.55 * Math.max(0, S(ph + Math.PI - 1.6)),
        -0.38 * sw * S(ph), 0.35, 0.38 * sw * S(ph), 0.35, 0.06, o.look ?? 0, o.holds ?? 0, 0.07 * Math.abs(C(ph))];
    }
    case 'run': {
      const a = 0.75 * sw;
      return [a * S(ph) + 0.15, 0.3 + 1.2 * Math.max(0, S(ph - 1.3)), -a * S(ph) + 0.15, 0.3 + 1.2 * Math.max(0, S(ph + Math.PI - 1.3)),
        -0.9 * S(ph), 1.4, 0.9 * S(ph), 1.4, 0.22, o.look ?? 0, o.holds ?? 0, 0.25 * Math.abs(S(ph)) - 0.1];
    }
    case 'push': { // leaning into a load, arms out in front
      const a = 0.38 * sw;
      return [a * S(ph) + 0.2, 0.35 + 0.5 * Math.max(0, S(ph - 1.6)), -a * S(ph) + 0.2, 0.35 + 0.5 * Math.max(0, S(ph + Math.PI - 1.6)),
        1.45, 0.15, 1.45, 0.15, 0.42, 0, 0, -0.12 + 0.05 * Math.abs(C(ph))];
    }
    case 'row': { // seated, pulling an oar
      const k = S(ph);
      return [1.45, 1.5, 1.45, 1.5, 0.9 + 0.5 * k, 0.4 - 0.4 * k, 0.9 + 0.5 * k, 0.4 - 0.4 * k, -0.15 + 0.35 * k, o.look ?? 0, o.holds ?? 1, -1.35];
    }
    case 'wave':
      return [0, 0.05, 0, 0.05, 0.1, 0.2, 2.7 + 0.25 * S(ph * 2), 0.5 + 0.4 * S(ph * 2), 0, o.look ?? 0, 0, 0];
    case 'cheer':
      return [0, 0.05, 0, 0.05, 2.6 + 0.2 * S(ph * 2), 0.3, 2.6 + 0.2 * S(ph * 2 + 1), 0.3, -0.1, o.look ?? 0, o.holds ?? 0, 0.15 * Math.max(0, S(ph * 2))];
    case 'point': // the right arm held out, sighting
      return [0.05, 0.05, -0.05, 0.05, -0.05, 0.2, 1.55, 0.05, 0, o.look ?? 0, 0, 0];
    case 'brace': // feet apart, leaning back against a load (driving the stake)
      return [0.45, 0.25, -0.35, 0.2, 1.5, 0.3, 1.6, 0.25, -0.18, 0, 0, -0.1];
    case 'kneel':
      return [1.3, 2.4, -0.1, 1.6, 0.3, 0.6, 0.3, 0.6, 0.3, o.look ?? 0, 0, -1.25];
    case 'sit':
      return [1.5, 1.6, 1.5, 1.6, 0.25, 0.5, 0.25, 0.5, -0.05, o.look ?? 0, 0, -1.4];
    default: // stand and breathe
      return [0, 0.04, 0, 0.04, 0.05 + 0.02 * S(ph), 0.12, 0.05 + 0.02 * S(ph), 0.12, 0.02 * S(ph), o.look ?? 0, o.holds ?? 0, 0.02 * S(ph)];
  }
}

/** A four-legged animal's gait. kind: stand, walk, trot, run (gallop), sit, graze, wag */
export function beastPose(kind, ph, o = {}) {
  const tail = o.tail ?? 0.25 * S(ph * 2);
  switch (kind) {
    case 'walk': // four-beat: LH, LF, RH, RF a quarter apart
      return [0.35 * S(ph), 0.5 * Math.max(0, S(ph - 1.5)), 0.35 * S(ph + Math.PI), 0.5 * Math.max(0, S(ph + Math.PI - 1.5)),
        0.35 * S(ph + Math.PI / 2), 0.4 * Math.max(0, S(ph + Math.PI / 2 - 1.5)), 0.35 * S(ph + 1.5 * Math.PI), 0.4 * Math.max(0, S(ph + 1.5 * Math.PI - 1.5)),
        0.1 * S(ph * 2), tail, o.look ?? 0, 0.06 * Math.abs(C(ph))];
    case 'trot': // diagonal pairs together
      return [0.55 * S(ph), 0.9 * Math.max(0, S(ph - 1.2)), 0.55 * S(ph + Math.PI), 0.9 * Math.max(0, S(ph + Math.PI - 1.2)),
        0.55 * S(ph + Math.PI), 0.7 * Math.max(0, S(ph + Math.PI - 1.2)), 0.55 * S(ph), 0.7 * Math.max(0, S(ph - 1.2)),
        0.15 * S(ph * 2), tail, o.look ?? 0, 0.12 * Math.abs(S(ph))];
    case 'run': // gallop: fronts together, backs together, the body rocking
      return [0.85 * S(ph), 1.1 * Math.max(0, S(ph - 1)), 0.85 * S(ph - 0.3), 1.1 * Math.max(0, S(ph - 1.3)),
        0.85 * S(ph + Math.PI), 0.8 * Math.max(0, S(ph + Math.PI - 1)), 0.85 * S(ph + Math.PI - 0.3), 0.8 * Math.max(0, S(ph + Math.PI - 1.3)),
        0.25 * S(ph), 0.5, o.look ?? 0, 0.35 * Math.max(0, S(ph))];
    case 'sit':
      return [0.05, 0, 0.05, 0, -1.3, 2.4, -1.3, 2.4, 0.15, o.tail ?? 0.3 * S(ph * 3), o.look ?? 0, -0.9];
    case 'graze':
      return [0.1, 0.05, -0.05, 0.05, -0.05, 0.05, 0.05, 0.05, -1.5 + 0.1 * S(ph * 3), tail, o.look ?? 0, 0];
    case 'wag':
      return [0, 0, 0, 0, 0, 0, 0, 0, 0.25, 0.9 * S(ph * 4), o.look ?? 0, 0.02 * S(ph * 4)];
    default:
      return [0, 0.02, 0, 0.02, 0, 0.02, 0, 0.02, 0.05 * S(ph * 0.5), tail, o.look ?? 0, 0.015 * S(ph)];
  }
}

/** A bird: flap 'fly', 'glide' or 'fold' (landed). */
export function birdPose(kind, ph) {
  if (kind === 'glide') return [0.12 + 0.06 * S(ph), 0, 0, 0];
  if (kind === 'fold') return [-0.3, 1, 0, 0];
  return [S(ph) * 0.9, 0.15 * Math.max(0, -S(ph)), 0, 0];
}

const poseFor = (ob, kind, ph, o) => ob.kind === 'person' ? personPose(kind, ph, o) : ob.kind === 'beast' ? beastPose(kind, ph, o) : birdPose(kind, ph);

/** Animate a figure in place: { kind, rate (radians a frame), frames, look } */
export function act(ctx, ob, kind, { rate = 0.12, frames = Infinity, blend = 8, ...o } = {}) {
  let ph = ob._ph || 0; const from = [...ob.pose];
  ob._act = Symbol();
  const me = ob._act;
  ctx.live((f, n) => {
    if (ob._act !== me) return;
    ph += rate; ob._ph = ph;
    const p = poseFor(ob, kind, ph, o), k = Math.min(1, (n + 1) / blend);
    set(ob, p.map((v, i) => from[i] + (v - from[i]) * k));
  }, frames);
}

/** Make a figure travel a path [[x,z],...] at `speed` cm a frame with gait `gait`. Faces the way
 *  it goes, presses footprints (people and beasts) and kicks grains. Birds fly at `alt` cm.
 *  Calls `done` when it arrives. Returns { stop() }. */
export function walk(ctx, ob, path, { gait = 'walk', speed = 0.12, alt = 0, prints = true, dust = true, look = 0, holds, done, bank = true, float = false } = {}) {
  const segs = []; let total = 0;
  for (let k = 1; k < path.length; k++) { const l = Math.hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]); segs.push(l); total += l; }
  const at = (u) => {
    let w = u * total;
    for (let k = 0; k < segs.length; k++) {
      if (w <= segs[k] || k === segs.length - 1) { const t = Math.min(1, w / (segs[k] || 1)); return [path[k][0] + (path[k + 1][0] - path[k][0]) * t, path[k][1] + (path[k + 1][1] - path[k][1]) * t]; }
      w -= segs[k];
    }
    return path[path.length - 1];
  };
  const beast = ob.kind === 'beast', bird = ob.kind === 'bird';
  // a stride is about one cycle per 2.6 cm for a person at scale 1, longer for a horse
  const cycle = (bird ? 9 : beast ? (ob.param > 1.5 ? 5.5 : 3.2) : gait === 'run' ? 4.2 : 2.6) * ob.scale;
  let s = 0, ph = ob._ph || 0, stopped = false, lastStep = [0, 0], heading = ob.rot;
  ob._act = Symbol(); const me = ob._act;
  const R = ctx.R, T = ctx.T, P = ctx.P;
  ctx.live((f, n) => {
    if (stopped || ob._act !== me) return;
    const v = typeof speed === 'function' ? speed(s / total, n) : speed;
    s = Math.min(total, s + v);
    const [x, z] = at(s / total), [x2, z2] = at(Math.min(1, (s + 0.6) / total));
    const want = Math.atan2(x2 - x, z2 - z); // rot = 0 faces +z (toward the camera)
    let d = want - heading; d = Math.atan2(Math.sin(d), Math.cos(d));
    if (Math.hypot(x2 - x, z2 - z) > 1e-3) heading += d * 0.2;
    ob.rot = heading;
    ph += (v / cycle) * TAU; ob._ph = ph;
    set(ob, poseFor(ob, gait, ph, { look, holds }));
    const ground = float ? R.swellAt(x, z) + T.hAt(x, z) : T.hAt(x, z);
    ob.pos = [x, bird ? ground + alt : ground - 0.05, z];
    if (bird && bank) ob.tilt = [0, -d * 2];
    // footfalls: at the bottom of each leg's swing
    if (!bird && prints && v > 0) {
      const steps = beast ? 4 : 2, sc = ob.scale;
      const k = Math.floor((ph / TAU) * steps), prev = Math.floor(((ph - (v / cycle) * TAU) / TAU) * steps);
      if (k !== prev) {
        const side = k % 2 ? 1 : -1, ch = Math.cos(heading), sh = Math.sin(heading);
        const back = beast ? (k % 4 < 2 ? -1 : 1) * (ob.param > 1.5 ? 2.0 : 1.2) * sc : 0;
        const lx = side * (beast ? 0.5 : 0.4) * sc, lz = back - 0.2 * sc;
        const fx = x + lx * ch + lz * sh, fz = z - lx * sh + lz * ch;
        if (fx > 0.5 && fz > 0.5 && fx < T.w - 0.5 && fz < T.d - 0.5) {
          if (beast) T.dent(fx, fz, 0.26 * sc * (ob.param > 1.5 ? 1.3 : 1), 0.3 * sc * (ob.param > 1.5 ? 1.3 : 1), -heading, 0.12 * sc);
          else T.dent(fx, fz, 0.24 * sc, 0.5 * sc, -heading, 0.13 * sc);
          lastStep = [fx, fz];
          if (dust) P.emit({ rate: gait === 'run' ? 14 : 5, frames: 1, gravity: 0.012, drag: 0.04,
            spawn: () => ({ p: [fx + (Math.random() - 0.5) * 0.5, T.hAt(fx, fz) + 0.05, fz + (Math.random() - 0.5) * 0.5], v: [(Math.random() - 0.5) * 0.05 + sh * 0.03, 0.04 + 0.05 * Math.random(), (Math.random() - 0.5) * 0.05 + ch * 0.03], c: ctx.grainCol(fx, fz), s: 0.05 + 0.03 * Math.random(), life: 40 }) });
        }
      }
    }
    if (s >= total) { stopped = true; done?.(); }
  });
  void lastStep;
  return { stop() { stopped = true; } };
}
