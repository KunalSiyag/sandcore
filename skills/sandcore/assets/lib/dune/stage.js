// Runs a sand-world story: the player for bed ops, plus tweens for camera, light and sculptures,
// and `live` functions called every frame (ripples drifting, particles, flicker).
import { Terrain } from './terrain.js';
import { DuneRenderer } from './render.js';
import { Player } from '../sand/player.js';
import { Particles } from './particles.js';
import { sandMean } from './sands.js';
import { Bottle } from '../bottle/model.js';
import { BottleRenderer } from '../bottle/render.js';

const ease = (t) => t * t * (3 - 2 * t);
export function makeStage(stageEl, { capture = false, stories, world = 'tray' }) {
  const opts = capture ? { preserve: true } : { width: innerWidth, height: innerHeight, ss: 1 };
  const T = world === 'bottle' ? new Bottle() : new Terrain();
  const R = world === 'bottle' ? new BottleRenderer(stageEl, T, opts) : new DuneRenderer(stageEl, T, opts);
  const P = new Particles(R, T);
  R.onExtra = (h) => P.prepare(h);
  let tweens = [], lives = [], story = null, player = null, frame = 0;
  function tween(key, get, set, to, frames, curve = ease) {
    tweens = tweens.filter((t) => t.key !== key);
    if (frames <= 1) { set(to); return; }
    tweens.push({ key, get, set, from: get(), to, frames: Math.max(1, frames), n: 0, curve });
  }
  const vec = (obj, k) => [() => obj[k].toArray(), (a) => obj[k].fromArray(a)];
  const ctx = {
    T, R, P,
    look(o, frames = 1) {
      for (const k in o) {
        const v = R.look[k];
        if (v && v.isVector3) tween('look.' + k, ...vec(R.look, k), o[k], frames);
        else tween('look.' + k, () => [R.look[k]], (a) => { R.look[k] = a[0]; }, [o[k]], frames);
      }
    },
    view({ pos, target, fov, focus }, frames = 1, curve) {
      if (pos) tween('view.pos', ...vec(R.view, 'pos'), pos, frames, curve);
      if (target) tween('view.target', ...vec(R.view, 'target'), target, frames, curve);
      if (fov) tween('view.fov', () => [R.view.fov], (a) => { R.view.fov = a[0]; }, [fov], frames, curve);
      if (focus != null) tween('view.focus', () => [R.look.focus ?? R.view.pos.distanceTo(R.view.target)], (a) => { R.look.focus = a[0]; }, [focus], frames, curve);
    },
    add(o) { return R.addObject(o); },
    set(ob, o, frames = 1, curve) {
      for (const k in o) {
        const arr = Array.isArray(o[k]);
        tween(ob.seed + '.' + k, () => (arr ? [...ob[k]] : [ob[k]]), (a) => { ob[k] = arr ? a : a[0]; }, arr ? o[k] : [o[k]], frames, curve);
      }
    },
    remove(ob) { R.removeObject(ob); },
    live(fn, frames = Infinity) { lives.push({ fn, n: 0, frames }); },
    flash(frames = 5, amt = 2.2) { ctx.live((f, n) => { R.look.flash = n === 0 ? amt : 1 + (amt - 1) * Math.exp(-n * 0.8); if (n + 1 >= frames) R.look.flash = 1; }, frames); },
    /** the linear colour of the sand lying at x, z (for grains kicked up there), jittered */
    grainCol(x, z, j = 0.15) {
      if (!T.C) return sandMean('beach');
      const i = Math.min(T.nx - 1, Math.max(0, Math.round(x / T.dx))) + Math.min(T.nz - 1, Math.max(0, Math.round(z / T.dx))) * T.nx;
      const pick = Math.random() < T.C[i * 4 + 2] / 255 ? T.C[i * 4 + 1] : T.C[i * 4];
      const m = sandMean(pick), w = 1 - 0.4 * (T.M[i * 4] / 255), r = 1 + (Math.random() - 0.5) * 2 * j;
      return [m[0] * w * r, m[1] * w * r, m[2] * w * r];
    },
    get frame() { return frame; },
  };
  function tick() {
    frame++;
    for (const t of tweens) { t.n++; const k = t.curve(Math.min(1, t.n / t.frames)); t.set(t.from.map((v, i) => v + (t.to[i] - v) * k)); }
    tweens = tweens.filter((t) => t.n < t.frames);
    for (const l of lives) { l.fn(frame, l.n); l.n++; }
    lives = lives.filter((l) => l.n < l.frames);
    P.step();
  }
  function load(name) {
    T.clear(); tweens = []; lives = []; R.objects = []; P.clear(); frame = 0; R.look.fade = 0;
    story = stories[name](ctx); player = new Player(T, story.ops);
  }
  return {
    ctx, R, T, load,
    step(k = 1) { for (let i = 0; i < k; i++) { player.step(); tick(); } return { frame: player.frame, done: player.done }; },
    finish() { let n = 0; while (!player.done && n < 100000) { player.step(); tick(); n++; } return n; },
    render(t) { R.render(t); },
    get story() { return story; }, get player() { return player; },
  };
}
