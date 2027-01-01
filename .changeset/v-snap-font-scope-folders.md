---
'v-snap': patch
---

**The `fonts` option can use a font from an npm package with a scope**, such as `node_modules/@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2`. The `@` in the folder's name made the test page ask for the wrong file, so the run failed with `v-snap couldn't load the font file for ...`, and a 404.
