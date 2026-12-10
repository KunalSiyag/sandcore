---
description: Render stills of a sand story from its camera and extra views, then review them
argument-hint: <story> [frame]
---
Render stills of the story named in `$ARGUMENTS` in the current sand project.

1. `npx vite build`, then `node tools/shot3.mjs <story> out/<story> [views] --at <frame>` (omit
   `--at` to play to the end). Add two or three views that matter: the subject close, a
   three-quarter view, the whole tray.
2. Look at every image and check it against the sandcore skill's `references/review-loop.md`.
3. Report what passes and what fails, with the frame and a fix for each failure.
