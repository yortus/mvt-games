---
'v-snap': patch
---

An element at the page's top left corner is now drawn hovered only if your test's `act` step hovers it. Chromium can start with its pointer at that corner, as it did on a Linux CI runner. So an element there, such as a button at `top: 0; left: 0`, matched its `:hover` rules on Linux and not on Windows, and its image differed between the two. v-snap now moves the pointer off the page before every HTML test. It used to do that only after a test whose `act` step could have moved it. Your reference images stay as they are, unless one was drawn on Linux with such an element hovered.
