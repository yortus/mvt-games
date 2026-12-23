---
'@mvtjs/pixi': patch
---

`keepReleasedTextTextures` releases the text textures it kept when the renderer's GPU context is restored, so texts draw again as they should, rather than as blanks or other texts' letters, after a phone takes the context from a page left in the background.
