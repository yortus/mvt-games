---
'v-snap': patch
---

A new install of v-snap works again. v-snap allowed any patch release of Playwright 1.65, but 1.65.1 moved to a new build of Chromium. So npm installed a browser that v-snap doesn't know, and every run stopped with "This machine is not the visual tests' reference environment".

v-snap now needs exactly Playwright 1.65.0, since any new version can bring a new browser. npm installs it for you. If your `package.json` lists `playwright` itself, set it to that version with `npm install --save-dev --save-exact playwright@1.65.0`. No reference image changes.
