# Sand materials: types, mixes, wet sand, stones, colour

Real sand is never one flat colour. It is a mix of grains of different minerals, sizes and
colours; it is wet in some places and dry in others; it holds pebbles and shell bits. A bed or a
sculpture that is one tint everywhere reads as CG. The engine draws every grain its own colour,
picked from the sand's mix at the grain's centre, so a boundary between two sands runs between
grains, never through them.

## Sand types (`assets/lib/dune/sands.js`)
Each type lists up to six grain kinds with their share, a grain size (mm) and a sparkle.
- Natural: `beach` (quartz and feldspar, a few dark and pink grains, 0.3 mm), `desert` (iron-red,
  fine), `coral` (cream-white, coarse), `volcanic` (black with olive and grey grains, sparkly),
  `silica` (white quartz).
- Dyed craft sand (for bottles and paintings): `red`, `orange`, `yellow`, `green`, `turquoise`,
  `blue`, `navy`, `purple`, `pink`, `black`, `white`, and `swept` (a swept mandala: grains of
  every colour mixed).
- Add a type: one entry in `SANDS`. Colours are sRGB 0..1; shares need not add to 1.

## Saying which sand goes where
Anywhere an op or a sculpture takes `sand`, give:
- a name: `'desert'`;
- a mix of two: `{ a: 'beach', b: 'volcanic', mix: 0.15 }` (15% of the grains are volcanic):
  a dark-flecked shore, a sand that has been walked through;
- for sculptures only, layers: `{ a: 'desert', b: 'coral', layers: 0.7 }` (bands 0.7 cm thick,
  wavy), as in a layered sand castle or a sculpture cut from strata.

Bed ops: `level`, `pile`, `mound` take `sand` (and `wet`). Sculptures: `ctx.add({ ..., sand, wet })`.

## Wet sand
`wet` 0..1 per texel of the bed (`wet({ sdf, bb, amount, soft })` op; `level` and `mound` take
`wet`) and per sculpture. Wet sand is darker and richer, its grains read less (water fills the
gaps), it has a sheen that follows the key light; above 0.85 the bed holds a film of water that
mirrors the sky. Sculptures are packed wet sand: give them `wet` 0.2-0.5. Dry sculptures (`wet`
under 0.6) show drying cracks; very dry ones crack more. The shore of a sea, the sand round a
sculpture just built, a patch where a wave ran up: make them wet.

## Pebbles and shells
`scatter({ bb, pebbles, shells, patch, edge })` sets densities 0..1, patchy, fading at the box's
edges. Pebbles are half-buried, real geometry (they cast shadows), in grey, brown, black, white
quartz and red jasper, a little glossy. Shell bits are ribbed fans in white, pink and cream.
Use 0.1-0.3 for a beach; more reads as gravel.

## What the shader adds on its own
- Grains with dark crevices where a grain is bigger than about four pixels; a speckle drawn from
  the same mix where it is smaller; the mean colour beyond.
- Packed sculpted sand reads calmer than loose sand (fines fill the gaps).
- Loose sand dusting the tops of sculptures; scraper strokes on their sides; lift lines.
- Heavy dark grains settled in the troughs of wind ripples.
- Sparkle per sand type (volcanic and silica glint, desert does not).

## Coloured lines and fills on the bed
`trickleLine({ pts, sand, width, height })`: a fine raised line of one colour trickled from a
cone, the fringe scattered grain by grain. `fill({ sdf, bb, sand, height, soft })`: a region
flooded with one colour and smoothed. These make sand paintings (read `painting.md`).

## Checks
- Close up, can you see single grains of several colours? From afar, is the colour the mix's mean
  without blotches?
- Do two sands meet grain by grain?
- Is the wet sand darker, not paler? (Too much sky reflection makes it look washed.)
