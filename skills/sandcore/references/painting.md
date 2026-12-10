# Sand painting: mandalas, rangoli, coloured sand on a board

Coloured sand laid on a flat board line by line: a fine stream from a cone or a funnel for
lines, poured and smoothed for fills, built from the centre out. Then, for a mandala, swept to
the middle.

## Tools (`terrain.js`)
- A board: `level({ bb, height, sand: 'black' | 'navy' | 'white', packed: 1 })`.
- `trickleLine({ pts, sand, width 0.18-0.35, height 0.1 })`: a line; draws along `pts` as it
  plays, so a circle traces round.
- `fill({ sdf, bb, sand, height 0.1-0.12, soft })`: a ring, a petal, a field. `sdf` is positive
  inside.
- Shapes as distance functions in polar coordinates round the centre: rings (`min(r - r0, r1 - r)`),
  petals (`w * sin(PI t)^0.7 - |angle offset| * r`), gates (a square with a step out at each side).
- The sweep: wedge strokes from the rim to the centre setting the `swept` sand mixed with what was
  there, then a heap of `swept` in the middle (`mound` plus `pile`).

## Look
Dyed sand is vivid but grainy: up close each line shows single grains and a scattered fringe;
fills are slightly raised with soft edges. Use a dark board for contrast. Film from above at 30-40
degrees, then low and close for detail. A kneeling figure at the edge working (`kneel` with the
arms moving) gives it life.

## Example
`examples/world/mandala.js`: built ring by ring by a kneeling figure, then swept. About 40 s.
