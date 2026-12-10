// Sand art in a bottle. Coloured sand is poured in layer on layer; each layer's upper surface is
// kept as a height at every angle around the glass (where it is seen) plus a height at the
// middle. Pouring near the glass heaps sand there (hills); a stick pushed down the glass drags the
// layers above its tip down into spikes (trees, birds, flames). The wall pattern is rebuilt into a
// texture: angle across, height up, the sand at each spot.
import { sandSpec } from '../dune/sands.js';
import { vn, fbm } from '../sand/noise.js';

const TAU = Math.PI * 2;
export const BOTTLE = { body: 4.0, bodyTop: 10.5, shoulder: 14.2, neck: 1.35, neckTop: 17.4, glass: 0.16, floor: 0.45 };

/** the bottle's outer radius at height y (cm) */
export function outerR(y) {
  const B = BOTTLE;
  if (y < B.bodyTop) return B.body - 0.25 * Math.max(0, 1 - y / 0.6) ** 2;
  if (y < B.shoulder) { const t = (y - B.bodyTop) / (B.shoulder - B.bodyTop), s = t * t * (3 - 2 * t); return B.body + (B.neck - B.body) * s; }
  if (y < B.neckTop) return B.neck;
  return B.neck + 0.22;
}

export class Bottle {
  constructor({ na = 1024, ny = 1024, h = 18 } = {}) {
    this.na = na; this.ny = ny; this.h = h; this.dy = h / ny;
    this.wall = new Uint8Array(na * ny * 4);   // a, b, mix, filled
    this.top = new Float32Array(na * 4);       // per angle: wall top, centre top, -, -
    this.w = 1e4; this.d = 1e4;                // (for the particle system: nothing is out of bounds)
    this.stick = { on: 0, angle: 0, tip: 0, r: 0.09 };
    this.clear();
  }
  clear() { this.layers = []; this.floor = new Float32Array(this.na).fill(BOTTLE.floor); this.centre = BOTTLE.floor; this.dirty = true; }
  rand() { return Math.random(); }
  // Player interface: snapshots are of all the layers
  box() { return null; }
  snap() { return { layers: this.layers.map((l) => ({ sp: l.sp, s: l.s.slice(), c: l.c })), centre: this.centre }; }
  restore(s) { this.layers = s.layers.map((l) => ({ sp: l.sp, s: l.s.slice(), c: l.c })); this.centre = s.centre; this.dirty = true; }
  surface() { return this.layers.length ? this.layers[this.layers.length - 1].s : this.floor; }
  /** the sand's top at angle a (radians) on the wall */
  wallTop(a) { const s = this.surface(); const i = ((Math.round((a / TAU) * this.na) % this.na) + this.na) % this.na; return s[i]; }
  /** (for particles) the sand top under x, z */
  hAt(x, z) {
    const r = Math.hypot(x, z), R = outerR(0) - BOTTLE.glass;
    if (r > R + 0.5) return 0;
    const w = this.wallTop(Math.atan2(z, x)), k = Math.min(1, (r / R) ** 2);
    return this.centre + (w - this.centre) * k;
  }
  rebuild() {
    const { na, ny, dy, wall, top } = this;
    wall.fill(0);
    const L = this.layers;
    for (let i = 0; i < na; i++) {
      let lo = this.floor[i];
      for (let k = 0; k < L.length; k++) {
        const hi = L[k].s[i];
        if (hi <= lo) continue;
        const j0 = Math.max(0, Math.floor(lo / dy)), j1 = Math.min(ny - 1, Math.ceil(hi / dy));
        const sp = L[k].sp;
        for (let j = j0; j < j1; j++) { const o = (j * na + i) * 4; wall[o] = sp.a; wall[o + 1] = sp.b; wall[o + 2] = sp.mix * 255; wall[o + 3] = 255; }
        lo = hi;
      }
      // below the first layer the floor is glass: leave empty
      top[i * 4] = lo; top[i * 4 + 1] = this.centre;
    }
    this.dirty = false; this.texDirty = true;
  }
}

