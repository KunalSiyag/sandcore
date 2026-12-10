# Engine

## Field (`field.js`)
`new Field({ w: 48, h: 27, res: 3072 })`. `S` is the thickness in mm (Float32), `G` the grain
seed map. Coordinates are cm, y up. `snap(box)` and `restore(snap)` are used by the player.
`relax(bb, iters)` slumps sand to its angle of repose.

## Ops (`ops.js`)
Every op returns `{ bbox, poses, apply(F, p) }`; `p` runs 0..1 over `poses` frames. All
conserve mass except the ones that add (`pour`, `spread`, `sprinkle`) or set (`level`).

- `finger({ pts, r, clean, tip, taper, seed, poses })`: line; ridges and tip heap.
- `sweep({ pts, r, strength, haze, side, tip, seed, poses })`: palm or hand edge.
- `pour({ pts, w, amt, scatter, mask, poses })`: fist stream along a path.
- `spread({ sdf, bb, thick, dir, rough, add, poses })`: sand arriving as a front, up to `thick`.
- `level({ sdf?, bb, thick: mm | (x,y)=>mm, dir, rough, soft, poses })`: sets the table.
- `wipe({ sdf, bb, keep, dir, rim, poses })`: clears a shape and banks the sand into a rim.
- `sprinkle({ list: [{x,y,r,n}] })`, `soften({ bb, sdf?, rad, k })`.
- Shapes are signed-distance functions (positive inside): `circle`, `ellipse`, `rect`, `poly`,
  `union`, `inter`, `minus`, `bbOf`.

## Kit (`kit.js`)
`smoothPts` (Catmull-Rom), `shape`, `tf` (place and scale), `arc`, `wave`, `jag` (hand wobble),
`write(text, x, y, size)` (finger-written capitals T H E O D Y S N; extend `L` for more),
`textWidth`, and shorthands `fillShape`, `clearShape`, `lineOp`, `pourOp`, `sweepOp`.

## A story
```js
export function mystory(ctx) {
  const ops = [];
  ops.push({ cue: () => ctx.look({ gel: [1, 0.8, 0.6] }, 48) });   // gel over 2 s
  ops.push(level({ bb: [0, 0, 48, 27], thick: 0.3, poses: 24 }));
  ops.push(lineOp(wave(2, 46, 9, 0.5, 8), 0.2, 40));
  ops.push({ wait: 24 });
  return { ops };
}
```
Register it in `src/main.js` (`STORIES`). `ctx.view([cx, cy], heightCm, frames)` moves the camera,
`ctx.look({...}, frames)` tweens the light (`gel`, `gel2`, `gelCenter`, `gelRadius`, `exposure`,
`bloom`, `vig`, `fade`), `ctx.flash(frames, amount)` flashes the box.

## Player (`player.js`)
Plays ops one at a time at one frame per pose; a multi-frame op is redrawn from a snapshot each
frame, so partial strokes are exact. `{ cue: fn }` runs instantly, `{ wait: n }` holds n frames.

## Capture (`main.js`, `?capture=1&story=name`)
`__load(name)`, `__step(k)`, `__finish()`, `__view({center, height, rot})`, `__render(t)`.
Tools: `tools/shot.mjs` (stills plus close-ups), `tools/film.mjs` (`--every n` for previews,
`--from n` to re-render only the tail), and `tools/foley.py <frames> <out.wav>` (a synthesised
sand-on-glass hiss that follows how much sand moved each frame).

Camera and light moves are tweens keyed by target: a new `ctx.view` replaces a running one.
Rendering uses headless Chrome with the GPU; about 0.25 s a frame at 1080p on a laptop GPU,
plus the CPU cost of the ops.

## Running the light table in the template
Stories live in `src/story/` and are registered in `src/table.js` (`STORIES`); open the page with
`?mode=table`. Stills: `node tools/shot.mjs <story> out/x`; film: `node tools/film.mjs <story> out/f --mode table`.
The full light-table Odyssey is `assets/examples/table/odyssey.js`.
