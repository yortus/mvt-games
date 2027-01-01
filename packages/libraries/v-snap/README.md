<p align="center">
  <img src="docs/images/logo.svg" width="110" height="92" alt="">
</p>

<h1 align="center">v-snap</h1>

<p align="center">
  <strong>Visual tests as fast and as dependable as unit tests.</strong><br>
  For views drawn on a canvas, with Pixi, three.js or any other renderer.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Vitest-5-6E9F18?logo=vitest&logoColor=white" alt="Vitest 5">
  <img src="https://img.shields.io/badge/Playwright-1.65%2B-2EAD33" alt="Playwright 1.65 or later">
  <img src="https://img.shields.io/badge/Node-22.17%2B-5FA04E?logo=nodedotjs&logoColor=white" alt="Node 22.17 or later">
  <img src="https://img.shields.io/badge/types-TypeScript-3178C6?logo=typescript&logoColor=white" alt="TypeScript types">
  <img src="https://img.shields.io/badge/licence-MIT-e8456b" alt="MIT licence">
</p>

[Visual snapshot tests](docs/writing-tests.md) have two
well-known problems: they're slow, and they're flaky. Most tools take a
screenshot of the page for each image, and that's slow. And each system
draws a little differently, so a reference image made on one machine can
fail on another. The usual cure for the flakiness is to draw every image
in Docker, so that every machine draws alike. But then every developer
and every CI job must run Docker, and the slow tests get slower. So many
projects fall back on fragile
[assertions](https://yortus.com/mvt-games/docs/chapters/16-testing-views.html#assertions-on-a-view-s-output)
about their views, or skip view testing altogether.

v-snap is fast, and it draws the same images on every machine, without
Docker.

- **It's an order of magnitude faster per image.** A canvas image of a
  HUD panel, up to 400 by 180 pixels, takes about 4 ms to draw and check. A screenshot test in the same browser
  takes 67 ms. 1000 images run in under 8 seconds, start-up included.
- **Every machine draws the same images.** A reference made on Windows
  passes on Linux and macOS, and the other way round. v-snap is checked on
  Windows x64 and arm64, Linux x64 and arm64, and macOS arm64. `npm ci`
  installs everything but the browser, and the first run downloads that.
- **A new browser never takes you by surprise.** Your project names the
  browser that draws its images, and upgrading v-snap or Playwright doesn't
  change it. When you choose to move to a newer one, one command does it, and
  shows you exactly what the browser changed.

And it fits the way you already test.

- **Its tests are Vitest tests.** One plugin adds them to your Vitest
  config, and `vitest` runs them with your unit tests. Watch mode, the
  Vitest UI and the VS Code extension all work.
- **One line declares one image.** You don't need to build a test page.
- **It draws Pixi and three.js views itself,** and tests any canvas that
  your test draws. You can also add a test function for another renderer.

## Adding Visual Tests

By default, each test file goes in a `visual-tests` folder beside the view
that it tests (but you can configure it however you like). Each test has a
name and a pose. A pose is the function in each test that builds the view,
in the state that the test describes, and returns it.

```tsx
// src/hud/visual-tests/hud-view.test.tsx
import { pixiTest } from 'v-snap/pixi';
import { HudView } from '../hud-view';

pixiTest('at the start', () => HudView({ score: () => 0 }));
pixiTest('a high score', () => HudView({ score: () => 98_765 }));
```

Here, `HudView` returns a Pixi container, so its tests use `pixiTest`. Use
`threeTest` for a three.js object, and `canvasTest` for a canvas that your
pose drew itself.

The first run writes each test's image as its reference image, beside the
test file. Here, they're `hud-view.at-the-start.png` and
`hud-view.a-high-score.png`. Look at them, and commit them. From then on,
each run compares each test's new image with its reference.

## When an Image Changes

When a view draws differently, its test fails. v-snap writes the actual
image, which is what the view drew this time. It also writes a diff, which
shows the reference dimmed and the changed pixels in red. Here, one more
light is on:

| The reference | The actual image | The diff |
| :---: | :---: | :---: |
| <img src="docs/images/example-reference.png" width="250" alt="A panel, with three of its lights on at the left, and two at the right"> | <img src="docs/images/example-actual.png" width="250" alt="The same panel, with a fourth light on in the middle"> | <img src="docs/images/example-diff.png" width="250" alt="The panel dimmed, with the new light in red"> |

The failure message says where the image changed, and by how much:

```
Image 'a-panel' differs from its reference in 214 pixels, by up to 194 of 255,
in the 16x16 pixels at (116, 108).
```

Then it names the three files. If you meant the change, the message ends
with a command that makes this one image the new reference. The Vitest UI
shows the same three images, with a slider that lets you compare the
reference and the actual image.

One change to your code can alter many images. So v-snap also lays out every
image that the run changed on one sheet, before and after, and ends its output
with the sheet's path. You get a sheet when you accept changes, too.
[Sheets of the Changed Images](docs/running-tests.md#sheets-of-the-changed-images)
shows an example.

## Looking at a View Without a Test

While you work on a view, you can see what it draws without testing it:

```sh
npx v-snap draw src/hud/visual-tests/hud-view.test.tsx
```

The command draws every view in the file, and puts the pictures side by side
on one labelled image, called a sheet. It prints the sheet's path for you, or
your AI agent, to open. The file can also be a throwaway one, which you don't
commit. After a change, `--beside last` shows each picture that changed next
to its old one. The command can also draw an animation, as a filmstrip of
still frames. [Looking at Views](docs/looking-at-views.md) covers all of this.

## Upgrading the Browser

A new browser can draw the same view a little differently. So your project names
its browser in `vsnap-browser.json`, which v-snap writes and you commit. It stays
the same until you run this:

```sh
npx v-snap upgrade-browser
```

First, the command checks that every image matches its reference in your current
browser. Then it draws them all again in the newest one that v-snap supports. So
you know that the browser made any change, and not your code. It updates the
references that changed, and shows them before and after.
[Upgrading the Browser](docs/upgrading-the-browser.md) covers this in full.

## How Much Faster is v-snap?

Here are the times for the same 1000 images of Pixi views, checked with
v-snap and with Vitest's own `toMatchScreenshot`, in the same browser:

| | 1000 images, start-up included | One image, at the median |
| --- | ---: | ---: |
| **vitest** `toMatchScreenshot`, one file at a time | 89.9 s | 67 ms |
| **vitest** `toMatchScreenshot`, 13 files at once | 18.0 s | 131 ms |
| **v-snap**, in one page | **7.8 s** | **4.0 ms** |

Per image, **v-snap is up to 33x faster**. By default, Vitest runs several
test files at once, one for each processor core but one. That makes vitest's
whole run faster, but each screenshot slower. Even against 13 files at
once, v-snap was still 2.3 times as fast. [The benchmark](docs/how-it-works.md#the-benchmark) says how it was measured, and how you can run it yourself.

## Limitations a Project Must Accept When Using v-snap

v-snap draws the same images everywhere because it decides how they're
drawn. That has some costs, and [Limits and Rules](docs/limits-and-rules.md)
lists them in full.

- **Canvas text is drawn in v-snap's own fonts,** Source Sans 3 and Source
  Code Pro, unless you register your own font files. Text that a view
  measures is measured in the same fonts. A character that none of them
  have, such as an emoji, is drawn as a box.
- **It doesn't test HTML views.** Each system draws HTML text in its own
  way, so an HTML image can't be the same on every machine.
  [Views Made of HTML](docs/renderers.md#views-made-of-html) says what to
  use instead.
- **Drawing is done in software.** WebGL runs on the processor, not on the
  graphics card. So the tests can't catch something that only a graphics
  card draws differently.
- **Your images are drawn in one browser, which v-snap chooses from.** Each
  version of v-snap can draw with a few builds of Chromium, and only those.
  So the tests can't show how a view looks in Firefox or Safari, or in
  the very latest Chrome.
  [The Browser](docs/getting-started.md#the-browser) explains why.

## Quick Start

1. Install v-snap beside Vitest. npm also installs Playwright, and
   Vitest's Playwright provider, because v-snap needs them.

   ```sh
   npm install --save-dev v-snap vitest
   ```

2. Add the `vsnap()` plugin to `vitest.config.ts`. When Vitest starts, the
   plugin adds a Vitest project for the visual tests, named `visual`. It
   also leaves the visual tests out of your unit tests, which keep their
   settings.

   ```ts
   import { defineConfig } from 'vitest/config';
   import { vsnap } from 'v-snap/vitest';

   export default defineConfig({
       plugins: [vsnap()],
       test: {
           // The unit tests' settings, as before.
       },
   });
   ```

3. Add `.vitest/` to `.gitignore`. That's where v-snap writes a failed
   test's images, for you to look at, and they don't belong in the
   repository.

4. Write a test, as above, and run `npx vitest`. Then commit the test, its
   reference image, and `vsnap-browser.json`, which names the browser that drew
   it.

That's all you need. To set options for every test, such as `pixelArt` for
a game that's drawn in pixel art, add a
[`vsnap.config.ts`](docs/renderers.md#options-for-every-test).

[Getting Started](docs/getting-started.md) says what you need, and how to
add v-snap to a config that already has settings or projects.

## Documentation

- **[Getting Started](docs/getting-started.md)** covers the requirements,
  the browser, adding v-snap to a project, and your first test.
- **[Writing Tests](docs/writing-tests.md)** covers declaring tests, views
  that change over time, shared setup, options, and image names.
- **[Renderers](docs/renderers.md)** covers the test functions for Pixi,
  three.js and canvases, their options, options for every test, preparing
  and disposing of views, and a test function for another renderer.
- **[Configuration](docs/configuration.md)** covers adding v-snap's
  project, its options, and where test files and references go.
- **[Running the Tests](docs/running-tests.md)** covers the commands, the
  checks of the references, reviewing a failed image, CI and watch mode.
- **[Looking at Views](docs/looking-at-views.md)** covers the `v-snap draw`
  command, which draws views for you to look at, without testing them.
- **[Upgrading the Browser](docs/upgrading-the-browser.md)** covers the
  `v-snap upgrade-browser` command, reviewing what a new browser changed,
  and merging branches from before an upgrade.
- **[How It Works](docs/how-it-works.md)** explains what makes v-snap
  fast, how the benchmark works, and how every machine draws the same
  images.
- **[Limits and Rules](docs/limits-and-rules.md)** lists what the images
  leave out, and the rules that your tests follow.
- **[Troubleshooting](docs/troubleshooting.md)** lists v-snap's messages,
  and what they usually mean.

## API

The package is named `v-snap`. A name in code can't contain a hyphen, so
in code it's `vsnap`, as in `vsnap()`, `defineVsnapConfig` and
`vsnap.config.ts`.

| Import | Export | What it does |
| --- | --- | --- |
| `v-snap` | `canvasTest(name, options?, pose)` | Declares a test of a canvas that its pose drew. It has Vitest's modifiers, such as `.skip`, `.only` and `.each` |
| | `createCanvasTest(definition)` | Returns a test function for another renderer's views, with the same modifiers |
| | `canvasFilmstrip(name, options?, pose)` | Declares a filmstrip of a canvas, for `v-snap draw` |
| | `defineVsnapConfig(config)` | Returns a `vsnap.config.ts` config unchanged, so that TypeScript checks it as you write it |
| | `shaderCompiler` | The shader compiler that SwiftShader uses on this machine, `subzero` or `llvm`, for skipping a test on one as a last resort |
| | `fitImage`, `readCanvas` | Help you write a test function for another renderer. `fitImage` returns how an image fits the size budget, which is the most pixels an image may have. `readCanvas` returns a canvas's pixels |
| `v-snap/pixi` | `pixiTest(name, options?, pose)` | Declares a test of a Pixi container, with the same modifiers |
| | `pixiFilmstrip(name, options, pose)` | Declares a filmstrip of a Pixi container, for `v-snap draw` |
| | `pixiViews(options)` | Sets options for every `pixiTest` and `pixiFilmstrip`, in `vsnap.config.ts` |
| | `getPixiRenderer()` | Returns a promise of the Pixi renderer that draws the images, for a view that needs one to build itself |
| `v-snap/three` | `threeTest(name, options, pose)` | Declares a test of a three.js object, with the same modifiers |
| | `threeFilmstrip(name, options, pose)` | Declares a filmstrip of a three.js object, for `v-snap draw` |
| | `threeViews(options)` | Sets options for every `threeTest` and `threeFilmstrip`, in `vsnap.config.ts` |
| `v-snap/vitest` | `vsnap(options?)` | Returns a Vitest plugin. When Vitest starts, it adds v-snap's project, which runs the visual tests, and leaves the visual test files out of your other tests |
| | `vsnapProjects(options?)` | Returns v-snap's Vitest project, in an array, for a config that lists its projects itself |

The package also has two commands, which you run with `npx`:

| Command | What it does |
| --- | --- |
| `v-snap draw <file>...` | Draws the views of one or more visual test files, without testing them. [Looking at Views](docs/looking-at-views.md) lists its options |
| `v-snap upgrade-browser` | Moves the visual tests in the folder to the newest browser that v-snap can draw with. [Upgrading the Browser](docs/upgrading-the-browser.md) covers it |

## Requirements

| Needs | Version |
| --- | --- |
| Vitest, with `@vitest/browser-playwright` | 5 |
| Playwright, installed with v-snap | 1.65 or later, below 2 |
| Node | 22.17 or later |
| Pixi, for Pixi views | 8.23 or later |
| three.js, for three.js views | 0.160 or later |

A canvas test can draw with the browser's own canvas, so it needs no
renderer library. [Getting Started](docs/getting-started.md#requirements)
says why you need each of the others.

## Contributing

To work on v-snap itself, see [CONTRIBUTING.md](./CONTRIBUTING.md). It
explains how v-snap's own tests run, how the package is laid out, how the
test environment is checked and upgraded, and how the package is built
and published.

## Licence

v-snap is under the MIT licence. v-snap's own fonts, Source Sans 3 and
Source Code Pro, are under the SIL Open Font License. The published
package holds the fonts in `lib/browser/fonts/`, and their licences in
`src/browser/fonts/`.
