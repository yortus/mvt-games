---
'v-snap': minor
---

**`v-snap draw` can draw several files in one run.** Name them all, as in `npx v-snap draw src/hud/hud-view.test.tsx src/map/map-view.test.tsx`. The browser starts once for all of them, and each file still has sheets of its own. This also makes it quick to see a change to many views beside their reference images, with `--beside reference`.

**The end of the output now says what matters most.** It has a line for each pose or file that failed, with its error, then the images to open. So you still see them if you shorten the output, such as with `tail`.

**Output that goes to a file or another program doesn't have colour codes.** Vitest colours its errors on Windows even then. This applies to `v-snap upgrade-browser` too.
