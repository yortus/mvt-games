# Proposal: v-snap for canvas views only

> v-snap tests two kinds of view: those drawn on a canvas, and HTML. They
> share little but their reference images. A canvas test takes a few
> milliseconds and draws real text. An HTML test takes a screenshot, can't
> show text, and needs rules of its own for shadow roots, scroll bars,
> animations and the mouse pointer.
>
> This proposal removes HTML support, so that v-snap does one thing well.
> It also gives each renderer a test function of its own: `pixiTest`,
> `threeTest`, and `canvasTest` for a canvas that the pose drew. TypeScript
> then knows each test's view and options from the function's name, so a
> project no longer has to tell it which kinds of view its config lists.
>
> Both are breaking changes, so they go out together, in 0.9.0.

**Status:** done, and archived on 2026-12-30. Released in v-snap 0.9.0. The
standalone games still have to move to the new API, which is in
[119](../tasks/backlog/119-proprietary-games-follow-ons.md). Section 7 says
how each open question was settled.

**Written:** 2026-12-11, against `vnext` at `84173ac3` and v-snap 0.8.1.

**Related:** [v-snap's README](../../packages/libraries/v-snap/README.md),
[Chapter 17, Visual Tests](../../packages/sites/docs/chapters/17-visual-tests.md),
[042](./042-visual-snapshot-tests.md), which designed v-snap,
[113](./113-v-snap-on-machines-that-draw-differently.md), on shader
compilers, and [114](../tasks/backlog/114-v-snap-shader-compiler-loose-ends.md).

| Decision | Section |
| --- | --- |
| Remove HTML support completely, rather than move it to a subpath | [2](#2-why-remove-html) |
| One test function for each renderer, each with one definition | [3.1](#31-a-test-function-for-each-renderer) |
| Keep `vsnap.config.ts` as the one place for a project's options, and make it optional | [3.2](#32-the-config-file) |
| `createCanvasTest` for any other renderer | [3.3](#33-other-renderers) |
| One Vitest project for each `vsnap()` call, named for it | [3.4](#34-one-project) |
| Convert Penrose Tiling's tests, and delete the other HTML tests | [4](#4-this-repos-tests) |
| A clean break in 0.9.0, without deprecated versions | [5](#5-the-release) |
| HTML can come back later, on a subpath | [6](#6-if-html-comes-back) |

## 1. What HTML Costs Today

**Speed.** v-snap is fast because it reads a canvas's pixels straight from
the page. HTML has no such way in, so an HTML test takes a screenshot, as
Vitest's own `toMatchScreenshot` does. In a run of this repo's tests on
2026-12-11, the medians were:

| Package | Canvas tests | HTML tests |
| --- | --- | --- |
| Demos | 22.8 ms | 81.4 ms |
| Playground | 17.1 ms | 37.4 ms |
| Game kit | 10.6 ms | 87.6 ms |

**Text.** Windows, macOS and Linux each draw HTML text their own way, and
nothing in the browser makes them agree. So v-snap draws it blank. An HTML
image shows layout and styling, but none of the words, which are most of
what a page shows. Canvas text doesn't have this problem, since v-snap
draws it itself, in fonts of its own or the project's.

**Upkeep.** HTML-only code is about 700 lines of the 7,950 in `src/`, plus
the script that makes the blank font. It accounts for about 8 of the 13
fixes to how v-snap draws. They covered scroll containers with rounded
corners, closed shadow roots, text fields' widths, macOS's scroll bar
setting and the pointer resting on an element, among others. Canvas had
about 5, though they include the costliest, the shader compilers in 113.

**Complexity for everyone.** Supporting both means two Vitest projects for
each package, a rule that a file declares only one kind of test, and a
search of each file's text to find out which. It also means options that do
nothing for canvas tests: `viewport`, `colorScheme`, `act` and `margin`.

## 2. Why Remove HTML

The alternative is to move it to a subpath, `v-snap/html`. That would give
canvas users the same simpler API, but keep all the upkeep.

The deciding question was whether this repo's HTML tests have caught
mistakes that would otherwise have got through. There were 115 images in
28 files, and no note or CI run records one that did. Of 14 failed visual
runs in CI, 12 failed on canvas images, and 2 on HTML.

For someone with HTML to test, Vitest's `toMatchScreenshot` and
Playwright's own screenshots both show real text. They need a set of
references for each system, or Docker, but that's a trade each project can
weigh for itself.

## 3. The Design

### 3.1 A Test Function for Each Renderer

```ts
import { pixiTest } from 'v-snap/pixi';
import { threeTest } from 'v-snap/three';
import { canvasTest } from 'v-snap';

pixiTest('three lives left', () => LivesView({ lives: () => 3 }));

threeTest('the flock from above', { width: 480, height: 300, camera }, () => FlockView({ model }));

canvasTest('a spiral', () => drawSpiral(12));
```

Until now, one `canvasTest` served every renderer. A test's `kind` option
named the renderer, unless it was the config's `defaultKind`. So TypeScript
had to learn the kinds from the config, which took a `Register` interface
that each config extended, and `bindCanvasTest` for a monorepo, where one
program can't hold two configs. With a function for each renderer, all four
go: `kind`, `defaultKind`, `Register` and `bindCanvasTest`.

`canvasTest` keeps its name but narrows to one meaning: the pose returns a
canvas that it drew itself. Passing it a Pixi or three.js view fails, with a
message that names `pixiTest` and `threeTest`.

A three.js test always gives its `width`, `height` and `camera`.
`threeViews()` could set them for every test, but then the types would have
to know the config again. A project whose tests share a screen keeps it in
a constant, `threeTest('the start', SCREEN, pose)`, as this repo's do.

### 3.2 The Config File

```ts
// vsnap.config.ts
import { refreshView } from '@mvtjs/pixi';
import { defineVsnapConfig } from 'v-snap';
import { pixiViews } from 'v-snap/pixi';

export default defineVsnapConfig({
    views: [pixiViews({ pixelArt: true, prepare: refreshView })],
});
```

The options can't go in `vitest.config.ts`. That runs in Node, and
`prepare` and `dispose` are functions that run on views in the browser.

The alternative was for v-snap to export only `createPixiTest(options)`, with
each project creating its own `pixiTest` wherever it liked. That's less code.
But every project would have to choose a place and a name, and v-snap's own
`pixiTest` would differ from the project's. A config file in a standard
place avoids both, and it's the first place that a reader of an unfamiliar
project looks. Tests import one `pixiTest`, from `v-snap/pixi`, and it
always uses the project's options.

The file is now optional. Without one, Pixi and three.js views are drawn
with the defaults. Since a file in the wrong folder would look the same as
no file, the run's summary says which config it used, or that it found
none.

v-snap still loads the config before any test file, so a config that
imports `@mvtjs/pixi-3d` still registers PixiJS 3D before the first Pixi
renderer starts.

### 3.3 Other Renderers

A renderer that v-snap has no support for gets a test function of the
project's own:

```ts
export const sketchTest = createCanvasTest<Sketch, SketchOptions>({
    viewName: 'a sketch',
    isView: (value) => value instanceof Sketch,
    draw: (view, options) => view.drawOn(createCanvas(options)),
});
```

This used to be a kind of view in the config. Now the project really is
defining a new function, so it belongs in an ordinary module that its tests
import. `pixiTest`, `threeTest` and `canvasTest` are made the same way.

### 3.4 One Project

Each `vsnap()` call makes one Vitest project, named for the call: `visual`
by default, where it used to make `visual-canvas` and `visual-html`. Every
file that matches the globs is a test file, so v-snap no longer reads the
files' text. A test can be declared under any name, or by a helper.

### 3.5 What Goes

- `htmlTest`, `htmlViews` and their types.
- `Register`, `defaultKind`, `kind` and `bindCanvasTest`.
- The plugin's `viewport` and `colorScheme` options. The page keeps their
  defaults, 1280 by 800 and dark, so a canvas view that reads them draws as
  it did.
- The blank font, the HTML calibration images, the macOS browser launcher,
  which only set the scroll bars' style, and the fix for a pointer at the
  page's corner, which was never released.

The comparison, the calibration of canvas drawing, the fonts, the reporter
and the way references are kept don't change. So no canvas reference image
should change either, and that's the main test of this work.

## 4. This Repo's Tests

- **Canvas tests (349 images).** Each Pixi test calls `pixiTest`, and each
  three.js test calls `threeTest`. Their references stay as they are.
- **Penrose Tiling (15 images).** Its view is a 2D canvas that takes its
  size from a stylesheet, so its tests become `canvasTest`s, whose poses put
  the canvas in the page. Their references were redrawn. The stylesheet lays
  a soft shadow over the canvas's edges, and a canvas's own pixels don't
  include it. With that shadow added back, each new image matches the old one
  to within 1.4 levels of 255.
- **The other HTML tests (100 images).** Deleted, without a replacement.

That leaves these without visual tests: the playground's own views, the
sites' page, the HTML library's Perfmon, the game kit's plain game page,
and the fruit machine's panel. So do the whole-screen images of the four
demos that set up their own renderers: the fruit machine, Boids 3D,
Fractalscope and Penrose Tiling. Their Pixi, three.js and canvas views still
have tests of their own. A slow test still starts every entry.

## 5. The Release

0.9.0 is a clean break, without deprecated versions of the old functions.
v-snap hasn't been promoted yet, so it has few users, and a deprecated
`canvasTest` that still accepted Pixi views would be more confusing than an
error. The changelog says what breaks, why, and how to upgrade. A project
with HTML tests can stay on 0.8.

## 6. If HTML Comes Back

It can be added later without breaking canvas tests, if it keeps apart:

- **On a subpath,** `v-snap/html`, with its own plugin. It would share the
  comparison, references and reporter, which a separate package could only
  reach if they became public API.
- **With its own file names,** such as `*.html.test.tsx`, and its own
  projects, `<name>-html`, so v-snap never has to sort files by their text.
  The default `include` would match those names today, so adding this would
  mean leaving them out of it.
- **With its own options,** so `viewport`, `colorScheme` and `act` don't
  return to the canvas API.

The last commit with the HTML code is `84173ac3`, if you need it.

## 7. Open Questions, and How They Were Settled

- **The standalone games.** Their CI follows this repo's `main`, so it fails
  from this merge until each game's tests move to the new API. That was
  left out of this work on purpose. Each game needs its config and its
  tests' imports changed, as section 4 describes. **Moved to
  [119](../tasks/backlog/119-proprietary-games-follow-ons.md).**
- **macOS and Linux.** This was built and tested on Windows. The browser's
  switches and the calibration images for canvas are the same, so nothing
  should change there, but CI has to confirm it. **Settled:** the visual
  tests passed in CI on all three systems before the release.
- **Playwright 1.65.1 and 1.65.2 bring a new Chromium.** v-snap 0.8.1 accepts
  any 1.65 release, because a patch release had always kept the build. These two
  moved it from 158 to 159, so a new install of v-snap gets a browser that
  its environment check rejects, and every visual test fails. That's true of
  the published 0.8.1 too. This repo's lockfile holds 1.65.0, so it isn't
  affected. Before 0.9.0 goes out, either move v-snap to 1.65.2 or 1.66, as
  its CONTRIBUTING describes, or narrow its range to 1.65.0. Getting
  Started's "Playwright Versions" also needs correcting, since it says that
  patch releases keep the build. **Settled:** v-snap 0.9.0 needs exactly
  Playwright 1.65.0, and Getting Started says why.
- **Two other proposals count on HTML visual tests.**
  [077](../proposals/077-audio90-studio.md) tests the Studio's HTML panels with v-snap,
  and [083](../proposals/083-tock-mvt-for-web-apps.md) tests Tock's widgets. Each
  needs another way to check them, or section 6. **Settled:** both now say
  that v-snap can't test their HTML, and point to Vitest's
  `toMatchScreenshot`.

## 8. Implementation Steps

1. ~~Remove the HTML code from v-snap, and its tests and fonts.~~ Done.
2. ~~Add `pixiTest`, `threeTest` and `createCanvasTest`, and simplify the
   config.~~ Done.
3. ~~Give each `vsnap()` call one project.~~ Done.
4. ~~Move this repo's tests and configs to the new API.~~ Done. Every Pixi
   and three.js image matched its reference, with none rewritten.
5. ~~Update v-snap's docs, Chapter 17, the glossary, AGENTS.md, the skills,
   the entries' guide and the workflows.~~ Done.
6. ~~Add the changeset.~~ Done.
7. ~~Run every check, and try the packed package in a project outside the
   repo.~~ Done, on Windows, with Playwright 1.65.0.
8. ~~Decide what to do about Playwright's patch releases (section 7), before
   the release.~~ Done. v-snap names one exact version.
9. After the merge, move the standalone games. Left to task
   [119](../tasks/backlog/119-proprietary-games-follow-ons.md).
