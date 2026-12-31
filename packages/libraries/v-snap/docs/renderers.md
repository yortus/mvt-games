# Renderers

v-snap has a test function for each renderer that it supports. `pixiTest`
tests a Pixi container, `threeTest` tests a three.js object, and
`canvasTest` tests a canvas that your test drew itself. This page shows
you how to use each one, how to set options for every test, and how to add
a test function for another renderer.

- [Choosing a Test Function](#choosing-a-test-function)
- [Pixi Views](#pixi-views)
- [three.js Views](#threejs-views)
- [Canvases That Your Pose Draws](#canvases-that-your-pose-draws)
- [Options for Every Test](#options-for-every-test)
- [Preparing and Disposing of Views](#preparing-and-disposing-of-views)
- [A Test Function for Another Renderer](#a-test-function-for-another-renderer)
- [Views Made of HTML](#views-made-of-html)

## Choosing a Test Function

The pose is the function in each test that builds the view and returns it.
What your pose returns decides which test function to use.

| Your pose returns | Test function | Import it from |
| --- | --- | --- |
| A Pixi container | `pixiTest` | `v-snap/pixi` |
| A three.js object | `threeTest` | `v-snap/three` |
| A canvas that it drew on | `canvasTest` | `v-snap` |

These are the options that each one takes, as well as the options that
[every test takes](writing-tests.md#options-and-modifiers):

| Test function | Options |
| --- | --- |
| `pixiTest` | `width` and `height` (the view's bounds and a margin by default), `background`, `pixelArt` (`false` by default) |
| `threeTest` | `width`, `height` and `camera`, which every test needs; `scene`, to set up the scene's lights and environment; `background` |
| `canvasTest` | None of its own |

A `background` is a number, such as `0x202024`, or a CSS colour. By
default, it's the same dark grey for Pixi and three.js, so that you can
see a view's transparent areas in its image.

TypeScript checks each pose and its options against the test function. So
a three.js object in a `pixiTest` is a type error, and so is a `camera`.
Each test also checks its view as it runs. If you pass a Pixi container to
`canvasTest`, for example, the test fails, and its message says to use
`pixiTest`.

One test file can use several test functions.

## Pixi Views

```tsx
import { pixiTest } from 'v-snap/pixi';

pixiTest('three lives', () => LivesView({ lives: () => 3 }));
pixiTest('the whole screen', { width: 320, height: 240 }, () => GameView());
```

By default, the image covers the view's bounds, plus a margin of 4 pixels.
It's drawn smooth, with antialiased edges.

A test's options can set the image's `width`, `height` and `background`.
v-snap treats each axis separately. If you give a size for an axis, the
image runs from 0 to that size on that axis, as a game's screen does. If
you don't, the image follows the view's bounds on that axis. So
`{ width: 320 }` gives you the screen's width and the view's own height.

Set `pixelArt: true` for pixel art. v-snap then draws hard edges, and
rounds positions to whole pixels. If most of your views are pixel art, you
can [set it for every test](#options-for-every-test), and give each smooth
view's test `pixelArt: false`.

Some views need a renderer to build themselves, such as a view that calls
`generateTexture`. Make that view's pose `async`, and get the renderer by
awaiting `getPixiRenderer()`, from `v-snap/pixi`. It's the same renderer
that draws every image, and v-snap keeps it for every test. So don't
resize it, destroy it or change its settings, or the tests after yours
would see the change. And destroy any texture that your test makes with
it.

## three.js Views

```ts
import { threeTest } from 'v-snap/three';

threeTest('at rest', { width: 240, height: 300, camera }, () => LeverView());
```

A three.js object has no bounds that v-snap could take the image's size
from. So each test gives the image's `width` and `height`, and a `camera`
function, which returns the camera to draw the view with.

A test can also give a `scene` function. It sets up the scene as your
game does, so that the view is lit as it is in the game. That includes
the lights, the tone mapping and the environment map, which is an image
that lights the scene and is reflected in it.

Your tests often share these settings, such as the game's screen size and
camera. Keep them in a constant, and spread it where a test needs to
change one. With `satisfies`, TypeScript checks the constant on the line
that declares it:

```ts
import { type ThreeImageOptions, threeTest } from 'v-snap/three';

const SCREEN = {
    width: 320,
    height: 240,
    camera: createCamera,
} satisfies ThreeImageOptions;

threeTest('at rest', SCREEN, () => LeverView());
threeTest('from above', { ...SCREEN, camera: createTopCamera }, () => LeverView());
```

## Canvases That Your Pose Draws

If your pose draws on a canvas itself, with any renderer, return the
canvas to `canvasTest`. It can be an `HTMLCanvasElement` or an
`OffscreenCanvas`, drawn with canvas 2D or WebGL.

```ts
import { canvasTest } from 'v-snap';

canvasTest('a bar chart', () => drawChart(SALES));
```

- **The canvas doesn't need to be in the page.** If your view takes its
  size from the page's layout, though, add its canvas to the page in the
  pose, at a fixed size. Remove it after the test, with Vitest's
  `onTestFinished`. The image is the canvas's own pixels, so it leaves out
  any CSS that applies to the canvas, such as a border or a shadow.
- **A WebGL canvas in the page needs `preserveDrawingBuffer: true`,** set
  as you create its context. Otherwise the browser clears the canvas once
  it has shown it, and the test reads a blank image.
- **Release a WebGL canvas that you make for one test,** such as with the
  `WEBGL_lose_context` extension. A browser page allows only about 16
  WebGL contexts at once, and every test file shares one page.

v-snap leaves the canvas alone after the test, because your pose may draw
every test on the same canvas.

## Options for Every Test

You can set options for every Pixi or three.js test in one file,
`vsnap.config.ts`. You only need the file if the defaults don't suit your
views.

```ts
import { defineVsnapConfig } from 'v-snap';
import { pixiViews } from 'v-snap/pixi';

export default defineVsnapConfig({
    views: [pixiViews({ pixelArt: true, background: '#000' })],
});
```

`pixiViews` sets the options of every `pixiTest`, and `threeViews`, from
`v-snap/three`, sets those of every `threeTest`. List each one once. A
test's own options come first, so a test can still set its own
`background`.

| Function | Options |
| --- | --- |
| `pixiViews()` | `prepare`, `dispose`, `pixelArt`, `background` |
| `threeViews()` | `prepare`, `dispose`, `scene`, `background` |

v-snap looks for `vsnap.config.ts` in the folder that its `root` option
names. By default, that's the root of your Vitest run, which in a project
with one package is usually the folder that holds `vitest.config.ts`. The
`vsnapConfig` option can name a file somewhere else.
[Options](configuration.md#options) describes both. The run's summary
names the config that v-snap used, or says that it didn't find one.

This file runs in the browser page that draws your tests, not in Node as
`vitest.config.ts` does. It has to, because `prepare` and `dispose` work
on the views themselves. So if it throws an error, every visual test file
fails. You'll see the error under "Failed to import test file", next to
v-snap's setup file. Settings that Node needs before the page opens, such
as where the reference images go, are options of `vsnap()` in
`vitest.config.ts` instead.

In a monorepo, each package can have a `vsnap.config.ts` of its own. Each
`vsnap()` call has its own `root`, and uses the file that it finds there.

## Preparing and Disposing of Views

By default, v-snap takes the image of a view just as the pose returns it.
Afterwards, it calls a Pixi container's `destroy`, or disposes of every
geometry and material in a three.js object. If your views need more than
that, set these options in `vsnap.config.ts`:

- **`prepare(view)`** runs after the pose, before the image is taken. If
  your framework writes a view's state to the screen in a separate step,
  run that step here.
- **`dispose(view)`** runs after the image is taken, instead of the usual
  disposal. If your framework has its own cleanup for a view, run it
  here.

Say that each of your views has a `refresh` method, which writes its state
to its display objects once a frame. Then `prepare` calls it once:

```ts
import { defineVsnapConfig } from 'v-snap';
import { pixiViews } from 'v-snap/pixi';
import type { RefreshableView } from './src/refreshable-view';

export default defineVsnapConfig({
    views: [
        pixiViews({ prepare: (view) => (view as RefreshableView).refresh() }),
    ],
});
```

## A Test Function for Another Renderer

If your views are drawn with a renderer that v-snap doesn't support, you
have two choices. If you only have a few tests, use `canvasTest`, and draw
each view in its pose. If you have more, create a test function of your
own with `createCanvasTest`. Your tests then return their views, and one
definition says how to draw them.

`pixiTest` and `threeTest` each create one renderer, and draw every image
with it, which is much faster than creating a renderer for each test. Do
the same for yours.

Here's a small example, for views that paint themselves on a 2D canvas.
Put it in a file of your own, such as `src/testing/sketch-test.ts`:

```ts
import { createCanvasTest } from 'v-snap';

export interface Sketch {
    readonly paint: (ctx: CanvasRenderingContext2D) => void;
}

export interface SketchOptions {
    readonly width?: number;
    readonly height?: number;
}

const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d')!;

export const sketchTest = createCanvasTest<Sketch, SketchOptions>({
    viewName: 'a sketch',
    isView: (value) => typeof (value as Partial<Sketch>)?.paint === 'function',
    draw: (view, options) => {
        // Setting a canvas's size also clears it
        canvas.width = options.width ?? 80;
        canvas.height = options.height ?? 60;
        ctx.fillStyle = '#202024';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        view.paint(ctx);
        return canvas;
    },
});
```

Your tests then import `sketchTest`, and their poses return sketches:

```ts
import { sketchTest } from '../../testing/sketch-test';

sketchTest('a red square', { width: 40, height: 40 }, () => ({
    paint: (ctx) => {
        ctx.fillStyle = 'red';
        ctx.fillRect(10, 10, 20, 20);
    },
}));
```

The definition has these members. The first three are required.

- `viewName` is what messages call a view, with its article.
- `isView` returns whether a value that a pose returned is a view that
  this function can test.
- `draw` draws the view, and returns its image. It can return the canvas
  that it drew on instead, and v-snap reads the pixels for you.
- `beforePose` runs before each pose, with the test's options.
- `prepare` and `dispose` work as they do for Pixi and three.js views. If
  you leave `dispose` out, v-snap leaves the view as it is.
- `blankHint` is a sentence to add to the message for a blank image, such
  as one about pointing a camera at the view.

A test function that you create has every modifier that `canvasTest` has,
such as `.skip` and `.each`.

`v-snap` also exports two helpers for your `draw` function:

- `fitImage` returns how an image fits the size budget, which is the most
  pixels an image may have. It gives the scale to draw the image at, or
  the reason that the test must fail.
- `readCanvas` returns a canvas's pixels, as an image at full resolution.

If your `draw` function draws an image smaller to fit the size budget, read
the canvas yourself, and set the image's `resolution` to the scale that you
drew it at, such as 0.5.

## Views Made of HTML

v-snap only tests views that are drawn on a canvas. Each system lays out
and draws HTML text in its own way, and no setting inside the browser makes
it the same everywhere. So an HTML view's image would differ between
machines, or leave its text out.

To test HTML views, use Vitest's `toMatchScreenshot`, in a Vitest project
of its own beside v-snap's. It keeps a set of references for each system.
