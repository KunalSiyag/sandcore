# Life: people, animals, birds, moving sculptures, a living world

A sand world with only objects is a diorama. A film needs life in every shot: someone or
something moving, reacting, breathing. The engine has jointed figures of packed sand, posed every
frame, that walk, run, row, wave, graze and fly, press footprints into the bed and kick up grains.

## Figures (`shapes.js`, posed by `figures.js`)
- `person`: tunic, belt, head with nose, eyes, ears; `param` 0 a woman with hair in a knot, 1 a
  hero with a crested helmet and beard. Holds nothing, an oar/staff (`holds` 1) or a spear (2).
  About 6.4 cm tall at scale 1; use 0.5-0.65 next to the Odyssey's sculptures.
- `beast`: four legs, neck, head, tail. `param` 0 a dog (ears down), 1 a sheep (woolly), 2 a
  horse (long legs and neck, mane, hanging tail).
- `bird`: a gull; flaps, glides, folds.
- Sculptures with moving parts: `head` (jaw, blink, turn, tilt), `ship` (oars rowing, sail
  billowing).

`ob.pose` holds 12 numbers (radians; limbs swing about x, positive is forward):
- person: hipL, kneeL, hipR, kneeR, shoulderL, elbowL, shoulderR, elbowR, lean, head turn, holds, bob
- beast: front hipL, kneeL, hipR, kneeR, back hipL, hockL, hipR, hockR, neck, tail, head turn, bob
- bird: flap, fold
- head: jaw 0..1, blink 0..1, turn, tilt; ship: oar phase, oar stroke 0..1, billow

## Gaits and acts (`figures.js`)
- `personPose(kind, phase)`: `stand` (breathing), `walk`, `run`, `push` (leaning into a load),
  `row`, `wave`, `cheer`, `point`, `brace`, `kneel`, `sit`.
- `beastPose(kind, phase)`: `stand`, `walk` (four-beat), `trot` (diagonal pairs), `run`
  (gallop), `sit`, `graze`, `wag`.
- `birdPose`: `fly`, `glide`, `fold`.
- `act(ctx, ob, kind, { rate })`: animate in place (blends from the current pose over 8 frames).
- `walk(ctx, ob, path, { gait, speed (cm a frame), holds, alt (birds), float, done })`: travel a
  path, turning to face the way it goes, footprints at each footfall (feet: long prints; paws and
  hooves: round), grains kicked up in the colour of the sand underfoot. `done` fires on arrival:
  chain the next act there. A new act or walk on the same figure replaces the running one.
- `rot` 0 faces +z (toward the camera); `walk` sets it for you.

Speeds that look right at scale 0.6: walk 0.05-0.08, push 0.2 (when the load sets the pace),
run 0.15-0.22, trot 0.05-0.09; gulls 0.2-0.3 at 9-12 cm up.

## Entrances and exits
A figure is sand: it rises out of the bed (`rise` 0 to 1 over 20-30 frames with a trickle) and
sinks back (`rise` to 0), or walks in and out of the tray. Never pop it in.

## The world moves too
- Sand sea: `sea({ sdf, bb, amount })` marks where the bed is sea; `look.swellAmp` (0.3 calm,
  0.5 sailing, 1.1 storm), `swellLen` (8-12 cm), `swellDir`; advance `swellPhase` every frame in a
  `live`. `R.swellAt(x, z)` gives the swell height there: float a ship on it (height, and pitch
  from the swell under bow and stern; see `ride` in the Odyssey example).
- Wind ripples drift (`ripPhase`), grains stream in the wind, dust kicks up under feet.
- Secondary motion sells life: blinking (a quick close every 3-4 s), breathing in `stand`, tails,
  heads that turn toward what matters, a jaw that moves when someone speaks.

## Direction
- Something alive in every shot. If a scene is a sculpture, give it a watcher, a flock, gulls,
  or a moving part.
- Reactions: guards point at the horse and cheer; they run from the fire; the flock bolts when
  the Cyclops roars; the old dog wags before it gets up.
- Keep at most 16 sculptures and figures at once (the shader's limit); remove what has left.
- A figure costs about as much as a small sculpture to render.

## Writing a new figure
Follow `sdPerson`: limbs as cones between joints placed with `swing(angle, length)`, joined with
`smin`; chunky (sand holds nothing thin under 2 mm at scale); the head with carved features. Add
a pose function for it in `figures.js`. Test it in a line-up (`examples/world/figtest.js`) from
the front and the side before using it.
