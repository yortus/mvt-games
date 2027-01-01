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

### The museum's images on Apple silicon

**Fixed on 2027-01-01.** All 31 images pass on `macos-latest`, in
[this run](https://github.com/yortus/mvt-games/actions/runs/53089553511). All 21
artworks below that use the formula now use a hash made from whole numbers,
`HASH_SHADER`, in
[hash-shader.ts](../../packages/sites/museum/src/artworks/shared/hash-shader.ts).
`pinwheel` had another cause. With five answers, its edges are so fine that
rounding decides the colour of over a hundred pixels. Its tests now use three
answers and a small twist. The nine artworks that use the formula and pass are
as they were. The rest of this section is the evidence that the change is based
on.

31 of the museum's visual tests, of 22 artworks, fail on `macos-latest`. They
pass on Ubuntu and Windows. The references were drawn with the Subzero shader
compiler, and Macs with Apple silicon draw with LLVM
([Two Shader Compilers](../../packages/libraries/v-snap/docs/how-it-works.md#two-shader-compilers)).
A push usually runs Ubuntu alone, so the failures show only when v-snap or
Playwright changes, or in the weekly and manual runs. Once the museum is in
`main`, the weekly run will fail.

**The evidence.** In
[the run of 2027-01-01](https://github.com/yortus/mvt-games/actions/runs/53064503627)
(commit `94e454e9`), the artifact `visual-macos-latest` holds the actual and
diff images. GitHub deletes it on 2027-04-01. To download it:

```
gh run download 53064503627 -n visual-macos-latest -D <an empty folder>
```

29 of the 31 images failed by the same amounts in
[an earlier run](https://github.com/yortus/mvt-games/actions/runs/52894851078).
The other two are of `beam`, which was added after it. So the differences are
repeatable. In the diffs, red pixels fail, and orange ones are those that one
sample crossing an edge could explain.

**The likely cause, which hasn't been tested.** 21 of the 22 artworks make
their random numbers in a shader with this formula, or a close variant of it:

```glsl
fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453)
```

The two shader compilers can round the last bits of `sin` differently.
Multiplying by 43758 and keeping only the fraction makes that difference far
bigger, so a cell can get quite another random number. The diffs look like
that:

- In `block-portrait`, whole tiles differ, while the tiles beside them match.
- In `dots`, separate dots differ all over the picture.
- In `drips`, the squares of the canvas's weave differ, and hardly any of the
  paint does.
- In `ink-wash`, whole areas of the mountains differ, 28,135 pixels in all. It
  is the worst.

The formula is copied into most of the artworks' own views. `brushwork`,
`drips` and `landscape` get it from
[create-strokes-picture.ts](../../packages/sites/museum/src/artworks/shared/create-strokes-picture.ts)
or [create-canvas-picture.ts](../../packages/sites/museum/src/artworks/shared/create-canvas-picture.ts).

Two things don't settle it. Nine artworks use the formula and pass: `cloth`,
`fern`, `fireworks`, `flock`, `frost`, `jellyfish`, `plate`, `stretched-eye`
and `tracks`. And `pinwheel` fails without it, by one pixel in each of two
images, which probably has another cause.

**What to try first.** The museum already has a `hash` that uses only whole
numbers, which both shader compilers must work out alike, in
[noise-shader.ts](../../packages/sites/museum/src/artworks/shared/noise-shader.ts).
The four artworks that use it, `city`, `ocean`, `planet` and `valley`, all
pass.

1. Change `block-portrait` alone to use `hash`, update its reference, and run
   its test on an arm64 machine. An x64 machine can't show whether it worked.
   `ubuntu-24.04-arm` draws the same images as `macos-latest`
   ([114](../tasks/backlog/114-v-snap-shader-compiler-loose-ends.md)). A trial in CI needs a
   push, so ask first.
2. If that fixes it, change the other artworks, starting with the two shared
   files. `hash` takes an `ivec2`, so check each place that passes fractions
   or negative numbers.
3. Look at what still fails, including `pinwheel`, one at a time.

A new formula gives new random numbers, so each artwork will look a little
different: other tiles turned, other grain in the paper. Show the user the
pictures before and after, and update a reference only once they approve.

Don't widen v-snap's tolerance to make these pass, since these are real
differences in what was drawn. Skipping a test on LLVM, with
`pixiTest.skipIf(shaderCompiler === 'llvm')`, is the last resort.

The same run also had a timeout in `museum-view.test.tsx`, "in the atrium".
That is a separate problem, and those tests now have a limit of 120 s.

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
- [x] The museum's visual tests pass on `macos-latest`

## Progress Log

- 2026-12-30: Created after the release of 0.9.0. Took in the variable WOFF2
  font item from 017.
- 2026-12-31: Added the list of accepted Playwright versions, with the trial
  behind it. The trial also settles the question about the 7 failed images: 6
  of them still fail as canvas tests, and 3 more do.
- 2027-01-01: Added the museum's images that fail on Apple silicon, with the
  likely cause. The cause comes from comparing the code and the diff images, and
  hasn't been tested.
- 2027-01-01: Changed the random numbers in the museum's 21 artworks, and
  `pinwheel`'s tests. All 31 images now pass on `macos-latest`.
- 2027-01-01: That run failed on another test, the Arcade Hall's "at the
  entrance", as the weekly run of 2026-12-28 on `main` did. It depended on the
  tests' order, which manual and weekly runs shuffle. The cabinets' pictures
  could load with a pixel-art test's setting, and stay unsmoothed, as they
  could on the site after a pixel-art game. `loadEntryPictures` now always
  smooths them. Also, each control panel's ends were level with its cabinet's
  sides, so which was drawn in front depended on the order too. The panel is
  now a little narrower.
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
