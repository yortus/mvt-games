# Troubleshooting

Each item below starts with the opening words of a message that you might
see, from v-snap, Vitest or Vite, or with a problem that you might notice.
Then it says what usually causes it, and how to fix it. In a quoted
message, `...` stands for a part that changes, such as a file name.

- **"This machine is not the visual tests' reference environment ..."**
  Before any test runs, v-snap checks that this browser draws exactly as
  it should. It reads the browser's fingerprint, which names its exact
  build, and draws a few calibration images, which are small pictures with
  known pixels. One of these checks failed, so no test was compared.
  v-snap starts the browser itself, so this shouldn't happen on any
  machine. Please report it, with the message and the images that it names.
- **"vsnap-browser.json is missing."** Some of your references were drawn
  by another browser than v-snap uses for a project without the file. The
  file was probably never committed. Commit it on the machine that has it,
  or write it with the contents that the message gives.
- **"This version of v-snap can't draw with Chrome ..."** Your
  `vsnap-browser.json` names a browser that your installed v-snap doesn't
  support. If a teammate moved to a newer browser, install the version of
  v-snap that they used, which `npm ci` does if they committed it.
- **"v-snap couldn't install the browser that it draws with ..."** The first
  run on each machine downloads the browser, and that failed. It may need
  access to npm's registry as well as Playwright's downloads. The message
  says which, and gives the command that failed, for you to try by hand.
  If you use a mirror for Playwright's downloads (`PLAYWRIGHT_DOWNLOAD_HOST`),
  v-snap uses it too.
- **"Chrome ... drew the reference, and Chrome ... drew this image."** An older
  browser than your project's drew a failed test's reference, and your last
  browser upgrade may not have checked it. So the browser may have changed the
  image, or your code may have. `npx v-snap upgrade-browser` finds out which, as
  [After Merging an Older Branch](upgrading-the-browser.md#after-merging-an-older-branch)
  explains. Without git, that command can't run, so look at the diff. A browser
  usually changes only a few pixels, and by a little.
- **"The visual tests ... run in Playwright's headless Chromium, ... but
  this page runs in another browser."** The browser opened in a window (a
  headed run, as with `--browser.headless=false`), or your config names
  another browser. Any other browser draws different images, so run the
  visual tests headless.
