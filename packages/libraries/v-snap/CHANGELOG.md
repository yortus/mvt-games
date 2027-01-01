# v-snap

## 0.12.0

### Minor Changes

- 8a5deca: **`v-snap draw` can draw several files in one run.** Name them all, as in `npx v-snap draw src/hud/hud-view.test.tsx src/map/map-view.test.tsx`. The browser starts once for all of them, and each file still has sheets of its own. This also makes it quick to see a change to many views beside their reference images, with `--beside reference`.
  
  **The end of the output now says what matters most.** It has a line for each pose or file that failed, with its error, then the images to open. So you still see them if you shorten the output, such as with `tail`.
  
  **Output that goes to a file or another program doesn't have colour codes.** Vitest colours its errors on Windows even then. This applies to `v-snap upgrade-browser` too.
- e3436bb: **A test run now shows you every image that it changed.** When images fail because they changed, or `-u` updates them, the run lays them out on a sheet. Each has its reference, its new image, and the changed pixels marked. A small change is enlarged. The output ends with a list of the changes, and the paths of the sheets to open. They are in `.vitest/vsnap/`, so a CI job that uploads that folder uploads them too. A run without changes deletes the last run's sheets.
  
  **Sheets are quicker to make.** `v-snap draw` and `v-snap upgrade-browser` save theirs the same way, and their files are a little larger.

## 0.11.2

### Patch Changes

