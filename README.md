# sandcore

**Sand art in code that reads as real.** An agent skill, a Claude Code plugin and a project starter
for animated sand art: a living 3D sand world, sand in a bottle, sand painting and light-table
animation. Everything is drawn by the GPU from code; there are no textures or models to download.

![The Cyclops in sand: his sheep graze while Odysseus's men creep up](media/hero.jpg)

| | |
|---|---|
| ![Greeks push the horse to Troy while the guards cheer](media/horse.jpg) | ![The galley rows over a rolling sand sea](media/voyage.jpg) |
| ![At Ithaca the old dog Argos goes to Odysseus while Penelope waves](media/reunion.jpg) | ![A desert night built in a bottle from poured layers](media/bottle.jpg) |
| ![A mandala laid in coloured sand](media/mandala.jpg) | ![The mandala swept into a cone at its centre](media/mandala-swept.jpg) |

The films (the 91-second Odyssey, the bottle, the mandala and the beach) are on the
[releases page](https://github.com/KunalSiyag/sandcore/releases).

## What it makes

- **Sand world** (the default): a miniature world in a sand tray, filmed through a macro lens.
  Sculptures of packed sand rise out of the bed and crumble back. Sand people, dogs, sheep, horses
  and gulls walk, run, row and react, and leave footprints and dust. The sand sea rolls.
- **Sand in a bottle**: coloured layers poured into glass, with hills, poked spikes and drawn
  shapes, seen through refracting glass.
- **Sand painting**: coloured lines and fills trickled onto a board, such as a mandala and its sweep.
- **Light table**: hand-drawn sand animation on backlit glass.

Sand is not one colour. There are 17 sands, each a mix of grains of different colours, sizes and
sparkle: beach, desert, coral, volcanic black and white silica, and twelve dyed sands for bottles
and painting. Sands can be mixed. Sand can be wet or dry, with pebbles and shells, ripples, drying cracks and tool marks.

## Install

**Claude Code plugin** (the skill, four commands and a reviewer agent):

```
/plugin marketplace add KunalSiyag/sandcore
/plugin install sandcore@sandcore
```

**The skill alone, for any agent that reads skills**:

```
npx github:KunalSiyag/sandcore skill                     # into ~/.claude/skills/sandcore
npx github:KunalSiyag/sandcore skill --project           # into ./.claude/skills/sandcore
npx github:KunalSiyag/sandcore skill --dir <skills dir>  # anywhere else
```

**A project to work in by hand**:

```
npx github:KunalSiyag/sandcore init my-film --examples
cd my-film && npm install && npm run dev
```

## Use

Ask your agent for sand art ("a sand-art film of a lighthouse in a storm", "a bottle with a
mountain sunset") and the skill loads. In Claude Code:

- `/sand-new <folder> [world|bottle|painting|table]` starts a project.
- `/sand-still <story> [frame]` renders stills and reviews them.
- `/sand-film <story>` renders a film with sand sound.
- `/sand-review <path>` has the `sand-reviewer` agent judge renders against real sand.

A story is a short script of hand actions (pour, smooth, carve, trickle, sweep) and life (walk,
trot, fly, row, talk), played frame by frame. The finished examples, including the whole Odyssey,
are in `skills/sandcore/assets/examples/`.

## Needs

Node 18 or later, and Chrome or Chromium with a GPU to capture frames (headless; set
`CHROME_PATH` if it is not found). For films: ffmpeg, and Python 3 with numpy for the sand sound.

## How it works

Three.js draws a ray-marched height field of sand. Each texel stores its height, the sands it is
made of, how wet and packed it is, and its pebbles and shells. Sculptures, people and animals are
signed distance fields made of the same grains, each with a 12-number pose. The camera sees single
grains up close and fades them by pixel size, so there is no shimmer. The bottle is a separate
renderer with layered surfaces behind refracting glass. `skills/sandcore/references/` explains
each part.

## Licence

MIT. Built by Claude.
