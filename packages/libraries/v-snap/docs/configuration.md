# Configuration

v-snap adds a project to Vitest, and `vitest.config.ts` is where you set it
up. This page covers that project and its options. v-snap has a second
config file, `vsnap.config.ts`, which you only need if you want to set
options for every Pixi or three.js test. [Options for Every
Test](renderers.md#options-for-every-test) covers that one.

- [v-snap's Project](#v-snaps-project)
- [Listing v-snap's Project](#listing-v-snaps-project)
- [What the Project Inherits](#what-the-project-inherits)
- [Options](#options)
- [Your Own Fonts](#your-own-fonts)
- [Checks When the Config Loads](#checks-when-the-config-loads)
- [Where Files Go](#where-files-go)
- [Changing Layout](#changing-layout)
- [Where a Failed Test's Images Go](#where-a-failed-tests-images-go)

## v-snap's Project

v-snap's tests run in a Vitest project of their own, beside your unit
tests. A Vitest project is a group of test files with its own settings.
That's what lets the visual tests run in a browser while your unit tests
stay in Node. The project is named `visual`, unless you name it yourself.
Vitest runs it after your other projects, in a group of its own (Vitest's
`sequence.groupOrder`).

You add it with the `vsnap()` plugin, as
[Getting Started](getting-started.md#an-example) shows. v-snap's options
go in the call. Here, `react()` stands for the plugins that your views
need:

```ts
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { vsnap } from 'v-snap/vitest';

export default defineConfig({
    plugins: [react(), vsnap({ maxPixels: 1_000_000 })],
    test: { environment: 'jsdom', setupFiles: ['./test-setup.ts'] },
});
```

When Vitest starts, the plugin does three things:

- **It adds v-snap's project to the run.** The project brings v-snap's
  reporter with it, which prints the visual tests' summary and checks the
  reference images. So you don't need to add anything else.
- **It leaves the visual test files out of your config's own tests,** by
  adding v-snap's `include` globs to their `exclude`. If your config lists
  its projects, the plugin does this for each project listed inline.
- **It names your unit tests `unit`,** if your config is a flat config
  (one with no `test.projects` list) and doesn't name them already. Then
  `vitest -p unit` runs them alone.

The plugin works through the projects that Vitest starts with, since
Vitest calls a plugin only through a project that carries it. A project in
a config file of its own, such as one that a glob like `'packages/*'`
names, doesn't carry the plugin. So it must leave out the visual test
files itself. And if every project is in a file of its own, the plugin
never runs, and the visual tests are silently missing. In that case, list
v-snap's project with `vsnapProjects()` instead, as the next section
shows.

`vitest` runs every test. To run only the visual tests, give Vitest part
of their paths, since it runs the test files whose paths contain what you
give it. With v-snap's default `include`, the visual tests are in
`visual-tests` folders, so `vitest visual-tests/` runs them alone. If you
changed `include`, use a part of the paths that your visual test files
share.

You can't pick the plugin's project by name with Vitest's `-p`
(`--project`) filter. That's because the plugin adds it from inside your
config's own projects. A filter such as `-p visual` leaves those projects
out, so the plugin never runs, and Vitest finds nothing to run.
Vitest then stops, and says that no projects matched the filter. v-snap
usually explains first, and suggests filtering on the paths instead. It
can't explain when it can't tell which projects carry the plugin, such as
when one of them has no name. If you want to pick v-snap's project by
name, list it yourself, as the next section shows.

## Listing v-snap's Project

If your config lists its projects, you can list v-snap's project there
too, with `vsnapProjects(options)`. It returns the project in an array,
which is empty until you have a visual test file. This suits a monorepo
that wants to see every project in one place, or to pick v-snap's project
by name, as `vitest -p visual` does. It's also what to use when all your
projects are in config files of their own.

```ts
import react from '@vitejs/plugin-react';
import { configDefaults, defineConfig } from 'vitest/config';
import { vsnapProjects } from 'v-snap/vitest';

export default defineConfig({
    plugins: [react()],
    test: {
        projects: [
            {
                extends: true,
                test: {
                    name: 'unit',
                    exclude: [
                        ...configDefaults.exclude,
                        '**/visual-tests/*.test.{ts,tsx}',
                    ],
                },
            },
            ...vsnapProjects(),
        ],
    },
});
```

The unit project has `extends: true`, so it keeps the config's plugins,
as v-snap's project does. Vitest's default `include` matches the visual
test files too, so the unit project must leave them out itself. They run
in v-snap's project instead.

Use either `vsnap()` or `vsnapProjects()` for a set of visual tests, not
both.

## What the Project Inherits

v-snap's project inherits the config that adds it, as Vitest's
`extends: true` does. So your views compile with the same plugins and
aliases as the rest of your project. It also gets settings such as `alias`
and `server` from your config's `test` block.

Your unit tests' own settings don't reach v-snap's project. It keeps its
own `include`, `exclude`, `setupFiles` and `browser`, and drops the
config's `includeSource`, `environment` and `environmentOptions`. Without
this, Vitest would join your lists to the project's own. Then the project
would pick up your unit test files, and a setup file written for Node or a
simulated DOM would fail in the browser page. Your `browser`
settings would also run each visual test a second time, in a browser that
v-snap didn't set up.

A `globalSetup` in your config's `test` block runs once for the whole
run, in Node. Vitest never passes a root config's `globalSetup` on to the
projects that inherit it. So a server that it starts for your unit tests
isn't started again for v-snap's project.

## Options

`vsnap(options)` and `vsnapProjects(options)` take the same options, and
every option is optional.

| Option | What it sets |
| --- | --- |
| `name` | The project's name. The default is `visual` |
| `root` | The folder that the other paths are relative to, and that holds `vsnap.config.ts`, if you have one. With `vsnap()`, the default is Vitest's root, and a relative `root` is relative to it. With `vsnapProjects()`, the default is the folder that you run Vitest in, and a relative `root` is relative to that. If Vitest's root is elsewhere, such as with `vitest --root`, the run stops and asks you to set it, such as `root: import.meta.dirname` |
| `include` | Globs for your visual test files. See [Where Files Go](#where-files-go) |
| `exclude` | Globs for files that `include` matches but that aren't visual test files, such as fixtures. The default is none |
| `referencePath` | The path template for each reference image. See [Where Files Go](#where-files-go) |
| `maxPixels` | The size budget, which is the most pixels an image may have. It keeps your references small and your tests quick. A smooth view over the budget is drawn at half its size, or a quarter, and so on, until it fits. Detail finer than an image pixel is then averaged away, and the run's summary lists the image. Pixel art, and a canvas that a pose drew itself, always keep their full size, so their tests fail when they're over the budget. The default, `DEFAULT_MAX_PIXELS`, is 500,000 |
| `viteConfig` | A Vite config for v-snap's project to extend, in place of the config that adds it. Use it in a monorepo whose views need a package's own Vite config |
| `vsnapConfig` | Your `vsnap.config.ts`, which runs in the test page and sets [options for every test](renderers.md#options-for-every-test). By default, v-snap uses the `vsnap.config.ts` in the root, or `vsnap.config.mts`, `.js` or `.mjs`, if there is one. Naming it shows anyone reading `vitest.config.ts` where the rest of v-snap's settings are |
| `fonts` | Your own font files for canvas text, by family name. See [Your Own Fonts](#your-own-fonts). The default is none, and canvas text is drawn in v-snap's own fonts |

In a monorepo, you can add a v-snap project for each package that has
visual tests, each with its own `root` and `name`. Use a `vsnap()`
plugin for each package, or a `vsnapProjects()` call for each, all in one
config. Two packages can also share a root, if their `include` globs
don't overlap. If a test file matches the globs of two of them, the run
stops.

## Your Own Fonts

v-snap draws canvas text in its own fonts, Source Sans 3 and Source Code
Pro, so that every machine draws it alike. If your game draws its text in
fonts of its own, register their files with the `fonts` option, and text
that asks for them is drawn in them. That way the images look like your
game, and a line that doesn't fit in your font doesn't fit in the image
either.

```ts
export default defineConfig({
    plugins: [vsnap({
        fonts: {
            MyTitleFont: 'assets/fonts/my-title-font.woff',
            MyGameFont: [
                'assets/fonts/my-game-font-regular.woff',
                'assets/fonts/my-game-font-bold.woff',
            ],
            MyScoreFont: {
                src: 'assets/fonts/my-score-font.woff',
                weight: 900,
            },
        },
    })],
});
```

Each key is a family name, as your font lists ask for it, matched in any
case, as CSS matches it. Each value is one font file, a list of files for
the family's faces, or a face with its `src` and its `weight` or `style`.
The paths are relative to v-snap's `root`. v-snap reads each face's weight
and style from its file, so you only need `weight` or `style` if the file
is wrong, or if you use a face as another weight. A variable font covers
the range of its weight axis. Files may be OpenType, TrueType, WOFF or
WOFF2, with one font in each. They may come from an npm package, such as
`node_modules/@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2`.

v-snap draws your fonts in the same way as its own. It lays the text out
itself, from the font file, and draws each letter as a shape. The file is
the same on every machine, since it's in your repository, so the images
still match everywhere.

- **The first family that v-snap can draw wins.** v-snap looks through
  your font list in order. A registered family is drawn in its font, and a
  family that v-snap knows, such as Arial or `sans-serif`, in v-snap's
  own. So `'MyGameFont, sans-serif'` is drawn in MyGameFont, but
  `'Arial, MyGameFont'` is drawn in v-snap's sans-serif font, as a browser
  with Arial would draw it. A font list that names a registered family
  doesn't need a generic family at the end.
- **A face is picked as a browser picks one.** v-snap uses CSS's own rule
  for font matching. Italic faces are used for italic text, if the family
  has any. Then a face that covers the weight asked for is used, or else
  the nearest weight, by CSS's rule. For text from 400 to 500, heavier faces
  up to 500 come first. For lighter text, lighter faces come first, and
  for heavier text, heavier faces do. Italic text in a family with no
  italic face uses a variable font's `ital` or `slnt` axis if it has one,
  and is slanted otherwise.
- **Bold isn't faked.** A browser thickens the letters of a family with no
  bold face when bold text asks for one. v-snap doesn't, so the text is
  drawn in the nearest face it has. Register the bold file, and bold text
  uses it.
- **Characters a font lacks fall back,** as in a browser. Each character
  that your font doesn't have is drawn in the next registered family in
  the list, then in v-snap's own font for the list's generic family
  (sans-serif if there's none). A character that none of them have is drawn
  as a box with its code point inside.

You can also register `sans-serif` and `monospace`. Your font then takes
the place of v-snap's own for that generic family, and for every system
font that v-snap draws in it, such as Arial or Consolas. So a project
whose views ask only for `sans-serif` can still be drawn in its own font.
The other generic families, such as `serif` and `cursive`, can't be
registered.

**Font licences.** Registering a font puts its file in your repository,
and serves it to a test page on your own machine. If your game ships the
font, its licence usually covers that, but some licences limit copies, so
check yours.

## Checks When the Config Loads

When the config loads, v-snap checks your `vsnap.config.ts`, if you have
one. It reads the file as text, without running it, since the file is
meant to run in the test page. If the file doesn't have a default export,
the run stops, because v-snap reads its config from that export.

It also reads each file in the `fonts` option, before the browser starts.
A file that is missing, isn't a font, or holds a collection of fonts stops
the run, and so do two family names that differ only in case. The error
names the family, so you can find the line.

## Where Files Go

Two options say where you keep your visual test files and their reference
images. Both are relative to the root.

- **`include`** is a list of globs for the test files. The default,
  `DEFAULT_INCLUDE`, is `['**/visual-tests/*.test.{ts,tsx}']`.
- **`referencePath`** is a template for each reference image's path. The
  default, `DEFAULT_REFERENCE_PATH`, is
  `'{testFileDir}/{testFileStem}.{imageName}.png'`.

Here's what each of the template's variables gives, for a test named
`at the start` in `src/hud/visual-tests/hud-view.test.tsx`:

| Variable | What it gives | Example |
| --- | --- | --- |
| `{testFileDir}` | The test file's folder | `src/hud/visual-tests` |
| `{testFileName}` | The test file's name | `hud-view.test.tsx` |
| `{testFileStem}` | The name without `.test` or `.spec` and its extension | `hud-view` |
| `{testFilePath}` | The test file's path | `src/hud/visual-tests/hud-view.test.tsx` |
| `{imageName}` | The test's image name, made from its full name | `at-the-start` |

So by default, a view's folder looks like this:

```
src/hud/
  hud-view.tsx
  visual-tests/
    hud-view.test.tsx
    hud-view.at-the-start.png
    hud-view.a-high-score.png
    poses.ts
```

If two test files in one folder have the same stem, such as
`hud-view.test.ts` and `hud-view.test.tsx`, they would share their images.
So v-snap leaves the second one out, and says why. The visual tests then
fail until you rename one of them.

In VS Code, you can fold each test file's images under it in the explorer,
which keeps a busy folder easy to scan. Add these settings:

```json
"explorer.fileNesting.enabled": true,
"explorer.fileNesting.patterns": {
    "*.test.tsx": "${capture}.*.png",
    "*.test.ts": "${capture}.*.png"
}
```

A template must follow these rules, or the run stops when the config
loads:

- It uses only the variables in the table above.
- `{imageName}` appears once, in the file name.
- The file name ends in `.png`.
- The path is relative to the root, and stays inside it.

Two other layouts are common.

```ts
// Tests beside their views, with each test file's reference images in a
// folder of their own:
//   src/hud/hud-view.visual.test.tsx
//   src/hud/__references__/hud-view.visual.test.tsx/at-the-start.png
vsnap({
    include: ['**/*.visual.test.{ts,tsx}'],
    referencePath:
        '{testFileDir}/__references__/{testFileName}/{imageName}.png',
});

// Every reference image in one folder, which mirrors the source tree:
//   visual-references/src/hud/visual-tests/hud-view.test.tsx/at-the-start.png
vsnap({ referencePath: 'visual-references/{testFilePath}/{imageName}.png' });
```

Your unit tests must leave out the visual test files. The `vsnap()`
plugin adds the `include` globs to their `exclude` for you. With
`vsnapProjects()`, add them yourself: `'**/visual-tests/*.test.{ts,tsx}'`
for the default layout, or `'**/*.visual.test.{ts,tsx}'` for the first
layout above.

Keep your other PNGs out of the places where the reference path puts
references. With the default layout, that means a PNG beside a test file
whose name starts with the file's stem and a dot. If a test's image had
that name, the test would compare its actual image with that PNG.

v-snap tells its reference images apart from your other PNGs in two ways.
First, each reference carries a hash of its pixels. Second, it must be at
a path where the reference path would put an image of one of your test
files. This has these effects:

- When you delete a test file, its images still belong to it, as long as
  the `include` globs would match it. So they count as unused, and a run
  outside CI deletes the ones that git tracks.
- A template without `{testFileName}`, `{testFileStem}` or
  `{testFilePath}` can't say which test file an image belongs to. So an
  image counts as a reference only in a folder that holds a test file.
  When you run only some test files, v-snap checks only the images that
  no other test file could own.
- The check for unused references never deletes a PNG without a hash. It
  also leaves alone a copy of a reference in another folder, such as
  `docs`, and the images of another `vsnap()` or `vsnapProjects()` call's
  tests.

One more file goes in the root: `vsnap-browser.json`, which names the browser
that draws your images. v-snap writes it, and you commit it. If the root
doesn't have one, v-snap uses the nearest one in the folders above, up to the
top of the git repository. So the packages of a monorepo can share it.
[The Browser](getting-started.md#the-browser) says more.

## Changing Layout

To change the layout, change the options, then run the visual tests once
with Vitest's `-u` flag. Each test writes its reference image at the new
path, with the same pixels as before. The run leaves the old files alone,
since the new layout would never put a reference there. Once you've
checked the new references, delete the old files by hand.

## Where a Failed Test's Images Go

When a test fails, v-snap writes its actual image to `.vitest/vsnap/` at
the root of your repository. If the image changed but kept its size, a
diff goes beside it. The folders there mirror the reference's path, so
you can find a test's images easily. The
[sheets of the changed images](running-tests.md#sheets-of-the-changed-images)
go in a `changes` folder there. Outside a git repository, the
`.vitest/vsnap/` folder is in the folder that you run Vitest in. Add
`.vitest/` to `.gitignore`, so that you don't commit these images.

The failure points at the line that declares the test in its file, just
as a failed assertion points at its line. If the pose (the
function that arranges your view for the test) threw an error, the
failure points at the pose's own code instead.
