---
"v-snap": patch
---

**`v-snap draw --beside last` now reports the whole area that changed.** It counted every pixel that changed, but gave an area that left out those that changed by only a level or two. So it could say that 5 pixels changed, in an area of 1.
