---
name: sandcore
description: Use when making sand art in code - a living miniature 3D world of sculpted sand in a sand tray (sculptures and jointed sand figures, people, animals and birds that walk, run and react, footprints, a rolling sand sea, sand types and colour mixes, wet sand, pebbles and shells, pours, wind, a macro lens), sand art in a bottle (coloured layers, poured hills, stick-drawn spikes, glass), coloured sand paintings and mandalas, or sand animation on a backlit light table. Use for Three.js / WebGL films, loops, stills or interactive pieces whose brief says sand art, sand sculpture, sandcastle, sand tray, sand bottle, sand painting, mandala, rangoli or sand animation, and for reviewing such work against the look.
---

# sandcore

A method and four forms of sand art that read as real: a frame should pass as a photograph of
real sand and the people who make it. Sand texture painted on CG shapes fails the bar, and so
does a world where nothing is alive.

## Four forms
1. **Sand world** (default; `assets/lib/dune/`): a sand tray on a table filmed with a macro lens.
   Packed-sand sculptures rise out of the bed and crumble back into it; sand figures (people,
   dogs, sheep, horses, gulls) walk, run, row, wave and react, leaving footprints; the sand sea
   rolls; the wind levels the bed between scenes. Read `references/world.md`,
   `references/life.md`, `references/materials.md`, `references/sculpting.md`.
2. **Sand in a bottle** (`assets/lib/bottle/`): coloured layers poured into a glass bottle, hills
   heaped against the glass, a stick drawing spikes down it. Read `references/bottle.md`.
3. **Sand painting** (on the sand-world stage): coloured lines and fills laid on a board, a
   mandala built ring by ring and swept away. Read `references/painting.md`.
4. **Light table** (`assets/lib/sand/`, `?mode=table`): sand animation drawn by hand on backlit
   glass. Read `references/table-craft.md`, `table-optics.md`, `table-engine.md`.

## What must be true at once (sand world)
1. **Sand is one material in three states.** Loose dry sand slumps to the angle of repose;
   packed sand holds walls, shows lift lines, scraper strokes and drying cracks; moving sand is
   grains in the air, streams and trickles.
2. **Sand is never one colour.** Every grain has its own colour from the sand's mix; sands meet
   grain by grain; wet sand is darker with a sheen; pebbles and shell bits lie in a beach; dark
   heavy grains settle in ripple troughs. Choose sands per place (beach, desert, coral, volcanic,
   dyed) and per sculpture.
3. **Grains at every scale they can be seen,** faded by pixel footprint so nothing aliases.
4. **Raking light and real shadow,** a light per scene (day, fire, cave, storm, dusk).
5. **A macro lens:** fov 28-40, camera 10-60 cm away, shallow depth of field, vignette, grain.
6. **Life in every shot.** Figures and animals that move with weight and react to what happens;
   blinking, breathing, tails; the sea rolls, gulls cross, dust kicks up under feet.
7. **Sand mechanics, not magic.** Everything appears and goes the way sand does: rising out of
   the bed with sand running off it, crumbling into a pile, levelled by wind, poured, carved,
   pressed by feet. Never fade, never cut, never pop.

## Start here
1. Copy `assets/templates/project/`, put `assets/lib/{sand,dune,bottle}` in its `src/`,
   `npm i`, `npx vite build` (or use the `/sand-new` command).
2. Write a story in `src/story3d/<name>.js`, register it in `src/main.js`. Read the examples:
   `assets/examples/world/odyssey.js` (a 100-second living film), `life.js` (a beach scene),
   `materials.js`, `mandala.js`, `figtest.js`; `assets/examples/bottle/landscape.js`.
3. Stills: `node tools/shot3.mjs <story> out/x [views] [--at frame]`. Film:
   `node tools/film.mjs <story> out/frames`, sound: `python3 tools/foley.py out/frames out/sand.wav`.
4. Review with `references/review-loop.md` before showing anyone (or `/sand-review`).

## Files
- `references/world.md`: the sand-world engine: tray, bed ops, sculptures, story context, light,
  camera, particles, cost.
- `references/life.md`: figures, poses, gaits, walking with footprints, the sand sea, direction.
- `references/materials.md`: sand types and mixes, wet sand, pebbles and shells, coloured lines.
- `references/sculpting.md`: writing a sculpture or figure as a distance function.
- `references/bottle.md`, `references/painting.md`, `references/table-*.md`: the other forms.
- `references/review-loop.md`: checks for every render.
- `assets/lib/`: the engines. `assets/templates/project/`: a Vite project with every form, capture
  tools and sound. `assets/examples/`: finished stories.
