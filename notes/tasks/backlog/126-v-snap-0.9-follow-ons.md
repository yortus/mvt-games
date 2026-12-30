# v-snap 0.9: Follow-Ons

| Field    | Value      |
| -------- | ---------- |
| Priority | medium     |
| Created  | 2026-12-30 |
| Updated  | 2026-12-30 |

## Description

v-snap 0.9.0 was released on 2026-12-30. It removed HTML support, gave each
renderer its own test function
([121](../../archive/121-v-snap-canvas-only.md)), and fixed new installs by
naming one exact version of Playwright. This task holds what was left to do
afterwards. The items don't depend on each other, except that the first two
could share a release.

Two follow-ups are tracked elsewhere: moving the standalone games to the new
API is in [119](./119-proprietary-games-follow-ons.md), and which arm64
runner CI should use is in [114](./114-v-snap-shader-compiler-loose-ends.md).

### For the next release

- **Move v-snap to Playwright 1.66.1.** This matters most to users. v-snap
  accepts only Playwright 1.65.0, so a project that uses v-snap can't move
  to a newer one. 1.66.1 was the latest on 2026-12-30, so check for a newer
  one first. The steps are in
  [v-snap's CONTRIBUTING](../../../packages/libraries/v-snap/CONTRIBUTING.md),
  under "To upgrade".

  The `playwright-releases` workflow tried 1.66.0 on 2026-12-14
  ([the run](https://github.com/yortus/mvt-games/actions/runs/49210785088)).
  Chromium went from 158 to 160. None of v-snap's own images changed,
  calibration images included, but 7 of the sites' visual tests failed, in
  2 files. That was before the HTML tests were removed, and nobody has
  checked whether those 7 were HTML tests. So run the sites' tests again
  before looking into them. If canvas images still differ, look at each one
  before updating its reference.

- **v-snap can't load a variable font in WOFF2.** Registering one with
  `vsnap({ fonts })` fails inside fontkit, with `Cannot read properties of
  undefined (reading 'tables')`. The same font converted to TTF works. Fix it,
  or say so as the config loads, with the advice to convert it. Found by
  [124](../../archive/124-v-snap-for-pixis-visual-tests.md), with Outfit.
  Moved here from [017](./017-misc-loose-ends.md).

### Outside the code

Each of these changes something on GitHub, so an agent should ask before
doing it.

- **Correct the awesome-vitest listing.**
  [porada/awesome-vitest](https://github.com/porada/awesome-vitest) still
  describes v-snap as "Snapshot canvas and HTML views in Chromium with
  controlled fonts and software rendering". It needs a pull request there
  that takes out HTML, such as "Snapshot Pixi, three.js and other canvas
  views in Chromium with controlled fonts and software rendering".

- **Close [issue #4](https://github.com/yortus/mvt-games/issues/4)**, "v-snap:
  Playwright 1.66 is out". Its steps are out of date: they set the version to
  `~1.66.0`, the kind of range that broke new installs of 0.8.1. The workflow
  now writes the exact version in its steps, and looks for an open issue by
  the full version in its title. So its next weekly run, on a Monday, should
  open a new issue for 1.66.1 beside #4, and try that version. Close #4 once
  it does, or once v-snap has moved.

## Acceptance Criteria

- [ ] A released v-snap needs Playwright 1.66.1 or later, as one exact
      version, and the visual tests pass on Windows, Linux and macOS
- [ ] v-snap loads a variable WOFF2 font, or says clearly that it can't
- [ ] awesome-vitest no longer says that v-snap tests HTML views, or a pull
      request there says so
- [ ] Issue #4 is closed

## Progress Log

- 2026-12-30: Created after the release of 0.9.0. Took in the variable WOFF2
  font item from 017.
