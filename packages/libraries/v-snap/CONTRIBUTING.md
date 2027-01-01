# Contributing to v-snap

This file is for people who work on v-snap itself. The
[README](./README.md) is for people who use it.

v-snap lives in a monorepo, beside the games and demos that its visual
tests were first written for. The repository's conventions apply to its
code. The repository's `AGENTS.md` and style guide say how code, comments
and messages are written.

## Running v-snap's Own Tests

v-snap's own `vitest.config.ts` lists its projects by hand, as
[Configuration](docs/configuration.md#listing-v-snaps-project) describes.
It has a unit project, three projects whose tests each run Vitest, then the
projects of two `vsnapProjects()` calls:

- **`plugin`** runs `fixtures/plugin-project.test.ts`, which tests the
  `vsnap()` plugin from end to end. Each test runs Vitest on the small
  project in `fixtures/plugin-project/`, as a process of its own, and
  reads what it printed. The project's settings would break v-snap's
  project if they reached it, so a visual test that passes shows that
  they didn't. Each run starts a browser, so these tests are left out of
  the unit tests.
- **`draw`** runs the tests of the `v-snap draw` command, in
  `fixtures/draw-project.test.ts`. Each test runs the command on a small
  monorepo in `fixtures/draw-project/`, and reads what it printed and saved.
  The monorepo's package has a Vite config of its own, which the command
  must pass over to find the config that calls `vsnap()`. Each run starts a
  browser, as the plugin's tests do.
- **`references`** runs two files. `fixtures/kept-references.test.ts` checks
  that a run keeps the references of a test file that doesn't finish, such
  as when the page crashes. `fixtures/changed-images.test.ts` checks the sheets
  that a run makes of the images that it changed. Each test makes a small
  project in `.vitest/`, with a git repository of its own, since a run deletes
  only the references that git tracks.
- **`browsers`** runs `fixtures/browsers.test.ts`, which checks which
  browser a project draws with. It also runs v-snap's own visual tests again
  in each browser that v-snap supports, other than the one that the `visual`
  project draws with. The first run on a machine downloads those browsers.
- **`upgrade`** runs `fixtures/upgrade-project.test.ts`, which runs the
  `upgrade-browser` command on small projects in `.vitest/`, each with a git
  repository of its own. One of their images is a shape that the newest browser
  draws a little differently from the oldest. The calibration set has the same
  shape, as `canvas-edges`.
- **`visual`** runs v-snap's own visual tests, in the `visual-tests/`
  folders of `src/browser/` and `src/pixi/`, with the options that its
  `vsnap.config.ts` sets. It also runs the calibration set, which
  [The Environment](#the-environment) describes.
- **`visual-fixture`** runs a small project in
  `fixtures/visual-tests-folders/`. Its reference images are named without
  their test file's stem, so each image belongs to a folder, not to one
  file. Its run checks that layout from end to end.

These commands run in v-snap's folder:

| Command | What it does |
| --- | --- |
| `npm test` | Runs all of v-snap's tests: unit, the plugin's, the `draw` command's, the references', the browsers', the `upgrade-browser` command's, visual and the fixture's |
| `npm run test:unit` | Runs the unit tests alone, in Node |
| `npx vitest run -p plugin` | Runs the plugin's tests alone |
| `npx vitest run -p draw` | Runs the `draw` command's tests alone |
| `npx vitest run -p references` | Runs the tests of which references a run keeps, alone |
| `npx vitest run -p browsers` | Runs the tests of which browser a project draws with, alone |
| `npx vitest run -p upgrade` | Runs the `upgrade-browser` command's tests alone |
| `npm run test:visual` | Runs the visual tests alone, the fixture's included |
| `npm run test:visual:update` | Also writes changed actual images as reference images |
| `npm run test:visual:calibration` | Rewrites the calibration set's references, as [Adding a Browser](#adding-a-browser) describes |
| `npm run build` | Builds the package into `lib/`, as [Building and Publishing](#building-and-publishing) describes |
| `npm run bench` | Runs the speed benchmark, which [The Speed Benchmark](#the-speed-benchmark) describes |

From the repository's root, `npm run test:vsnap` runs `npm test` here. The
root's own `npm test` runs the other workspaces' unit tests, and the
Arcade's visual tests, since the Arcade is v-snap's biggest user. It
leaves out v-snap's own tests, as if v-snap lived in a repository of its
own.

Some unit tests check details of the libraries that v-snap relies on,
which the libraries don't promise. For example, `src/pixi/pixi-image.test.ts`
fails if an update of Pixi fixes the bug that `patchPixiPools` works
around, or stops reading the renderer's `_roundPixels` field. A failure
there means that v-snap's code must change with the library.

## How It Is Laid Out

The tests run in a browser, and the browser talks to Node through Vitest's
browser commands. So the package has two sides. The messages between them
are defined once, in `src/protocol.ts`.

Both sides also use `src/image-name.ts`, which turns a test's name into
its image's name. The page names each image as its test runs. Node names
the image of a test that didn't run, so that its reference still counts as
used.

| Folder | What it holds |
| --- | --- |
| `src/index.ts` | What `v-snap` exports: `canvasTest`, `createCanvasTest`, `canvasFilmstrip`, `defineVsnapConfig` and the helpers for another renderer |
| `src/browser/` | The side that runs in the test page. `canvas-test.ts` creates every test function, from a definition of how to recognise and draw a view (`canvas-test-definition.ts`). `filmstrip.ts` creates every filmstrip function, from the same definitions. This side also loads the project's `vsnap.config.ts`, reads canvases, and sets the page up. The setup seeds random numbers, draws canvas text in the two test fonts or the project's own, and checks the calibration set |
| `src/pixi/`, `src/three/` | The support for Pixi and three.js, which `v-snap/pixi` and `v-snap/three` export: `pixiTest`, `pixiFilmstrip`, `pixiViews`, `getPixiRenderer`, `threeTest`, `threeFilmstrip` and `threeViews`. Only these folders import the libraries |
| `src/shared/` | Helpers that the test page and the support for Pixi and three.js share, such as the size budget |
| `src/node/` | The side that runs in Node. `v-snap/vitest` exports `vsnap()` and `vsnapProjects()` from here, which make the plugin, the project and the reporter. It also holds the layout, the browser commands, the PNG files, the comparison, the reporter, and the step that installs the browser. `cli.ts` is the `v-snap` command. `draw-files.ts` is what its `draw` does, and `upgrade-browser.ts` is what its `upgrade-browser` does |
| `src/browser/visual-tests/` | v-snap's own visual tests, and their references |
| `src/browser/calibration-images/` | The calibration set's references, in a folder for each set of browsers that draw them alike |
| `supported-browsers.json` | The browsers that v-snap can draw with |
| `scripts/` | The maintainers' scripts. They rewrite the calibration set's references, and put the published `package.json` in place while npm packs the package |
| `fixtures/` | The projects that the tests run on, described above, and the fonts of v-snap's own visual tests |
| `bench/` | The speed benchmark |
| `docs/` | The guides that the README links to, and the logo |

Each folder imports another through its index file, as everywhere in the
repository. The Node side differs in one way. It names each file with its
`.ts` extension, such as `'./commands.ts'`, and imports `'../protocol.ts'`
as a file. That is because Node runs that source itself, inside the
repository. Node needs whole file names, and can't import a folder through
its index file.

## How the Draw Command Works

`v-snap draw` runs Vitest too, with a project that it makes for the files that
it draws. If several calls cover them, each call has a project.

1. It puts the process in command mode (`command-mode.ts`). In that mode, each
   `vsnap()` or `vsnapProjects()` call in a config records its options, and
   doesn't add its project.
2. It loads each config from the first file upwards, until one has calls whose
   roots hold all the files (`open-vitest.ts`). It replaces that config's
   projects with its own, which have the calls' settings.
3. Each test in the page draws its view as usual, then sends the image to
   Node, in place of comparing it. The page also draws the image's
   labels, since Node can't draw text. A filmstrip sends an image for each of
   its frames, and records its change log (`change-log.ts`) with the test.
4. Once every test has run, it saves the images (`picture-folder.ts`), and
   keeps the old ones as the set called `last` if any of them changed.
5. It lays the images out on sheets, beside older ones if it was asked to
   (`create-sheets.ts` and `sheets.ts`), and prints what it did.

The project has a name of its own, such as `visual-draw`, so Vite keeps its
bundled libraries apart from the visual tests'. A bundle made for the one
would otherwise be used by the other.

## How the Upgrade Command Works

`v-snap upgrade-browser` moves a project to the newest browser in
`supported-browsers.json`. It draws every image twice, so that it can tell a
change that the browser made from one that the code made.

1. It opens Vitest as `draw` does, and plans what to do (`plan-upgrade.ts`). It
   works on the projects in the folder that it runs in, and on any others that
   share their `vsnap-browser.json`. It stops if git couldn't bring back every
   file that it might change.
2. It draws every image in the project's current browser (`draw-images.ts`), and
   compares each with its reference, as a run of the tests does. If any test
   fails, it stops, and lists the failures.
3. It draws them all again in the newest browser. This time, it compares each
   image with the one from step 2. The two come from the same machine and the
   same code, so only the browser can make them differ.
4. It writes each image that changed, however little, as its reference. It also
   writes `vsnap-browser.json`, and sheets of the changes
   (`compare-changes.ts`). It doesn't write to the project before this step, so
   stopping early leaves the project as it was.

Step 2 can fail because another browser drew a reference, such as after a merge
of a branch from before an upgrade. The command then draws that image in the
browser that drew its reference. If it matches there, the browser caused the
change, and the command updates the reference. If it doesn't, the code caused
it, and the test still fails. Then the command stops, whichever browser the
project uses.

## The Environment

The images come out the same on every machine only if every machine runs
the same browser, set up the same way. v-snap checks that before any test
runs, in `src/browser/calibration.ts`. It checks two things:

- **The browser's facts** are its build, its WebGL renderer, the locale, the
  time zone and the screen's scale. The build must be the one that v-snap
  chose for the project, and the rest are the same for every project
  (`src/node/commands.ts`).
- **The calibration set** is a set of small images. Each one exercises one
  way that drawing can differ between machines: shapes, images, text
  and WebGL shading and textures. Their references are in
  `src/browser/calibration-images/`, in the folder that the browser's entry
  in `supported-browsers.json` names.

If anything differs beyond the tolerance, the run stops with one error
that says what differs. That is clearer than every test failing for a
reason that nobody can see. It also names
the browser that v-snap chose, and the Playwright that started it.

Chromium's switches fix most of what differs between machines, and
`src/node/config.ts` lists them.

### The Project's Browser

A new build of Chromium can draw differently, and even a patch release of
Playwright can bring one: 1.65.1 moved from Chrome 158 to 159. But the build
alone decides the images, whichever version of Playwright starts it. So v-snap
accepts a range of Playwright versions, and chooses the browser itself.

- **`src/node/project-browser.ts`** decides which browser a project draws with.
  The project names it in its `vsnap-browser.json`. A project that has
  references but no file uses Chrome 158, which v-snap drew with before the
  file existed. A new project gets the newest browser, and the run that writes
  its first reference writes the file.
- **`src/node/browser-store.ts`** finds the browser on the machine, or installs
  it. If the project's Playwright comes with that browser, v-snap uses
  Playwright's copy. Otherwise, it keeps its own, in a `v-snap` folder inside
  the folder where Playwright keeps its browsers. It installs that one with the
  Playwright version that comes with it, through `npx`.
- **Each reference records the browser that drew it,** in a text chunk of its
  PNG file. An image that an upgrade doesn't change keeps its file, and so the
  older browser's name. If a test fails, and another browser drew its reference,
  **`src/node/upgrade-checker.ts`** asks git whether the last upgrade checked that
  reference. If it did, the message doesn't mention browsers. Otherwise, it names
  both, and the `upgrade-browser` command, which can tell whether the browser
  caused the failure.

To run the visual tests in another browser, set `VSNAP_BROWSER` to its version,
such as `VSNAP_BROWSER=161.0.8219.4`. It's for v-snap's own tests and scripts.
Projects name their browser in the file.

v-snap has a `vsnap-browser.json` of its own, which names the oldest browser that
it supports. So its `visual` project draws with that one, and its `browsers`
project with all the others. Keep the file, even if the repository has another one
above it. Otherwise, v-snap would use that one.

### Adding a Browser

1. Add the browser to the end of `supported-browsers.json`, with the version of
   Playwright that comes with it. Playwright's `browsers.json`, in
   `playwright-core`, gives the browser's version and revision. For
   `calibration`, start with the folder that the browser before it uses.
2. Run `npx vitest run -p browsers`, which draws the calibration set and v-snap's
   own visual tests in the new browser.
3. If the calibration images differ, give the browser a `calibration` folder of
   its own, named for it, such as `chrome-161`. Then run
   `npm run test:visual:calibration`, which writes the images, and look at each
   one.
4. Run `npm test`, and add a changeset that gives `v-snap` a minor version.
5. Let the visual tests' CI workflow run on Linux, Windows and macOS, whose
   images must match.

To drop an old browser, remove it from the list, and delete its `calibration`
folder if no other browser uses it. Name the browser that is now the oldest in
v-snap's own `vsnap-browser.json`. Dropping a browser is a breaking change. In
the changelog, name the last version of v-snap that can draw with both the old
browser and a newer one, so that projects can upgrade their browser there first.
Don't drop the browser that `DEFAULT_BROWSER_VERSION` names without a plan for
projects that have references but no `vsnap-browser.json`.

The Playwright version in `devDependencies` is only the one that this
repository installs. The repository's `playwright-releases` workflow
(`.github/workflows/playwright-releases.yml`) looks for a newer one weekly. When
one is out, it opens an issue, runs v-snap's tests and the Arcade's visual
tests with it, and comments with the results.

### The Test Fonts

Canvas text is drawn in the two test fonts, Source Sans 3 and Source Code
Pro. They are under the SIL Open Font License, whose text is beside them.

v-snap's own visual tests register fonts of their own, from
`fixtures/fonts/`, which the published package leaves out. They are small
static faces cut from the two test fonts, and the one that the tests use
as a family of its own is monospaced, unlike the sans-serif test font, so
the images show which font drew. The fixtures' README says how they were
made.

## The Speed Benchmark

`npm run bench` checks the speed figures that the README gives. It writes
1000 tests of Pixi views, in 100 files, into `.vitest/bench/`, in two
ways. One way uses v-snap's `pixiTest`. The other is how a project would
write them without v-snap: it draws on a canvas in the page, and checks it
with Vitest's own `toMatchScreenshot`. Both ways run in the same browser,
launched with the same settings. The screenshot tests run twice. One run
uses Vitest's defaults, which run several files at once, each in a page of
its own. The other runs one file at a time.

The script runs each way once to write the reference images. Then it times
three runs of each way, taking turns, and prints the medians. Each timed
run compares every image with its reference, and every test must pass.
`--files`, `--tests` and `--runs` change the numbers, such as
`npm run bench -- --files 10 --runs 1` for a quick check. With the
defaults, it takes about 20 minutes, most of it in the screenshot tests.
The results are also written to `.vitest/bench/results.json`.

The views are in `bench/views.ts`. Close other work while the benchmark
runs, since a busy machine slows each way by a different amount.

## Building and Publishing

Inside this repository, nothing needs building. The entry points and the
command in `package.json` name the TypeScript source, and a Vitest config imports
`v-snap/vitest` by name, as the root's does.

Node won't run TypeScript inside `node_modules`, so the published package
is built. `npm pack` and `npm publish` both run `prepack` first, in two
steps:

1. tsdown builds the package into `lib/`, as one JavaScript file and one
   declaration file for each module.
2. `scripts/publish-manifest.ts` puts in place a `package.json` whose
   entry points and command name those files. Then it checks the package with publint
   and attw, packed as npm will pack it.

`postpack` puts the repository's `package.json` back once the tarball is
made, even when a publish fails. npm sends the registry its own copy of
`package.json` after packing. So the registry's copy names the source,
while the tarball's copy, which installs use, names `lib/`.

The folder isn't named `dist`, because Vite leaves files under `dist` out
of its scan for libraries, and v-snap's setup file must be scanned.

Vite never bundles v-snap's page code, in a project or here. The setup
file loads that code by path, and the tests load it by name. If Vite
bundled it, it would load twice: once for the setup, and once in the
bundle for the tests, which would also hold a copy of the project's
`vsnap.config.ts`. So v-snap's project leaves its entry points out of
Vite's bundling, and names the libraries that its page code imports
instead. To check that a change keeps this working, pack the package,
install the tarball in a scratch project outside the repository, and run a
few tests there.

v-snap is released from this repository with Changesets, on a version of
its own, so a change file names `v-snap` alone. The repository's
[`.changeset/README.md`](../../../.changeset/README.md) says how a release
goes.
