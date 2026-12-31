---
"v-snap": patch
---

**A run no longer deletes the reference images of a test file that never ran.** If the test page didn't start, or crashed partway, v-snap took the references of the files it hadn't reached for unused ones, and deleted those that git tracks. Now it keeps the references of every file that didn't finish, and the summary says so. It also deletes nothing in a run with unhandled errors, and lists the references that seem unused instead.
