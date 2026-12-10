---
description: Render a sand story as a film with sand sound (frames, foley, mp4 and a social cut)
argument-hint: <story> [out folder]
---
Film the story named in `$ARGUMENTS` in the current sand project.

1. Preview first: `node tools/film.mjs <story> out/preview --every 20`, make a contact sheet
   (`ffmpeg -i out/preview/f%05d.jpg -vf "scale=384:-1,tile=8x8" -frames:v 1 out/preview-sheet.jpg`),
   look at it and fix what fails the review loop before the full render.
2. Full: `node tools/film.mjs <story> out/frames` (24 fps; it can take an hour), then
   `python3 tools/foley.py out/frames out/sand.wav 24`.
3. Encode: `ffmpeg -framerate 24 -i out/frames/f%05d.jpg -i out/sand.wav -c:v libx264 -crf 22
   -pix_fmt yuv420p -c:a aac -b:a 192k -shortest out/<story>.mp4`, and a smaller copy at about
   9 Mbps for social sites.
4. Report the files, the length, and anything in the review you could not fix.
