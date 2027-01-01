---
'v-snap': patch
---

**A variable font in a WOFF2 or WOFF file now works in the `fonts` option.** v-snap read the file as the config loaded, but any text that the font drew failed with `Cannot read properties of undefined (reading 'tables')`, and you had to convert the font to TTF. Now you can register the file as it is, such as one from an `@fontsource-variable` package.

To unpack WOFF2, v-snap has a new dependency, `woff2-encoder`, which holds Google's own WOFF2 decoder. The test page loads it only if you register a variable WOFF2 font.
