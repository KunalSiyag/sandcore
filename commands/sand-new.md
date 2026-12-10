---
description: Start a sand-art project (sand world, bottle, painting or light table) from the sandcore template
argument-hint: <folder> [world|bottle|painting|table]
---
Create a sand-art project in the folder named in `$ARGUMENTS` (first word; default `sand-art`),
for the form named second (default `world`).

1. Load the `sandcore` skill and read its SKILL.md and the reference for the form.
2. Copy `${CLAUDE_PLUGIN_ROOT}/skills/sandcore/assets/templates/project/` to the folder, and copy
   `${CLAUDE_PLUGIN_ROOT}/skills/sandcore/assets/lib/sand`, `.../lib/dune` and `.../lib/bottle`
   into its `src/`.
3. Run `npm i` and `npx vite build` there. Then render the starter story with
   `node tools/shot3.mjs first out/first` (for a bottle story, `bottle`) and look at the image.
4. Tell the user where the project is, how to preview it (`npx vite`), and ask what the piece is
   about if they have not said.
