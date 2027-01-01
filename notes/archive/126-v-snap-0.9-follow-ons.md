# v-snap 0.9: Follow-Ons

| Field    | Value      |
| -------- | ---------- |
| Priority | medium     |
| Created  | 2026-12-30 |
| Updated  | 2027-01-01 |

## Description

v-snap 0.9.0 was released on 2026-12-30. It removed HTML support, gave each
renderer its own test function
([121](./121-v-snap-canvas-only.md)), and fixed new installs by
naming one exact version of Playwright. This task holds what was left to do
afterwards. The items don't depend on each other, except that the first two
could share a release.

One follow-up is tracked elsewhere: which arm64 runner CI should use is in
[114](../tasks/backlog/114-v-snap-shader-compiler-loose-ends.md).

### For the next release

- **Move v-snap to Playwright 1.66.1.** Settled by
  [128](./128-v-snap-upgrade-browser.md), in v-snap 0.11.0. It works
  with any Playwright from 1.65, below 2, and a project chooses its browser
  separately. What follows is from before that. This matters most to users.
  v-snap accepts only Playwright 1.65.0, so a project that uses v-snap can't move
  to a newer one. 1.66.1 was the latest on 2026-12-30, so check for a newer
  one first. The steps are in
  [v-snap's CONTRIBUTING](../../packages/libraries/v-snap/CONTRIBUTING.md),
  under "To upgrade".

  The `playwright-releases` workflow tried 1.66.0 on 2026-12-14
  ([the run](https://github.com/yortus/mvt-games/actions/runs/49210785088)).
  Chromium went from 158 to 160. None of v-snap's own images changed,
  calibration images included, but 7 of the sites' visual tests failed, in
  2 files. That was before the HTML tests were removed, and nobody has
  checked whether those 7 were HTML tests. So run the sites' tests again
  before looking into them. If canvas images still differ, look at each one
  before updating its reference.

- **Accept every version of Playwright that draws the same images.** Replaced by
  128 too, so don't start it. The trial below is still a useful record. Today,
  each new version means a v-snap release that drops the one before. Instead,
  v-snap would list the versions that it has tested, such as
  `1.65.1 || 1.65.2 || 1.66.0 || 1.66.1`. In an npm trial, a project could
  then install any version on the list, and npm still refused the others.
  An open range would let in untested browsers, as 0.8.1 did.

  A trial on 2026-12-31 compared 510 images (the sites', v-snap's own and a
  standalone game's) on Windows, against references that match 1.65.0:

  | Playwright | Chrome | Calibration images | All images |
  | --- | --- | --- | --- |
  | 1.62.1, 1.63.0, 1.64.1, 1.65.0 | 151 to 158 | identical | identical |
  | 1.65.2, 1.66.0, 1.66.1 | 159 to 161 | identical | 9 differ |

  The 9 are all of the Penrose tiling, by 1 to 5 pixels each, and the three
  newer versions draw them alike. So the calibration images can't decide this
  alone. Some straight-edged shapes that cross the edge of a 2D canvas
  changed. The rule would be:

  - Add a version to the list, in a patch release, only if every calibration,
    v-snap and site image is identical on Windows, macOS and Linux. An image
    within the tolerance isn't enough, since small changes could add up.
  - Otherwise, start a new list in a minor release, and add a calibration
    image for what changed. By this rule, moving to 1.66.1 drops 1.65.0.

  It also needs a list of browsers in the environment's fingerprint, a test
  of the oldest and newest versions on the list before each release, the
  Chrome build recorded in each reference, and changes to the
  `playwright-releases` workflow and the docs. The docs should ask for a
  committed lockfile, so that a team shares one version.

- **v-snap can't load a variable font in WOFF2.** Registering one with
  `vsnap({ fonts })` fails inside fontkit, with `Cannot read properties of
  undefined (reading 'tables')`. The same font converted to TTF works. Fix it,
  or say so as the config loads, with the advice to convert it. Found by
  [124](./124-v-snap-for-pixis-visual-tests.md), with Outfit.
  Moved here from [017](../tasks/backlog/017-misc-loose-ends.md).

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

- [x] A released v-snap works with Playwright 1.66.1, and the visual tests
      pass on Windows, Linux and macOS (done by 128, which accepts a range of
      versions rather than one)
- [x] v-snap loads a variable WOFF2 font, or says clearly that it can't
- [x] awesome-vitest no longer says that v-snap tests HTML views, or a pull
      request there says so
- [x] Issue #4 is closed

## Progress Log

- 2026-12-30: Created after the release of 0.9.0. Took in the variable WOFF2
  font item from 017.
- 2026-12-31: Added the list of accepted Playwright versions, with the trial
  behind it. The trial also settles the question about the 7 failed images: 6
  of them still fail as canvas tests, and 3 more do.
- 2027-01-01: 128 settled the first two items, and was released in 0.11.0. So
  issue #4 is closed, with a comment that says so.
- 2027-01-01: v-snap now loads variable WOFF2 fonts, and variable WOFF fonts,
  which failed too. fontkit can't set a packed font to a weight, so the test
  page unpacks it first, with a new dependency, `woff2-encoder`, for WOFF2.
  A trial with Outfit found that a font in an npm scope's folder, such as
  `@fontsource-variable`, got a 404. That's fixed too.
- 2027-01-01: Opened a pull request that corrects the awesome-vitest listing,
  [porada/awesome-vitest#93](https://github.com/porada/awesome-vitest/pull/93).
  That was the last item.
- 2027-01-01: Released the font fixes in v-snap 0.11.2, and archived this.
