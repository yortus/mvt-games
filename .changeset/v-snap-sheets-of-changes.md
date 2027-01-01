---
'v-snap': minor
---

**A test run now shows you every image that it changed.** When images fail because they changed, or `-u` updates them, the run lays them out on a sheet. Each has its reference, its new image, and the changed pixels marked. A small change is enlarged. The output ends with a list of the changes, and the paths of the sheets to open. They are in `.vitest/vsnap/`, so a CI job that uploads that folder uploads them too. A run without changes deletes the last run's sheets.

**Sheets are quicker to make.** `v-snap draw` and `v-snap upgrade-browser` save theirs the same way, and their files are a little larger.
