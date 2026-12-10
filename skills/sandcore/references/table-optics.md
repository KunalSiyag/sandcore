# Optics: light through sand

The table is a light box under frosted glass. What the camera sees is the box's light after it
has crossed the sand, plus a little light from the room above.

## The model in `render.js`

- **Transmission** per channel, Beer-Lambert: `T = exp(-K * h)`, with K = (2.0, 3.3, 5.6) per mm.
  Blue dies first, so thin sand is amber and thick sand goes brown then black. Never tint sand
  with a colour ramp; the ramp must come out of K.
- **Two regimes**. Under about one grain layer (n = h / 0.26 mm < 1.2) the light passes through
  single grains: coverage `1 - exp(-1.3 n)`, each grain a translucent bead (clear centre, dark
  rim). Above 3.6 layers the sand acts as a slab. The two blend between.
- **Grains** are Voronoi cells, rotated and stretched, at about 0.25-0.4 mm. A per-texel random
  map (`G`) seeds them; ops re-roll it only where sand moved, so grains stay still elsewhere.
  Mix in dark mineral grains (K x3) and clear quartz (K x0.5).
- **Light box**: a soft falloff to the corners, optional gel and second gel with a radius.
- **Room light**: weak top light gives ridges a faint relief, and quartz glints.
- **Post**: bloom only on values above 1.1 (strength 0.2-0.25), filmic shoulder, vignette 0.38,
  sensor noise.

## Calibration targets (the test plate, `test.js`)

| Thing | Must read as |
|---|---|
| Cleared glass | warm cream-white, never pure #fff over large areas |
| 0.2-0.4 mm | light amber haze, single grains visible up close |
| 1 mm | mid amber-brown |
| 2.5 mm+ | dark chocolate to near black |
| Finger line edge | crisp, with dark grain ridges and strays on the glass |
| Sweep | streaks along the stroke, a dark bank where it stops |

## Failure modes seen while building

- Everything glows: the bloom threshold was too low. Keep it at 1.1 or higher.
- Sand looks like gel or honey: K is too low, or grains have no dark rim.
- Mosaic look: the grain cells were too big or all the same shape. Rotate and stretch them.
- Fronts look like scattered blotches: too much noise in the front. Keep the jitter to a few
  percent of the stroke length.
- Old scenes ghosting through new ones: the morph only swept. Level the table.
