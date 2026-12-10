# Craft: how sand animation is performed

## The performer's tools, and the op for each

| Gesture | What it leaves | Op |
|---|---|---|
| Fingertip drawn through sand | a clear line, grain ridges on both sides, a heap at the end | `finger` / `lineOp` |
| Fingernail or stick | a hairline (r 0.04-0.06 cm), `clean` 0.7-0.85 so it stays grainy | `finger` with small `r` |
| Side of the hand / palm | a wide streaky haze, a bank where the hand stopped | `sweep` / `sweepOp` (`side` -1, 0, 1) |
| Fist pour | a soft dark line, scattered grains | `pour` / `pourOp` |
| Flat palm pushing sand across | a front that arrives and covers | `spread` (adds up to a thickness) |
| Palm levelling the glass | the whole table reset to a new tone | `level` |
| Several fingers working an area clean | a lit shape with a banked rim | `wipe` / `clearShape` |
| Pinch | grains dropped one by one | `sprinkle` |
| Pat | soft edges | `soften` |

## Staging a story

- **Silhouette first.** Sand reads as light and dark masses. Design every scene as a cut-paper
  silhouette against light (ground, figure, sky), then add finger lines for detail. Faces are
  the exception: performers clear a pale face out of dark sand and draw features in it.
- **One idea per scene, 6-12 s each.** Draw the large masses in 1-2 s, details at hand speed
  (`finger` about 1-2 poses per cm), then rest 1-1.5 s (`wait`) so the image can be read.
- **Order like a hand.** Ground before the figure, figure before details, light last (the sun or
  a window cleared at the end is a strong beat).
- **Keep detail big.** Lines under 0.05 cm vanish at full view. Push the camera in (`ctx.view`)
  for faces and small craft; pull out for the morph.

## Morphs that work

- **Level and redraw** (the workhorse): one visible palm sweep across the old image, then
  `level` the table to the new base (`scene()` in the example: ground thick, sky thin). The
  front moving across reads as the hand.
- **Sweep into shape**: palm sweeps along a wave path become the sea; a spiral sweep becomes a
  whirlpool; the same spiral reversed opens it into the next scene.
- **Cover and clear**: level the whole table dark, then `wipe` a shape out of it (a face, a moon,
  a window). The darkness of the last scene becomes the frame of the next.
- **Reuse the line**: the horizon of one scene is the ground of the next; keep it where it is.

Avoid: crossfades; a mark appearing whole; scenes that start from a clean table (except the
first); pure white or pure black areas larger than a third of the frame for long.

## Light

Gels under the glass are part of the performance: warm amber for fire and sunset, cold blue for
storm and sea, white for day. Change them over 1.5-2.5 s (`ctx.look(..., frames)`). A
`ctx.flash()` sells lightning or a blow. Keep one scene in plain white light so the warm ones read.
