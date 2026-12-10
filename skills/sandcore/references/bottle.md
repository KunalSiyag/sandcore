# Sand art in a bottle (`assets/lib/bottle/`)

The craft: coloured sand poured into a clear bottle layer on layer through a funnel; pouring
against one side of the glass heaps it into hills; a thin stick pushed down the inside of the
glass drags the upper colours down into spikes, which make scrub, trees, birds, feathers and
flames. The picture is only on the glass.

## The model (`model.js`)
The bottle keeps every layer's upper surface as a height at each angle round the glass (1024
angles) and a height at the middle. The wall pattern is rebuilt into a texture (angle across,
height up, which sand is there). Angle PI/2 faces the camera; larger angles are to its left. A
point `cm` to the right of the front centre is at angle `PI/2 - cm / 4` (the body radius is 4).

Ops (played by the same player as the sand world; register the story with `story.world = 'bottle'`):
- `pour({ sand, thick, at, peak, spread, wobble, poses })`: a layer `thick` cm on average. With
  `at` (an angle) the sand heaps there, `peak` cm higher, `spread` radians wide: hills, dunes, a
  sun. Poured sand fills the hollows under it first, as real sand does.
- `poke({ angle, depth, width, slant, poses })`: the stick pushed down the glass `depth` cm
  below the sand's top: every boundary above its tip is dragged down into a spike `width` cm
  wide; the top layer flows in behind the stick. `slant` curves the stroke.
- `lift()`: take the stick out.

## Recipes
- Ground: a dark level layer (`volcanic`, 0.8-1 cm).
- Hills: two or three pours `at` different angles with peaks 1.5-2.2 cm, colours close in tone.
- Scrub or forest: pour green, then the sky colour on top, then poke 5-8 times 0.8-1.3 cm deep:
  the sky colour drags down between green peaks.
- Sun: a narrow yellow heap (`spread` 0.45, `peak` 1.6) then orange around it.
- Birds: a thin white band heaped slightly, blue over it, then pairs of shallow slanted pokes.
- Sky: several level layers darkening upward (turquoise, blue, navy, purple, navy): the dyed
  sands' white grains read as stars.

## The renderer (`render.js`)
Glass with Fresnel reflection of a studio (a soft window and a strip light), refraction through
the wall, a tint where the glass is seen edge-on, the sand pressed to the glass grain by grain,
the sand's top seen through the empty upper bottle, the far wall's sand seen through, the stick,
a wooden table with the bottle's soft shadow. Same lens chain as the sand world. About 0.07 s a
frame.

## Example
`examples/bottle/landscape.js`: a desert at night in a bottle, about 22 s.