/** Pour a layer of sand. `thick` cm on average; `at` an angle (radians, 0 = facing the camera
 *  side is +z... see render) to heap it there, or null to pour in the middle (level layer);
 *  `peak` how much higher the heap is than the rest, `spread` how wide (radians). */
export function pour({ sand, thick = 0.5, at = null, peak = 1.2, spread = 0.7, poses = 30, wobble = 0.12, seed = 1 }) {
  const sp = sandSpec(sand);
  return {
    poses, bbox: [0, 0, 0, 0],
    apply(B, p) {
      const k = p * p * (3 - 2 * p), base = B.surface(), na = B.na;
      // the shape the poured sand wants (a heap where the spout aims), raised to whatever level
      // holds this much sand: it fills the hollows under it first, like real sand does
      const prof = new Float32Array(na);
      for (let i = 0; i < na; i++) {
        const a = (i / na) * TAU;
        let h = 0;
        if (at != null) { let d = a - at; d = Math.atan2(Math.sin(d), Math.cos(d)); h = peak * Math.max(0, 1 - Math.abs(d) / spread) ** 1.5; }
        prof[i] = h + thick * wobble * (vn(Math.cos(a) * 3 + seed, Math.sin(a) * 3) - 0.5) * 2;
      }
      const want = thick * k, s = new Float32Array(na);
      let lo = -5, hi = 40;
      for (let it = 0; it < 30; it++) {
        const L = (lo + hi) / 2; let v = 0;
        for (let i = 0; i < na; i++) v += Math.max(0.004, L + prof[i] - base[i]);
        if (v / na < want) lo = L; else hi = L;
      }
      for (let i = 0; i < na; i++) s[i] = base[i] + Math.max(0.004, lo + prof[i] - base[i]);
      const mean = s.reduce((x, y) => x + y, 0) / na;
      B.layers.push({ sp, s, c: 0 });
      B.centre = Math.max(B.centre, mean - 0.1);
      B.dirty = true;
      // keep the stream's heap visible in snapshots: the player restores, then re-pushes
    },
  };
}

/** Push a stick down the inside of the glass at `angle` from the sand's top to `depth` cm below
 *  it: the layers above the tip are dragged down toward it. `width` is the spike's half-width
 *  (cm along the glass). `slant` drags the tip sideways as it goes (radians), for curved strokes. */
export function poke({ angle, depth = 2, width = 0.35, poses = 20, slant = 0, keep = false }) {
  let before = null;
  return {
    poses, bbox: [0, 0, 0, 0],
    apply(B, p) {
      const R = outerR(4) - BOTTLE.glass, na = B.na;
      const k = Math.min(1, p * 1.15);
      const topAt = B.wallTop(angle);
      const tip = topAt - depth * k, a0 = angle + slant * k;
      B.stick.on = p < 1 || keep ? 1 : 0; B.stick.angle = a0; B.stick.tip = tip;
      // every surface under the top is dragged down; the top layer flows in behind the stick
      for (let li = 0; li < B.layers.length - 1; li++) {
        const L = B.layers[li];
        for (let i = 0; i < na; i++) {
          let d = (i / na) * TAU - a0; d = Math.atan2(Math.sin(d), Math.cos(d));
          const x = (d * R) / width; if (Math.abs(x) > 3) continue;
          const w = Math.exp(-x * x * 1.6);
          const S = L.s[i];
          if (S > tip) L.s[i] = tip + (S - tip) * (1 - 0.9 * w);
          else L.s[i] = S - w * 0.35 * width * Math.exp(-(tip - S) / 0.6);
        }
      }
      void before; B.dirty = true;
    },
  };
}

/** Lift the stick away. */
export function lift() { return { poses: 0, bbox: [0, 0, 0, 0], apply(B) { B.stick.on = 0; } }; }

export { fbm };
