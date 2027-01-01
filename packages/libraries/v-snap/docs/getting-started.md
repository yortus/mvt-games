# Getting Started

This page covers what you need to run v-snap, and how to add it to a
project that already uses Vitest. The [README](../README.md) has the short
version.

- [Requirements](#requirements)
- [The Browser](#the-browser)
- [Adding v-snap to a Project](#adding-v-snap-to-a-project)
- [An Example](#an-example)
- [Your First Test](#your-first-test)

## Requirements

- **Vitest 5.** v-snap runs on Vitest's browser mode, so your visual tests
  are Vitest tests. They use Vitest's `describe`, `beforeAll` and the rest
  of its test API. Your unit tests can use another test runner. If they
  do, list v-snap's tests with `vsnapProjects()` instead of using the
  `vsnap()` plugin, and give the config nothing else to test. Otherwise,
  Vitest would run the other runner's test files too.
  [Configuration](configuration.md#listing-v-snaps-project) shows
  `vsnapProjects()`.
- **Views that Vite can compile.** Vitest compiles the tests, and the
  views that they import, with Vite. v-snap's tests inherit your Vitest
  config, plugins included. So if your unit tests can compile your views,
  so can the visual tests. If your views need a Vite config that your
  Vitest config doesn't include, point v-snap's `viteConfig` option at it.
  If you build with something else, write a small Vite config with the
  aliases and plugins that your views rely on.
- **Playwright 1.65 or later,** below version 2, and Vitest's Playwright
  provider, `@vitest/browser-playwright`, at the same version as `vitest`.
  The provider is the package that lets Vitest drive Playwright's browser.
  They're peer dependencies, so npm installs them along with v-snap. You can
  use whichever version your other tests need, since Playwright doesn't choose
  the browser that draws your images.
- **The browser.** v-snap draws in Playwright's Chrome Headless Shell, a
  small build of Chromium that runs without a window (about 140 MB). The
  first run downloads it, and [The Browser](#the-browser) says which build it
  is, and where it goes. On a minimal Linux
  system, such as a slim container image, the browser also needs some
  system libraries. `npx playwright install-deps chromium` installs them.
  [In CI](running-tests.md#in-ci) shows how to keep the browser between
  runs, so that CI doesn't download it every time.
- **Node 22.17 or later.** v-snap finds files with Node's built-in
  `fs.globSync`, which became stable in Node 22.17.
- **No renderer library.** A canvas test can draw with the browser's own
  canvas, so it needs no library. v-snap's support for Pixi and three.js
  views draws with your own copy of `pixi.js` (8.23 or later) or `three`
  (0.160 or later). So you install only the library that your views use.

## The Browser

Chromium draws every image, so the build of Chromium decides every pixel.
A new build can draw the same view a little differently. A change to its
2D graphics library, or to SwiftShader, the software renderer that runs
its WebGL, can shift an antialiased edge or a gradient by a few levels.
You'd rarely see the difference, but the pixels change, so a test could
fail. The images are the same on every machine only because every machine
draws them with the same build.

So your project names its browser, in a file called `vsnap-browser.json`:

```json
{ "chromium": "161.0.8219.4" }
```

- **v-snap writes the file for you.** A new project gets the newest browser
  that v-snap can draw with. The run that writes your first reference image
  also writes the file. Commit it with your references, and every machine
  draws with that browser.
- **The browser changes only when you decide to.** Upgrading v-snap or
  Playwright doesn't change it. `npx v-snap upgrade-browser` moves your project
  to a newer one, and shows you what that changed.
  [Upgrading the Browser](upgrading-the-browser.md) covers it.
- **v-snap downloads the browser once on each machine.** If your version of
  Playwright comes with the same browser, they share it. Otherwise, v-snap
  installs it with the version of Playwright that does, through `npx`. It keeps
  it in a `v-snap` folder, inside the folder where Playwright keeps its
  browsers. So that download needs access to npm's registry as well.
- **Each version of v-snap can draw with a few browsers.** They're all recent
  versions of Chrome, but not always the latest. A later version of v-snap may
  drop an old one, and the changelog will say so. Move your project to a newer
  browser before you upgrade to that version.

If your project has reference images from v-snap 0.10 or earlier, you don't
need to do anything. Without the file, v-snap keeps drawing with Chrome 158, as
those versions did. The file is written when you first upgrade the browser.

## Adding v-snap to a Project

v-snap's tests are Vitest tests, so `vitest` runs them together with your
unit tests. They run in a Vitest project of their own. A Vitest project
is a group of test files with its own settings, so the visual tests can
run in a browser while your unit tests stay in Node. The `vsnap()` plugin
adds this project when Vitest starts, so you don't need to restructure
your config.

1. Install `v-snap` as a dev dependency, beside `vitest`. npm also
   installs `playwright` and `@vitest/browser-playwright`, which v-snap
   needs. If your package manager doesn't install peer dependencies,
   install them yourself.
2. Add `vsnap()`, from `v-snap/vitest`, to your config's `plugins`, as
   [An Example](#an-example) shows.
3. Add `.vitest/` to `.gitignore`. That's where v-snap writes a failed
   test's images, for you to look at, and they don't belong in the
   repository.
4. Write a test, and run `npx vitest`, as
   [Your First Test](#your-first-test) shows.

## An Example

Here's a flat config, which is a config with no `test.projects` list:

```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react()],
    test: { environment: 'jsdom', setupFiles: ['./test-setup.ts'] },
});
```

With v-snap added, it becomes:

```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { vsnap } from 'v-snap/vitest';

export default defineConfig({
    plugins: [react(), vsnap()],
    test: { environment: 'jsdom', setupFiles: ['./test-setup.ts'] },
});
```

When Vitest starts, the plugin adds v-snap's project, named `visual`, to the
run. It inherits your config, so your views compile with the same plugins.
But the unit tests' own settings, such as `environment` and `setupFiles`,
stay with the unit tests. A setup file written for Node or jsdom would fail
in the browser, so v-snap's project leaves it out. The plugin also leaves
the visual test files out of your unit tests. And it names the unit tests
`unit`, unless your config already names them.

`npx vitest` runs every test, and `npx vitest -p unit` runs the unit tests
alone. To run only the visual tests, give Vitest part of their paths. With
v-snap's default `include`, which finds them in `visual-tests` folders,
that's `npx vitest visual-tests/`. When the plugin adds v-snap's project,
Vitest's `-p` filter can't pick it by name.
[Configuration](configuration.md#v-snaps-project) explains why.

You pass v-snap's own options to the plugin, such as
`vsnap({ maxPixels: 1_000_000 })`.
[Configuration](configuration.md#options) lists them.

If your config lists its projects itself, as a monorepo's often does, you
can list v-snap's project with `...vsnapProjects()` instead.
[Configuration](configuration.md#listing-v-snaps-project) shows how.
Then you can pick the visual tests by name, with `npx vitest -p visual`.

## Your First Test

Write a test in a `visual-tests` folder beside its view. For example, the
tests of `src/hud/hud-view.tsx` go in
`src/hud/visual-tests/hud-view.test.tsx`:

```tsx
import { pixiTest } from 'v-snap/pixi';
import { HudView } from '../hud-view';

pixiTest('at the start', () => HudView({ score: () => 0 }));
```

The test has a name, `'at the start'`, and a pose. A pose is the function
in each test that builds the view and returns it. Here, it builds the
score display as it looks at the start of a game. `HudView` returns a Pixi
container, so the test uses `pixiTest`. For views drawn another way,
[Renderers](renderers.md) says which test function to use.

Then run `npx vitest`. The first run downloads the browser. The test's
image is new, so v-snap writes it as the test's reference image, beside
the test file, as `hud-view.at-the-start.png`. Look at it to check that it
shows what you expect, and commit it with the test. The first run also writes
`vsnap-browser.json`, so commit that too. From then on, each run
compares the test's new image with that reference.

[Writing Tests](writing-tests.md) covers the rest, such as tests of views
that change over time, options, and tables of cases. If most of your tests
need the same option, such as `pixelArt`, set it once for them all, as
[Options for Every Test](renderers.md#options-for-every-test) shows.
