---
'v-snap': patch
---

**The sheets from `npx v-snap upgrade-browser` now mark the pixels that changed.** A new browser often changes only a few pixels, by so little that before and after look the same. So beside them, a third picture shows the image dimmed, with each changed pixel in red, or in dark yellow if it changed by too little to fail a test.
