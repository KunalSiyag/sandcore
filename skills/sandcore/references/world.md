# The sand world engine (`assets/lib/dune/`)

## The tray
World units are centimetres. The bed is 60 x 34 cm (x left to right, z from the back edge at 0
to the front edge at 34, nearest the camera; y up), sampled at 0.29 mm. A wooden frame and a
dark table surround it, seen when the camera pulls back: show it at the end of a film, it is the
reveal that the world is a tray.

`Terrain` (`terrain.js`) holds per texel: height `H` (cm); `C`: the two sand types there, the
share of the second, a packed flag; `M`: wetness, pebble density, shell density, sea mask; grain
seed `G` (re-rolled wherever sand moves, so grains stay put elsewhere). Sand types and mixes:
read `materials.md`.

## Bed ops (played in order by the player, one pose per frame)
- `level({ bb, height: cm | (x,z)=>cm, sand, wet, packed, dir, poses, soft })`: the wind or a palm
  resets the bed toward a height with a front crossing the tray. Use it between scenes.
- `pile({ pts, mass (cm3), slope 0.66, sand, poses })`: sand poured from above onto a point or
  along a line; solves the cone at the angle of repose that holds `mass`. Use for rubble at the
  foot of a crumbling sculpture, a dune, a refill.
- `carve({ pts, r, depth, ridge, poses })`: a groove drawn through the bed; the sand moved goes
  into ridges either side. Letters (`writeSand` in `write.js`), wheel tracks, a keel's wake.
- `mound({ sdf(x,z) > 0 inside, bb, height, soft, packed, sand, wet, poses })`: the bed raised
  from below (an island, the sand heaving up round a rising sculpture).
- `funnel({ c, r, depth, spiral, arms, turn, poses })`: a drain: a cone with spiral grooves.
- `wet`, `scatter`, `trickleLine`, `fill`: read `materials.md`. `sea`: read `life.md`.
- `T.dent(x, z, rx, rz, angle, depth)`: a print pressed in at once, its sand pushed to the rim.
- `Terrain.relax(bb, iters)`: slump loose sand to repose.
Ops play one after another; while one runs it redraws its box from a snapshot each frame, so a
footprint pressed inside a running op's box is lost when that op redraws.

## Sculptures (`shapes.js`, GLSL distance functions)
Kinds: `troy` (wall, four towers, gate), `horse` (the wooden horse on wheels), `ship` (galley
with sail and rowing oars), `head` (the Cyclops; `param` 0..1 puts the eye out; jaw, blink and
turn in `pose`), `stake` (pole, `glow` on its point), `house`, `tree` (olive), `dog` (sitting),
`castle` (a sandcastle tower on a base), and the jointed figures `person`, `beast`, `bird`
(read `life.md`). Add one with
`ctx.add({ kind, pos:[x,y,z], rot (about y), tilt:[x,z], scale, rise 0..1, erode 0..1, param, glow, sand, wet, pose })`.
- `rise` 0 means sunk under the bed, 1 standing: tween it to make the sculpture push up.
- `erode` 0..1 crumbles it from the top down with a pitted front; pair it with `pile` at the
  base and the `crumble` particles.
- Up to 16 sculptures and figures render at once; remove ones you are done with (`ctx.remove`).
To add a kind, write `float sdName(vec3 p, out float mat)` in `shapes.js` (figures also take the
pose vectors), add it to `sculpt()`,
`KIND`, `HEIGHT`, `RADIUS`. Read `sculpting.md`.

## The story context
`ctx.view({ pos, target, fov, focus }, frames)`, `ctx.look({...}, frames)`,
`ctx.set(object, {...}, frames, curve)`, `ctx.live(fn(frame, n), frames)` (called every frame:
ripples drifting, a ship riding the swell), `ctx.flash(frames, amount)`, `ctx.P.emit(emitter)`
(particles), `ctx.grainCol(x, z)` (the colour of the sand lying there, for kicked-up grains).
A move of one frame or less is applied at once; a new move on the same target replaces the
running one. Story entries: an op, `{ cue: fn }`, `{ wait: n }`.

`look` keys: `sunDir`, `sunCol`, `sky`, `bounce`, `rimDir`, `rimCol`, `bg`, `hazeCol`, `haze`,
`shadowK` (shadow softness, 9), `ember` (fire flicker on the sand), `exposure`, `bloom`, `vig`,
`noise`, `fade`, `grade` (rgb), `ripAmp`/`ripLen`/`ripPhase`/`ripDir` (wind ripples on loose
sand: amplitude 0.05-0.11 cm, length 1.4-1.8 cm), `swellAmp`/`swellLen`/`swellDir`/`swellPhase`
(the sand sea), `aperture`, `maxR` (depth of field).
Light presets that worked are in the Odyssey example (`LOOK`).

## Particles (`particles.js`)
`P.emit({ frames, rate, spawn(n) -> { p, v, c (linear rgb), s (cm), life }, gravity, drag, wind, swirl })`.
The example has helpers: `trickle` (sand running off a rising sculpture), `crumble`, `windStream`,
`pourStream`, `burst`. Particles outside the tray are dropped.

## Rendering and cost
Ray-marched bed plus sculptures at 1.5x supersampling, then depth of field, bloom, ACES. About
0.15-0.3 s a 1080p frame on a laptop RTX 3050 (the first frame compiles the shader: 10 s).
Bed ops run on the CPU; an 80 s film takes about an hour to render.

## Other worlds on the same stage
A story function with `story.world = 'bottle'` gets the bottle (`assets/lib/bottle/`, read
`bottle.md`) instead of the tray; everything else (player, cues, look, view, particles, capture
tools) is the same.