- ea80438: **The `fonts` option can use a font from an npm package with a scope**, such as `node_modules/@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2`. The `@` in the folder's name made the test page ask for the wrong file, so the run failed with `v-snap couldn't load the font file for ...`, and a 404.
- ea80438: **A variable font in a WOFF2 or WOFF file now works in the `fonts` option.** v-snap read the file as the config loaded, but any text that the font drew failed with `Cannot read properties of undefined (reading 'tables')`, and you had to convert the font to TTF. Now you can register the file as it is, such as one from an `@fontsource-variable` package.
  
  To unpack WOFF2, v-snap has a new dependency, `woff2-encoder`, which holds Google's own WOFF2 decoder. The test page loads it only if you register a variable WOFF2 font.

## 0.11.1

### Patch Changes

- d1d08a3: **The sheets from `npx v-snap upgrade-browser` now mark the pixels that changed.** A new browser often changes only a few pixels, by so little that before and after look the same. So beside them, a third picture shows the image dimmed, with each changed pixel in red, or in dark yellow if it changed by too little to fail a test.
- e615c77: **After a browser upgrade, an ordinary failure no longer mentions browsers.** An image that the upgrade didn't change keeps its reference, which still names the older browser. So if you changed that view later, the failure's message suggested that the browser might be the cause. Now v-snap asks git whether the upgrade checked the reference, and mentions browsers only if it may not have, such as after you merge an older branch.
  
  If git can't say, as in a CI checkout without the history, the message says that your code is the likely cause. Without a git repository, it no longer suggests `npx v-snap upgrade-browser`, which needs one.

## 0.11.0

### Minor Changes

- 2567ccb: **Your project now names the browser that draws its images, and it changes only when you decide to.** Before, each version of v-snap needed one exact version of Playwright, which chose the browser. So an upgrade could fail your visual tests, though your code hadn't changed.
  
  - **`vsnap-browser.json` names the browser.** In a new project, the run that writes the first reference image writes it, and you commit it. If your project already has references, its images stay the same: v-snap keeps drawing with Chrome 158, as 0.9 and 0.10 did.
  - **`npx v-snap upgrade-browser` moves your project to a newer browser,** which is Chrome 161 in this version. First it checks that every image matches its reference in your current browser. Then it draws them all again in the new one, so you know that the browser made any change, and not your code. It updates the references that changed, and shows them before and after.
  - **It also helps after a merge.** If a test fails because its reference came from a branch that used an older browser, the command works out whether the browser or your code changed the image. It updates the reference if it was the browser.
  - **v-snap works with any version of Playwright from 1.65, below 2.** You can use the version that your other tests need. If your `package.json` lists `playwright` at an exact version for v-snap's sake, you can change it.
  - **v-snap installs the browser itself,** the first time that a machine needs it. If your CI keeps Playwright's browser in a cache, change the cache's key to use `vsnap-browser.json`, and remove the step that installs the browser. [In CI](https://github.com/yortus/mvt-games/blob/main/packages/libraries/v-snap/docs/running-tests.md#in-ci) has an example.
  
  See [Upgrading the Browser](https://github.com/yortus/mvt-games/blob/main/packages/libraries/v-snap/docs/upgrading-the-browser.md).

### Patch Changes

- 2567ccb: **`v-snap draw --beside last` now reports the whole area that changed.** It counted every pixel that changed, but gave an area that left out those that changed by only a level or two. So it could say that 5 pixels changed, in an area of 1.

## 0.10.0

### Minor Changes

- 2d82321: **`npx v-snap draw <file>` shows you what your views look like, without a test.** It draws every view that a visual test file poses, and saves the pictures side by side on a labelled sheet. It never tests them, or writes reference images. It's for looking at a view while you work on it, and it suits AI agents especially.
  
  - Draw a visual test file that you have already, or a throwaway file in `.vsnap/`, which git ignores.
  - `-t` chooses the pictures by name, `--crop` shows a part of each one, and `--zoom` enlarges them.
  - `--beside last` shows each picture beside the one from before your latest change, and names the pictures that didn't change. `--beside reference` shows the tests' reference images, and `--keep <name>` keeps a set of pictures to compare with later.
  - `pixiFilmstrip`, `threeFilmstrip` and `canvasFilmstrip` draw an animation, or a stretch of play, as still frames on a sheet, at regular times or at moments that the pose chooses. A log of what changed on every tick shows what happens between the frames, such as a flicker.
  - What a pose writes with `console.log` is printed under its picture's name.
  
  See [Looking at Views](https://github.com/yortus/mvt-games/blob/main/packages/libraries/v-snap/docs/looking-at-views.md).

### Patch Changes

- b174896: **A run no longer deletes the reference images of a test file that never ran.** If the test page didn't start, or crashed partway, v-snap took the references of the files it hadn't reached for unused ones, and deleted those that git tracks. Now it keeps the references of every file that didn't finish, and the summary says so. It also deletes nothing in a run with unhandled errors, and lists the references that seem unused instead.

## 0.9.0

### Minor Changes

- 697f9ca: **BREAKING:** v-snap now only tests views that are drawn on a canvas, and each renderer has a test function of its own. Your Pixi, three.js and canvas reference images stay as they are, but you need to change your tests and your config.
  
  **HTML support is removed.** `htmlTest`, `htmlViews` and the plugin's `viewport` and `colorScheme` options are gone. Here's why:
  
  - **HTML tests couldn't show text.** Each system draws HTML text in its own way, and no setting inside the browser makes it the same. So v-snap drew it blank, and an HTML image left out most of what a page shows. Canvas text doesn't have this problem, because v-snap draws it itself.
  - **They were much slower.** An HTML view can only be seen in a screenshot, which takes several times as long as reading a canvas.
  - **They made canvas tests harder to use.** Supporting both took a second Vitest project, a rule that each file holds only one kind of test, and options that did nothing for a canvas.
  
  To keep your HTML tests, move them to Vitest's `toMatchScreenshot`, which shows real text and keeps a set of references for each system. Or stay on v-snap 0.8.
  
  **Each renderer has its own test function.** `pixiTest`, from `v-snap/pixi`, tests a Pixi view, and `threeTest`, from `v-snap/three`, tests a three.js view. `canvasTest` now only tests a canvas that your pose drew itself. Before, `canvasTest` tested every renderer's views, so TypeScript had to learn from your config which ones your project used. That took a `Register` declaration in every project, and `bindCanvasTest` in a monorepo. Now the function's name says what your pose returns, so `Register`, `bindCanvasTest`, `defaultKind` and the `kind` option are all gone.
  
  To upgrade:
  
  1. In tests of Pixi views, import `pixiTest` from `v-snap/pixi`, and call it in place of `canvasTest`.
  2. In tests of three.js views, import `threeTest` from `v-snap/three`, and call it in place of `canvasTest`. Remove `kind: 'three'` from their options. If you set `width`, `height` or `camera` in `threeViews()`, move them into a constant that your tests share, since each test now gives its own.
  3. In `vsnap.config.ts`, remove `defaultKind`, `htmlViews()` and the `declare module` block, and export `defineVsnapConfig({ views: [...] })` as the default. If that leaves `pixiViews()` or `threeViews()` without options, you can delete the file.
  4. If you listed a `CanvasViewKind` of your own, pass the same functions to `createCanvasTest`, with a `viewName` in place of `kind`. It returns a test function, which your tests import.
  5. If you pick v-snap's projects by name, use the new name. Each `vsnap()` or `vsnapProjects()` call now makes one project, named `visual` by default, where it used to make `visual-canvas` and `visual-html`.
  6. Run the visual tests. An image that changed is a bug in v-snap, so please report it.
  
  This version also adds a few things:
  
  - `vsnap.config.ts` is optional. Without one, every view is drawn with the defaults. The run's summary names the config that it used, or says that it didn't find one.
  - `createCanvasTest` creates a test function for any other renderer.
  - A test can be declared under any name, or through a helper function of your own, since v-snap no longer searches each file's text for `canvasTest(`.
  - One test file can test views of several renderers.

### Patch Changes

- 2b30ea2: A new install of v-snap works again. v-snap allowed any patch release of Playwright 1.65, but 1.65.1 moved to a new build of Chromium. So npm installed a browser that v-snap doesn't know, and every run stopped with "This machine is not the visual tests' reference environment".
  
  v-snap now needs exactly Playwright 1.65.0, since any new version can bring a new browser. npm installs it for you. If your `package.json` lists `playwright` itself, set it to that version with `npm install --save-dev --save-exact playwright@1.65.0`. No reference image changes.

## 0.8.1

### Patch Changes

- a55bab3: HTML images of a `<select>` or a `<textarea>` no longer depend on a Mac's scroll bar setting. macOS has two scroll bar styles, and by default it switches between them when you connect or disconnect a mouse. Chromium sizes those two controls by the style, so the same Mac could pass the calibration check with a mouse and fail it without one, on the `controls` and `controls-dark` images. On macOS, v-snap now starts the browser with classic scroll bars, which draw the controls as Windows and Linux do. That applies to v-snap's browser alone, and your Mac's settings stay as they are. Your reference images stay as they are too. If the form controls' calibration images are ever the only ones that differ on a Mac, the error now names the scroll bar setting, not Playwright's version.

## 0.8.0

### Minor Changes

- 9204f49: Needs pixi.js 8.23 or later, if you use it, the version it's tested with. It used to accept 8.16.
- f0a8be5: A reference now passes on every machine, including arm64 ones, without any setting to change.
  
  SwiftShader, the software GPU that v-snap draws WebGL with, compiles shaders with one of two shader compilers. x64 machines use Subzero, and arm64 machines use LLVM. Each shader compiler draws exactly the same images on every machine that uses it, but the two round some drawing differently. So 3D scenes drawn on a Mac used to differ from references drawn on Windows or Linux, in a few pixels along the edges of shapes.
  
  Each reference now records the shader compiler that drew it, and v-snap reads the machine's own from the browser.
  
  - When the same shader compiler drew the reference, an image must match it within the tolerance, as before.
  - When the other shader compiler drew it, a pixel may also differ by as much as one sample crossing an edge could change it. That's at most the pixel's largest step to one of its neighbours. A pixel that changes where the image is flat still fails. The diff shows these pixels in orange, and the failure message names both shader compilers.
  - `-u` rewrites any change to a reference that your machine's shader compiler drew. It keeps a reference from the other shader compiler if your image matches it closely, so references don't flip back and forth between machines.
  
  A reference written before this version doesn't record a shader compiler, so it counts as drawn with Subzero, as every earlier reference was. Windows on arm64 now counts as Subzero too, since Playwright runs x64 Chromium there.
  
  If a test can't pass across the two shader compilers, and you can't change its scene, you can skip it on one, as a last resort. `v-snap` exports `shaderCompiler`, so you can write `canvasTest.skipIf(shaderCompiler === 'llvm')`.

## 0.7.0

### Minor Changes

- 70063ff: Canvas text can be drawn in your project's own fonts. Register their files with the new `fonts` option, by family name, such as `vsnap({ fonts: { MyGameFont: 'assets/fonts/my-game-font.woff' } })`, and text that asks for a registered family is drawn in it. v-snap lays it out and draws it as it does its own fonts, so images still match on every machine, and text that doesn't fit in your font doesn't fit in the image either. A family takes one file, a list of files for its faces, or faces with their `weight` and `style`, which are otherwise read from each file. A face is picked for each weight and style as CSS picks one. A character that your font lacks falls back to the font list's later registered families, then to v-snap's own font. A font list that names a registered family doesn't need a generic family at the end. Registering `sans-serif` or `monospace` replaces v-snap's own font for that family, and for the system fonts drawn in it. Bold isn't faked for a family with no bold face. v-snap checks each file as the config loads, and the page loads the fonts before any of your code runs. A project that registers no fonts draws exactly as before, so your references stay as they are.

## 0.6.0

### Minor Changes

- 7835649: v-snap supports Playwright 1.65, whose headless shell is Chrome 158. Install `playwright@~1.65.0` with it. No image changed between the two builds, so your references stay as they are.
  
  Fixes. A Pixi test's `BitmapText` draws the same whatever ran before it. Pixi makes a bitmap font for each family that `BitmapText` asks for, and keeps it for the page's life. It packs the glyphs into one texture in the order that they're first asked for, and draws small text from a mipmap, where each glyph blends with its neighbours. So in the shared page, a test's digits could come out a little differently, depending on which test file ran first. v-snap now destroys those fonts before each Pixi test. A font that you install with `BitmapFont.install` is left alone. And text in a closed shadow root is drawn blank, with its font sizes rounded and its animations brought to rest, as in an open one. v-snap keeps each root that `attachShadow` makes, so it can reach a root that its host keeps closed. A reference image of a view with a closed shadow root changes once, so update it with `-u`.

## 0.5.1

### Patch Changes

- b4b6921: HTML images match on macOS and other arm64 machines in two more cases. v-snap now waits for two frames before it takes an HTML view's image, so a view that lays itself out in a frame, such as a CodeMirror editor measuring its lines, has settled even on a slow machine. And it draws each scroll container with rounded corners as part of the page, by setting its `overflow` to `hidden` while it takes the image. Browsers draw a scrollable container as a layer of its own, and arm64 processors round the edges of that layer's rounded corners differently. The container keeps its layout and its scroll position. A reference image of such a container that was written on an x64 machine changes slightly at the corners, so update it once with `-u`.

## 0.5.0

### Minor Changes

- 5fb8f1f: v-snap is a Vitest plugin: `plugins: [vsnap()]` adds its projects when Vitest starts, so a config keeps its shape, and `vitest` runs the unit tests and the visual tests together. The plugin leaves the visual test files out of the config's own tests, and names a flat config's tests `unit`. Its `root` is Vitest's root by default. Vitest's `-p` filter can't pick the plugin's projects, so a part of the visual test files' paths picks them instead, such as `vitest visual-tests/` with the default `include`, and v-snap says so when a `-p` filter leaves them nothing to run in.
  
  Breaking changes. `withVsnap()` is gone: move its `vsnap` options into `vsnap()` in `plugins`, and leave the rest of the config as it was. The function that returns the projects, for a config that lists its projects itself, is now `vsnapProjects()`, in place of `vsnap()`, and spreading `vsnap()` into `test.projects` is a type error. v-snap's projects now keep their own `include`, `exclude`, `setupFiles` and `browser`, and leave out the config's `includeSource`, `environment` and `environmentOptions`, so those settings may stay in a config's `test` block. The run no longer stops over them.

## 0.4.1

### Patch Changes

- A run deletes an unused reference only if git tracks it, so that git can bring it back. A reference that git doesn't track, such as a new one, is kept, and so is every reference outside a git repository. A rerun in watch mode deletes none, unless it updates references, so a test commented out for a moment keeps its reference. The summary lists the unused references that were kept, and why.

## 0.4.0

### Minor Changes

- New options. An HTML test's `margin` takes in what its view draws outside its box, such as a shadow or a focus ring. `threeViews()` can set `width`, `height`, `camera` and `scene` for every test, which its tests may then leave out. `getPixiRenderer()`, from `v-snap/pixi`, gives a pose the renderer that draws the images, for a view that builds itself with one, such as with `generateTexture`. `crypto.getRandomValues` and `crypto.randomUUID` are seeded before every test, as `Math.random` is, so a view that uses them draws the same every time. A Pixi test that gives only one of `width` and `height` frames each axis on its own: the one with a size runs from 0 to it, and the other is framed by the view's bounds. Such a test's reference image may need updating.

### Patch Changes

- Fixes. An HTML test's `prepare` and `act` steps see the view as its image will be, with its font sizes rounded and its shadow roots' text in the blank font. A root with `position: fixed` or `absolute`, such as a modal overlay, is captured, instead of leaving the image empty, and an empty view gets a message that says so. Images in CSS `content` are loaded before the capture. Canvas text takes letter spacing in `em` and other units, aligns `start` and `end` by the text's direction, and knows the generic families `cursive`, `fantasy`, `emoji`, `math` and `fangsong`. When the browser isn't the reference environment's, the message names the Playwright version that v-snap supports, and the one that the run uses, with its folder. An old sources fingerprint file in `.vitest/vsnap/` is deleted.

## 0.3.0

### Minor Changes

- d3b7e98: v-snap now supports Playwright 1.64, whose headless shell is Chromium 156, in place of 1.63. A project upgrades Playwright to 1.64 with it. Every image is drawn as before, so no reference image needs updating.

### Patch Changes

- 47476fa: A failed image's message suggests a command that accepts that image alone, `vitest run <file> -t "^<test's name>$" -u`, instead of every changed image in the file. A name that a shell would change in double quotes gets the file's command, as before.
- 4aaf3cf: A run whose `--project` filter leaves out v-snap's projects, such as `vitest -p unit`, no longer fingerprints the repository's sources as the config loads, which took about a tenth of a second.

## 0.2.0

### Minor Changes

- 60b2b71: Reference checks show wherever test failures do. A reference whose pixels don't match its hash fails its own test, and two tests of a file with one image name fail the second test, instead of failing the run after Vitest's summary. Outside CI, a run deletes references that no test uses any more, as it writes new ones, so a renamed test leaves nothing behind; in CI, they still fail the run.
- 15148ba: HTML tests can act on their view once it is in the page, with `act`, such as to hover over it, focus it or open a menu with Vitest's `userEvent`; the pointer leaves the page afterwards. A test's `viewport` and `colorScheme` set what its media queries see, and `vsnap()`'s `viewport` and `colorScheme` options set the page's own. The calibration set checks dark form controls too.
- a1b319c: `withVsnap(config)`, from `v-snap/vitest`, adds v-snap's projects to a Vitest config as it is, with v-snap's options in the config, under `vsnap`. A flat config's unit test settings move into a `unit` project that leaves out the visual test files, so a project no longer restructures its config by hand. `...vsnap()` in `test.projects` still works.

### Patch Changes

- b6606d3: Fixes and clearer messages. A reference whose name differs from its test's only in case fails the test, on every system, and `-u` renames it. `-u` rewrites a reference whose pixels don't match its hash, and, except on arm64, an image within the tolerance. A Git LFS pointer, or a reference that can't be read, gets a message that says what to do. The diff marks differences within the tolerance in dark yellow. `.each` and `.for` follow `.skip`, `.only`, `.skipIf` and `.runIf`. Two configs' `vsnap()` calls with one name no longer share a sources fingerprint. Paths in messages are relative to the folder that Vitest runs in.

## 0.1.0

### Minor Changes

- f8358c3: The first release of v-snap: fast, consistent visual snapshot tests for views drawn with Pixi, three.js, any canvas, or HTML, as Vitest projects. A test is one `canvasTest` or `htmlTest` declaration, whose pose returns the view, and its image is compared with a reference image committed beside the test. The images are the same on Windows, Linux and macOS, with no Docker.
