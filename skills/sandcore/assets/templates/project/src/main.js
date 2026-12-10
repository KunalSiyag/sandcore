// The sand world (default), sand in a bottle (stories with .world = 'bottle'), and the flat
// light table (?mode=table).
import { makeStage } from './dune/stage.js';
import { first } from './story3d/first.js';
import { bottle } from './storybottle/bottle.js';
const STORIES3 = { first, bottle };
const qs = new URLSearchParams(location.search);
const capture = qs.has('capture');
if (qs.get('mode') === 'table') { import('./table.js').then((m) => m.startTable()); }
else {
  const name = qs.get('story') || 'first';
  const S = makeStage(document.getElementById('stage'), { capture, stories: STORIES3, world: STORIES3[name]?.world || 'tray' });
  window.__load = (n) => { S.load(n); return S.story.ops.length; };
  window.__step = (k = 1) => S.step(k);
  window.__finish = () => S.finish();
  window.__render = (t) => { S.render(t); return true; };
  window.__view = (o) => S.ctx.view(o, 1);
  window.__ctx = S.ctx;
  S.load(name);
  window.__ready = true;
  if (!capture) { let t = 0; const loop = () => { if (!S.player.done) S.step(1); S.render((t += 1 / 24)); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
}
