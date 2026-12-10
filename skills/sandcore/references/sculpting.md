# Sculpting in sand (distance functions that read as packed sand)

Local space: origin on the sand at the sculpture's foot, y up, the front facing -z (the shader
mirrors z, so the front faces the camera). Centimetres. Return the distance; set `mat`:
1 carved stone blocks, 2 planks, 3 smooth packed sand, 4 wood (not sand).

## What makes it read as sand sculpture
- **Chunky forms.** Sand cannot hold thin parts: nothing under 2 mm thick, nothing long and
  unsupported. Legs and masts are fat; sails are slabs. Thin parts read as plastic.
- **Built up from primitives with soft joins.** `smin` with radius 0.3-1.7 cm between parts,
  as a sculptor's hands blend them; `smax` to carve.
- **Carved detail, not modelled detail.** Eyes, doors, slits, brick lines, mouths are cut in:
  subtract shapes, or use the material patterns (blocks, planks) for fine lines.
- **Readable from the camera.** Check the silhouette and the main features at the shot's distance.
  For a face: eye at 55% of the height, nose starting below the eye (a nose that touches the
  socket makes a keyhole), lips well above the bed, cheekbones, a brow that blends into the
  forehead (a separate bar reads as a hat brim).
- **The engine adds the sand**: crumbly edge noise on every sculpture, pits and lumps, grains,
  lift lines. Do not add your own surface noise unless it is a form (hair, foliage, curls).

## Workflow
Make a one-object test story (see `examples/world/headtest.js`), render it from the film's
camera and from a three-quarter view with `shot3.mjs`, and iterate on the function until the
form reads. Then place it in the story.

## Jointed figures
A figure is a sculpture whose parts are placed by the pose each frame (`sdPerson`, `sdBeast`,
`sdBird`): joint positions from `swing(angle, length)`, limbs as tapered cones, `smin` joins of
0.06-0.25 cm. Keep proportions human or animal (a person: legs 45% of the height, head a ninth)
and keep it chunky. Carve the face's features small and simple; at film distance the silhouette
and the gait carry it. Check every pose from the side, where gaits read.
