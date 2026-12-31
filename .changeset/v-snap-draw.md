---
"v-snap": minor
---

**`npx v-snap draw <file>` shows you what your views look like, without a test.** It draws every view that a visual test file poses, and saves the pictures side by side on a labelled sheet. It never tests them, or writes reference images. It's for looking at a view while you work on it, and it suits AI agents especially.

- Draw a visual test file that you have already, or a throwaway file in `.vsnap/`, which git ignores.
- `-t` chooses the pictures by name, `--crop` shows a part of each one, and `--zoom` enlarges them.
- `--beside last` shows each picture beside the one from before your latest change, and names the pictures that didn't change. `--beside reference` shows the tests' reference images, and `--keep <name>` keeps a set of pictures to compare with later.
- `pixiFilmstrip`, `threeFilmstrip` and `canvasFilmstrip` draw an animation, or a stretch of play, as still frames on a sheet, at regular times or at moments that the pose chooses. A log of what changed on every tick shows what happens between the frames, such as a flicker.
- What a pose writes with `console.log` is printed under its picture's name.

See [Looking at Views](https://github.com/yortus/mvt-games/blob/main/packages/libraries/v-snap/docs/looking-at-views.md).