- **"... poses ..., which is not ..."** The pose returned a view that the
  test function can't test, such as a Pixi container in a `canvasTest`.
  Use the test function for the view's renderer, which
  [Choosing a Test Function](renderers.md#choosing-a-test-function) lists.
  If the view is already of the right type, your project may have two
  copies of Pixi or three.js, since each copy has classes of its own
  (`npm ls pixi.js` lists them).
- **"... has no default export."** v-snap reads your config from the
  default export of `vsnap.config.ts`, and this file has none. Export the
  config as the default, such as with `export default config`.
- **"v-snap's vsnapConfig option names ..., which doesn't exist."** The
  path in the `vsnapConfig` option is wrong. It's relative to v-snap's
  `root` option, which is Vitest's root unless you set it.
- **"Failed to import test file" for v-snap's setup file.** Your
  `vsnap.config.ts` threw an error while the test page loaded it. Vitest
  shows that error's own message after this one.
- **"v-snap couldn't load its test font."** Vite refused to serve a file
  from v-snap's package. That usually happens when v-snap is installed
  outside your project's folder. Add v-snap's folder to Vite's
  `server.fs.allow` list.
- **"v-snap's fonts option gives ... the file ..., which doesn't exist."**
  A path in the `fonts` option is wrong. It's relative to v-snap's `root`
  option, which is Vitest's root unless you set it.
- **"... which isn't a font file that v-snap can read."** The file in the
  `fonts` option isn't OpenType, TrueType, WOFF or WOFF2, or it's damaged.
  The rest of the message says what fontkit, which reads the files, made
  of it.
- **"... which is a collection of fonts."** A `.ttc` or `.dfont` file
  holds several fonts, and a path can't say which one to use. Give a file
  that holds one font, such as one that a font tool takes out of the
  collection.
- **"v-snap couldn't load the font file for ..."** The test page couldn't
  fetch a file in the `fonts` option. v-snap lets Vite serve each font's
  folder, so this is rare. Check that the file is still there, and that
  your Vite config doesn't deny its folder (`server.fs.deny`).
- **"The actual image ... is blank."** The view drew nothing inside the
  image. It may need a [`prepare`
  step](renderers.md#preparing-and-disposing-of-views), or, for three.js, a
  camera that looks at it. If the view is meant to be a single colour, set
  `canBeBlank: true` in the test's options.
- **"The view in ... asks for fonts that visual tests can't draw."**
  v-snap draws canvas text only in fonts that it has the files of, so that
  every machine draws it alike. A font list in your view names no family
  that you registered or that v-snap can swap for one of its own. Register
  the family's font files with the
  [`fonts` option](configuration.md#your-own-fonts), and v-snap draws the
  text in them. Or end each font list with `sans-serif` or `monospace`,
  and v-snap draws the text in its own font of that kind.
- **"... poses undefined."** The test's pose returned nothing. A pose with
  a block body, `() => { ... }`, needs to end with `return` and its view.
- **"Image ... has the reference ..., whose name differs ... only in
  case."** A test was renamed, and only the case of its name changed.
  macOS and Windows find the old reference anyway, because their file
  systems ignore case, but Linux doesn't. Run the file with `-u`, which
  renames the reference.
- **"The reference image ... is a Git LFS pointer."** Your checkout has
  Git LFS's small pointer files in place of the images. Run
  `git lfs pull`, or check out with Git LFS, such as with `lfs: true` in
  `actions/checkout`.
- **"Image ... matches its reference, ..., but the reference carries no
  pixel hash."** v-snap stores a hash of each reference's pixels inside
  the PNG file, so that a run can trust the file without decoding it. A
  similar message says that the hash is wrong. Something other than
  v-snap wrote or changed the reference, such as an image optimiser. This
  run writes no references, as in CI, so it can't fix it. Run the tests
  outside CI, or with `-u`, which adds the hash, and commit the reference.
- **"... and ... have one reference image."** Two tests in one file have
  names that differ only in punctuation or case, so each would overwrite
  the other's reference. Rename one of them.
- **"No test uses this reference."** A test was renamed or deleted, and
  its old reference is still committed. This run writes no references, as
  in CI, so it doesn't delete it. Run the visual tests outside CI, which
  deletes it, and commit the deletion.
- **"v-snap: --project ... leaves out the visual tests."** The `vsnap()`
  plugin runs as part of your config's own tests, such as the `unit`
  project, and adds v-snap's project from there. Your `--project` filter
  left those tests out, so the plugin never added v-snap's project, and
  Vitest then says that no projects matched. To run only the visual tests,
  filter by file path instead. The message names the globs that v-snap
  finds them with. With the default globs, that's `vitest visual-tests/`.
  To pick v-snap's project by name, list it with `vsnapProjects()`
  instead, as
  [Configuration](configuration.md#listing-v-snaps-project) shows.
- **"v-snap's root is the folder that Vitest runs in, ... but Vitest's own
  root is ..."** `vsnapProjects()` finds your visual test files from the
  folder that Vitest runs in, but Vitest's root is somewhere else. That
  happens with `vitest --root`, or with a config in another folder. Pass
  the root yourself, such as `vsnapProjects({ root: import.meta.dirname })`.
- **"... is not exported under the conditions ["node", ...]", from
  `vitest list` or an editor's test explorer.** To list a file's tests,
  Vitest loads it in Node without running it. It resolves the file's
  imports the way a server does, with `ssr.resolve.conditions`. If you add
  conditions to `resolve.conditions`, add them to
  `ssr.resolve.conditions` too.
- **A test passes locally but fails in CI as new.** Its reference image
  wasn't committed. By default, a test file's references sit beside it,
  named for its stem, which is its name without `.test.ts` or
  `.test.tsx`. For example, `hud-view.test.tsx` has references such as
  `hud-view.at-the-start.png`. Commit them.
- **A test passes in the usual order but fails in a shuffled run, or
  after you add a test before it.** Its image depends on the tests that
  ran before it. Something that they left behind reaches it, such as
  changed global state, a cached texture, or the count of objects that
  the page has made. Vitest prints a shuffled order's seed, and
  `--sequence.seed=<seed>` repeats that order. To narrow it down, add
  `-t` with a pattern that matches several tests' names, such as
  `-t "at the start|game over"`. Those tests alone then run, in the same
  order. The first three
  [rules for tests](limits-and-rules.md#rules-for-tests) list the usual
  causes.
