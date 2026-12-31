# Writing Tests

A visual test builds a view in a known state, renders it to an image, and
compares that image with one you accepted earlier. This page shows you how
to declare a test, and what v-snap does with it.

- [Tests, Actual Images and Reference Images](#tests-actual-images-and-reference-images)
- [Declaring a Test](#declaring-a-test)
- [Views That Change Over Time](#views-that-change-over-time)
- [Keeping Tests Fast](#keeping-tests-fast)
- [Shared Setup and Assets](#shared-setup-and-assets)
- [Options and Modifiers](#options-and-modifiers)
- [New Images](#new-images)
- [The Page That Tests Share](#the-page-that-tests-share)
- [Image Names](#image-names)

## Tests, Actual Images and Reference Images

Three terms come up throughout these docs. They mean different things, so
it helps to know them before you start.

- A **test** is one test that you declare with a test function, such as
  `pixiTest`. It runs, and it passes or fails.
- An **actual image** is the image that a test renders during a run.
- A **reference image**, or just a **reference**, is an image that you
  have checked and accepted, and committed to your repository as a PNG
  file.

A test passes when its actual image matches its reference image.

## Declaring a Test

You write a test in a `*.test.ts` or `*.test.tsx` file, in a
`visual-tests` folder beside the view. For example, the tests for
`hud-view.tsx` go in `visual-tests/hud-view.test.tsx`. It's an ordinary
Vitest test file that runs in a browser, so it can hold ordinary tests
too. Other files in the folder, such as poses that several tests share,
aren't test files. If you'd rather keep your tests somewhere else,
[Where Files Go](configuration.md#where-files-go) shows you how.

You declare a test with a test function. Each one tests one type of view.

- **`pixiTest`,** from `v-snap/pixi`, tests a Pixi container.
- **`threeTest`,** from `v-snap/three`, tests a three.js object.
- **`canvasTest`,** from `v-snap`, tests a canvas that your test drew
  itself.

You call each one in the same way, as `pixiTest(name, options?, pose)`. As
with Vitest's `test`, any options come before the function. That function
is the **pose**. Its only job is to build the view, set it up in the state
that the test describes, and return it. Here, `HudView` returns a Pixi
container:

```tsx
import { pixiTest } from 'v-snap/pixi';
import { HudView } from '../hud-view';

pixiTest('at the start', () => HudView({ score: () => 0 }));
pixiTest('a high score', { width: 320 }, () => HudView({
    score: () => 98_765,
}));
```

The samples after this one leave out their imports of v-snap and of the
views, so that you can see what matters in each.

Each test file is named for its view, and so is each of its images. So
you don't need a `describe` block that names the view. You can still use
one to group tests by something more specific, such as a state that they
share.

[Renderers](renderers.md) covers each test function and its options, and
shows you how to test the views of another renderer.

## Views That Change Over Time

A view that changes over time, such as an animation, needs a fixed moment
to be tested at. Your pose advances the view by a set amount of time, then
returns it. It never waits for real time to pass. If your game advances
the view by calling an update function, the pose calls that function too.

```tsx
pixiTest('a quarter of the way through its spin', () => {
    const coin = CoinView();
    coin.update(250); // Advance 250 ms, as your game loop would
    return coin;
});
```

Some views run on real time. They use `setTimeout`,
`requestAnimationFrame` or a tween that plays by itself. You can hold such
a view still with Vitest's fake timers, then advance the timers to the
moment you want. Switch back to real timers before the pose returns.
A fake timer that one test leaves on would hold up every test after it,
since they share a page.

```tsx
import { vi } from 'vitest';

pixiTest('the banner, half a second in', () => {
    vi.useFakeTimers();
    try {
        const banner = WinBanner();
        vi.advanceTimersByTime(500);
        return banner;
    }
    finally {
        vi.useRealTimers();
    }
});
```

Before every test, v-snap resets `Math.random`, `crypto.getRandomValues`
and `crypto.randomUUID` to the same fixed starting point, called a seed.
So a view that uses random numbers gets the same numbers, and draws the
same image, on every run.

To see a whole animation while you work on it, draw a
[filmstrip](looking-at-views.md#filmstrips), which isn't a test.

## Keeping Tests Fast

A small image is quick. A test of a view the size of a game's HUD
takes a few milliseconds. Two things make a test slower.

- **A big image.** Drawing time grows with the image's size, so an image of
  a whole game screen can take ten or twenty times as long as one of a
  single view. By default, a Pixi view's image covers the view's own bounds.
  Give a test a `width` and `height` only when it needs the whole screen.
  Test each part of a screen as a view of its own, and keep one or two tests
  of the whole screen, for the layout. That keeps a failure small too, since
  it shows which part changed.
- **A long pose.** Your pose runs the code it calls, for real. If it moves a
  game on through 30 seconds of game time, the game's update runs for every
  step of those 30 seconds, before v-snap draws anything. For a game that
  does a lot of work in each update, such as a simulation, that can take
  seconds. Move time on only as far as the test needs. For a state that the
  game reaches only slowly, let the game start in that state instead.

The first test in a file also takes longer than the rest. It runs setup
that the tests after it reuse, such as compiling the shaders that its
views use. The run's summary lists the slowest tests, so you can see
which of them to look at.

## Shared Setup and Assets

Each pose builds its view from scratch. If many tests need the same thing,
such as a spritesheet or a font, you can load it once instead. Load it at
the top of the test file, or in a `beforeAll` step. A pose can also be
`async`, and await what it needs.

```tsx
import { Assets, type Spritesheet } from 'pixi.js';
import { beforeAll } from 'vitest';

let sheet: Spritesheet;
beforeAll(async () => {
    sheet = await Assets.load('/sprites/hud.json');
});

pixiTest('three lives', () => LivesView({ sheet, lives: () => 3 }));
```

Every visual test file shares one page, so anything that one file loads stays
loaded for the files after it. So don't change a shared asset in a test.
If you do, every test that runs after it sees the change.

## Options and Modifiers

You can give a test Vitest's own `timeout`, `retry`, `repeats` and
`fails` options. They work as they do on `test`. Vitest's modifiers work
too. You can use `pixiTest.skip`, `pixiTest.only`, `pixiTest.todo`,
`pixiTest.skipIf(condition)` and `pixiTest.runIf(condition)`, and the same
on every test function.

SwiftShader draws with one of two shader compilers, which draw the edges
of 3D shapes a little differently ([Two Shader
Compilers](how-it-works.md#two-shader-compilers) explains). Nearly every
image passes across them. If one of yours can't, and you can't change
the scene, you can skip its test on one shader compiler, as a last
resort. v-snap exports `shaderCompiler`, which is `subzero` on x64
machines and Windows on arm64, and `llvm` on Linux and macOS on arm64:

```ts
import { shaderCompiler } from 'v-snap';
import { threeTest } from 'v-snap/three';

threeTest.skipIf(shaderCompiler === 'llvm')('fog over the hills', SIZE, pose);
```

Keep a runner in CI with the shader compiler that still runs the test,
so that the test still catches changes.

To declare one test for each row of a table, use `.each(cases)` or
`.for(cases)`, as you would in Vitest. Each one passes the row to the
pose. If a row is an array, `.each` spreads its items as separate
arguments, and `.for` passes the array whole. To show the row in the
test's name, use `%s` or `$property`.

```ts
pixiTest.each(['spin', 'stop'])('the %s button', (mode) => SpinButton({
    mode,
}));
```

You can chain `.each` and `.for` after the other modifiers too, as in
`pixiTest.skip.each(cases)`.

If an image is one colour all over, its test fails, because that
usually means the view drew nothing. If your view is meant to be one
colour, such as an empty panel, give its test `canBeBlank: true`.

Each test function has options of its own too, such as a Pixi test's
`background` colour.
[Choosing a Test Function](renderers.md#choosing-a-test-function) lists
them.

## New Images

The first time a test runs, it has no reference image yet. v-snap saves
the actual image as the reference, just as Vitest saves a new snapshot.
Look at each new reference before you commit it, because every later run
is checked against it. In CI, Vitest saves no new snapshots, so a test
with no reference fails there instead.

## The Page That Tests Share

Your tests run in a browser. Vitest loads each test file into a browser
page, much like a tab, and the views are drawn in that page. Every visual
test file runs in the same page, one file after another. The libraries load
once, and the shaders compile once. v-snap draws every Pixi image with one
renderer, and every three.js image with another. That's what lets hundreds
of tests run in seconds.

Sharing a page has three effects on your tests:

- **What one test leaves behind reaches the tests after it.** So a test
  must undo any change that it makes to the page.
  [Rules for Tests](limits-and-rules.md#rules-for-tests) lists what to
  watch for.
- **Visual tests never run at the same time,** even in a
  `describe.concurrent` block. They share the page's renderers and its
  seeded random numbers, so they take turns.
- **An ordinary test in a visual test file runs in the page too.** So if a
  unit test needs Node, such as one that reads a file, put it in a test
  file of its own, outside your `visual-tests` folders.

## Image Names

Each image's name comes from its test's full name. The full name is the
names of the test's `describe` blocks, followed by the test's own name.
v-snap turns it into an image name with these rules:

- Each run of characters other than letters, digits and dots becomes one
  hyphen. So the name has no spaces, and you can type it on a command
  line.
- Hyphens at either end are dropped.
- Letters and digits of every writing system count, so `日本` stays as it
  is. A test whose name has none fails.
- A name longer than 100 bytes is cut short, and a short hash of the whole
  name is added. That keeps file names inside every system's limits.

For example, a test named `at the start` has the image name
`at-the-start`. A test named `with a new best`, in a
`describe('after a game over')` block, has the image name
`after-a-game-over-with-a-new-best`.

By default, a reference image sits beside its test file. It's named for
the file's stem and the image name, as in
`visual-tests/hud-view.at-the-start.png`. A test file's stem is its name
without `.test` or `.spec` and its extension. So each test file's images
sort together beside it, and each image's name tells you which file it
belongs to.

Since each image is named for its test, renaming a test, or its
`describe` block, renames its image. A run outside CI writes the new
reference, and deletes the old one if git tracks it. So version control
shows the change as one file renamed. A rerun in watch mode keeps the old
one, as [Running the Tests](running-tests.md#checks-of-the-reference-images)
explains.

Two tests whose full names differ only in punctuation would get the same
image name, and so share one reference image. So would two whose names
differ only in case, because macOS and Windows treat such names as one
file. If two tests in a file would share a reference image, the second
one fails, and names the first.
