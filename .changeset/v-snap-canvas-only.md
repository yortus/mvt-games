---
'v-snap': minor
---

**BREAKING:** v-snap now only tests views that are drawn on a canvas, and each renderer has a test function of its own. Your Pixi, three.js and canvas reference images stay as they are, but you need to change your tests and your config.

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
