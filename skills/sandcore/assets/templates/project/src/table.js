import { Field } from './sand/field.js';
import { SandRenderer } from './sand/render.js';
import { Player } from './sand/player.js';
import { test } from './story/test.js';

export function startTable() {

const STORIES = { test };
const qs = new URLSearchParams(location.search);
const capture = qs.has('capture');
const field = new Field();
const R = new SandRenderer(document.getElementById('stage'), field, capture ? { preserve: true } : { width: innerWidth, height: innerHeight });

// smooth changes to the light (gels, exposure, fade) and to the camera, driven per frame
let tweens = [];
const ease = (t) => t * t * (3 - 2 * t);
function tweenTo(key, get, set, to, frames) {
  const from = get();
  tweens = tweens.filter((t) => t.key !== key); // a new move on the same thing replaces the old one
  tweens.push({ key, get, set, from, to, frames: Math.max(1, frames), n: 0 });
}
const ctx = {
  look(o, frames = 1) {
    for (const k in o) {
      const v = R.look[k];
      if (v && v.isVector3) tweenTo('look.' + k, () => v.toArray(), (a) => v.set(...a), o[k], frames);
      else if (v && v.isVector2) tweenTo('look.' + k, () => v.toArray(), (a) => v.set(...a), o[k], frames);
      else tweenTo('look.' + k, () => [R.look[k]], (a) => { R.look[k] = a[0]; }, [o[k]], frames);
    }
  },
  view(center, height, frames = 1) {
    tweenTo('view', () => [R.view.center.x, R.view.center.y, R.view.height], (a) => { R.view.center.set(a[0], a[1]); R.view.height = a[2]; }, [...center, height], frames);
  },
  flash(frames = 4, amt = 1.8) { flash = { n: 0, frames, amt }; },
};
let flash = null;
function tick() {
  for (const t of tweens) { t.n++; const k = ease(Math.min(1, t.n / t.frames)); t.set(t.from.map((v, i) => v + (t.to[i] - v) * k)); }
  tweens = tweens.filter((t) => t.n < t.frames);
  if (flash) {
    flash.n++;
    const k = flash.n <= 1 ? 1 : Math.exp(-(flash.n - 1) * 0.9);
    R.look.flashMul = 1 + (flash.amt - 1) * k;
    if (flash.n > flash.frames) { R.look.flashMul = 1; flash = null; }
  }
}

let story = null, player = null;
function load(name) { field.clear(); tweens = []; R.look.fade = 0; story = STORIES[name](ctx); player = new Player(field, story.ops); }
window.__load = (n) => { load(n); return story.ops.length; };
window.__step = (k = 1) => { for (let i = 0; i < k; i++) { player.step(); tick(); } return { frame: player.frame, done: player.done }; };
window.__finish = () => { let n = 0; while (!player.done && n < 100000) { player.step(); tick(); n++; } return n; };
window.__view = (o) => { if (o.center) R.view.center.set(...o.center); if (o.height) R.view.height = o.height; if (o.rot != null) R.view.rot = o.rot; };
window.__render = (t) => { R.render(t); return true; };
window.__story = () => story;
load(qs.get('story') || 'test');
window.__ready = true;
if (!capture) {
  let t = 0;
  const loop = () => { if (!player.done) { player.step(); tick(); } R.render((t += 1 / 24)); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}

}
