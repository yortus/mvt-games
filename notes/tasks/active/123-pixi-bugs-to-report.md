# Pixi Bugs to Report

| Field    | Value      |
| -------- | ---------- |
| Priority | medium     |
| Created  | 2026-12-23 |
| Updated  | 2026-12-31 |

## Description

Over time, this repo has found a few bugs in Pixi (`pixi.js`) and worked
around each one in its own code. Two more are in PixiJS 3D, and are listed
after Pixi's. Three are in the code that runs Pixi's own visual tests, so
they never affect this repo. Each item keeps the number it was added with,
so item 9 comes after item 3, with the rest of Pixi's. The workarounds were
meant to be temporary, but we hadn't reported any of the bugs. This task puts
them in one place, so you can work through them one at a time. For each,
confirm it against the latest Pixi and report it with a small repro. Where
the fix is small, offer it as a pull request too. Once a fixed Pixi is
installed, take out the workaround.

Each item says what goes wrong, where it is in Pixi's source, how this repo
works around it, and what to remove once Pixi fixes it. Source paths are
under `node_modules/pixi.js/lib/`. Items 1 to 3 were last checked against Pixi
8.23.0, the version this repo installs. Items 1 and 9 were checked against
8.24.0 too.

Before filing, search Pixi's issues and its `dev` branch. Someone may have
reported or fixed it already. Pixi closes a bug report that doesn't link to a
live repro, so put each repro on JSFiddle or StackBlitz first. Pull requests
come from the fork, `yortus/pixijs`, and go to `dev`.

### 1. A pooled `BatchableGraphics` keeps `roundPixels`

**Confidence:** a bug. **Found:** 2026-10-07, in Pixi 8.21, while building
v-snap (042, "Consistency within a run", item 2). **Status:** confirmed in
8.24.0, and reported on 2026-12-30 as
[#12651](https://github.com/pixijs/pixijs/issues/12651), with the fix
offered in [#12652](https://github.com/pixijs/pixijs/pull/12652). A Pixi
member has approved the pull request, and its CI passes, but it isn't merged
yet (2026-12-31).

**What goes wrong.** `reset()` in
`scene/graphics/shared/AbstractBatchableGraphics.mjs` clears
`applyTransform`, `renderable` and `topology`, but not `roundPixels`. A
graphic drawn with rounding (a pixel-art entry, or `roundPixels` on the
renderer) returns its batches to the pool still marked to round. When the
pool reuses one for the next graphics context, that context's curves snap
to whole pixels. So how a smooth view draws depends on what was drawn before
it. In v-snap, it showed as one MSAA sample's difference at rounded
corners, and only when the tests ran in a different order.

It needs both of these:

- **A graphic too big to batch.** That is one with 400 or more values in its
  `vertices`, or with `batchMode: 'no-batch'`. Pixi sets the flag afresh on
  the batches of a smaller graphic, so those are drawn correctly.
- **More shapes in that graphic than in the rounded one.** The pool hands
  out the batches it got back last. Destroying a graphic returns its rounded
  batches first and its clean ones on top, so a graphic with only as many
  shapes gets the clean ones.

**Repro.** Draw 100 small dots in one `Graphics`. Then draw a `Graphics` of
40 rectangles with `roundPixels: true`, and destroy it. Draw the dots again,
and four rows of them turn square. In the released 8.24.0, on WebGL, 520
pixels differ. With the fix added to that same build, 0 do. It hasn't been
run on WebGPU.

**The fix we offered.** One line, `this.roundPixels = 0;`, in `reset()`, with
a unit test that fails without it. The branch is `fix/pooled-round-pixels`,
in `yortus/pixijs`.

**How this repo works round it.** v-snap patches `reset` once per page
(`patchPixiPools`, in `packages/libraries/v-snap/src/pixi/pixi-test.ts`).
A test in `pixi-image.test.ts` beside it fails once Pixi clears the field
itself, and says that the patch can go. The sites don't patch it. A smooth
entry that follows a pixel-art one on the same page can hit the bug. That
is rare, and slight when it happens.

**Once fixed.** Remove `patchPixiPools` and its test, and the example in
`packages/libraries/v-snap/CONTRIBUTING.md` ("Some unit tests check
details of the libraries...") that names it.

### 2. Pixi never handles the DOM's `pointercancel`

**Confidence:** a bug, or at least a gap in what Pixi's API offers.
**Found:** 2026-11, in Pixi 8.21, while working on input across the sites.
It is 095's section 10, and 098 worked round it here. **Status:** already
reported, as [#9538](https://github.com/pixijs/pixijs/issues/9538)
(2023-07-11), and
[#12210](https://github.com/pixijs/pixijs/pull/12210) offers a fix. Both were
open on 2026-12-30, so we don't need to file it.

**What goes wrong.** `events/EventSystem.mjs` listens for the DOM's
pointer down, move, up, over and out, but not for `pointercancel`. It
mentions `pointercancel` only to map the name of the old `touchcancel`
event, and `events/EventBoundary.mjs` doesn't map `pointercancel` at all.
After a cancel, the browser doesn't send a `pointerup` either. So a Pixi
listener that is following a pointer never learns that the pointer has
gone. The system can
cancel a pointer even with `touch-action: none`, as when the visitor pulls
down a notification. Pixi's own types offer `pointercancel` and
`onpointercancel` on every container, and neither ever fires. Pixi's own
record of the cancelled pointer isn't cleared either, though a later press
overwrites it.

**The fix on offer.** #12210 does what we would have suggested.
`EventSystem` listens for the DOM's `pointercancel`, and `EventBoundary`
dispatches it to the targets of the pointer's press. It then clears the
press, so a later `pointerup` can't finish a click. We have read its diff,
but haven't run it. Trying it here, and saying on the pull request how it
went, may help it along.

**How this repo works round it.** `listenToPointerLoss`
(`packages/games/game-kit/src/input/pixi/listen-to-pointer-loss.ts`)
listens on the window for the DOM's `pointercancel`, and for `blur`, while
a helper follows a pointer. `listenToPointer` and `listenToPress` use it,
and so do the touch controls and the drag and swipe views, which are built
on `listenToPointer`. Passing the cancel on to Pixi as a `pointerupoutside`
was ruled out, since that is a release, and a cancelled drag would act
(098's progress log, 2026-11-13). `listenToDragZoom` listens on the window
for the same reason.

**Once fixed.** `listenToPointerLoss` still handles `blur`, which Pixi
won't. So decide whether to keep it whole, or move its cancel handling
onto Pixi's event. `@mvtjs/pixi`'s JSX offers `onPointerCancel`, which then
starts to fire.

### 3. Pixi's texture pool ignores `TextureSource.defaultOptions.scaleMode`

**Confidence:** a probable regression. Pixi may say it is intended, in
which case it is a request to document it.

**What goes wrong.** Pixi's guides set `TextureSource.defaultOptions.scaleMode
= 'nearest'` for pixel art. A new `TextureSource` spreads those defaults into
its options, so the setting reaches every texture made from then on. But
`TexturePool.createTexture` (`rendering/renderers/shared/texture/TexturePool.mjs`)
passes a scale mode of its own, from `options.scaleMode`, then the pool's
`textureOptions`, then `TextureStyle.defaultOptions.scaleMode`, so the
source's default never reaches it. Filters, render groups drawn to
textures, and PixiJS 3D's scenes borrow textures from the pool each frame.
So with only the source's default set, a pixel-art scene stretched from a
pooled texture is smoothed. The pool's options object, and its
`deprecation(v8_21_0, ...)` for the old arguments, suggest this came in with
8.21. To confirm, compare it with 8.20's `TexturePool`.

**Repro to write.** Set `TextureSource.defaultOptions.scaleMode =
'nearest'`, then compare a texture made with `new TextureSource(...)` with
one from `TexturePool.getOptimalTexture(...)`. The first has `'nearest'`,
and the second `'linear'`.

**The fix to offer.** The pool could fall back to
`TextureSource.defaultOptions.scaleMode` before `TextureStyle`'s, as it
already does for `format`. Ask in the issue which default Pixi means to be
the one to set.

**How this repo works round it.** The entry host's Pixi stage
(`packages/games/game-kit/src/runner/pixi-stage.ts`, in `start`) and the
thumbnail page (`packages/sites/site-kit/src/snapshot/start-snapshot-page.ts`)
set both defaults. Three places still set only the source's:

- the showcase's live entries (`packages/sites/site-kit/src/showcase/live-entries-host.ts`),
  which set it while each entry starts and then put it back
- the playground's Pixi host (`packages/sites/playground/src/sandbox/pixi-host.ts`)
- v-snap's pictures (`packages/libraries/v-snap/src/pixi/pixi-image.ts`)

Each one is wrong only if a pixel-art view there draws through a pooled
texture. A 3D scene on a showcase screen may be soft for that reason.

**Once fixed.** The stage and the thumbnail page can go back to setting the
source's default alone, and the three places above are right as they are.

### 9. A new depth texture stays bound while it is being drawn to

**Confidence:** a bug, confirmed with a repro in Pixi 8.23.0 and 8.24.0.
**Found:** 2026-12-25, in 8.23.0, with a filter over a whole scene that
had 3D in it. The code is the same on Pixi's `dev` branch at `faa85b9db`
(2026-12-18). **Status:** reported on 2026-12-31 as
[#12666](https://github.com/pixijs/pixijs/issues/12666), with the fix
offered in [#12667](https://github.com/pixijs/pixijs/pull/12667). Both are
open.

**What goes wrong.** WebGL refuses to draw while a texture that's being drawn
to is also bound for a shader to read. So `startRenderPass`, in
`rendering/renderers/gl/renderTarget/GlRenderTargetAdaptor.mjs`, first
unbinds the render target's colour textures. It doesn't unbind the depth
texture. That matters the first time a depth texture is used:
`_attachDepthStencilTexture` calls `getGlSource`, which makes the texture on
the GPU, and leaves it bound to whichever texture slot was used last. If the
next draw doesn't put another texture in that slot, WebGL drops the draw, and
logs "Feedback loop formed between Framebuffer and active Texture". The error
is `GL_INVALID_OPERATION`.

**The common case** needs only a depth texture with nearest filtering, and a
shader that reads it, as fog does. The texture stays bound after the shader
reads it. The next frame draws the scene into the same target, and WebGL
drops those draws until another texture takes that slot. In a simple scene,
that's everything, on every frame after the first. We found this on
2026-12-30, and the report leads with it.

**The case we met first** drops draws for one frame, and needs all of these
at once:

- **A depth texture, made partway through a frame,** on a render target that
  is being drawn to. PixiJS 3D does this when a `View3D` is behind a filter,
  because it calls `ensureDepthStencilTexture` on the filter's texture. A
  stencil mask doesn't, since Pixi gives it a renderbuffer instead.
- **Several textures drawn before it, and fewer after it,** so the slot
  isn't used again.
- **Nearest filtering,** as pixel art sets by default. With linear
  filtering, WebGL doesn't count a depth texture as readable, so it doesn't
  raise the error.

What you see then is 2D missing for one frame, over the 3D. It happens on the
first frame, and again each time the canvas changes size, because the filter
then uses a new texture. So the 2D flickers as you drag the window's edge.

**Repro of the case we met first.** Plain Pixi, without PixiJS 3D. (The common
case's repro is linked from the issue.) The render container stands in for
what a `View3D` does. `makeTexture` returns a new 8 by 8 texture each time.

```ts
TextureSource.defaultOptions.scaleMode = 'nearest';
TextureStyle.defaultOptions.scaleMode = 'nearest';

const view = new Container();
view.filters = [new AlphaFilter({ alpha: 0.99 })];
stage.addChild(view);

// Eight textures, so the last slot used is a high one
for (let i = 0; i < 8; i++) {
    const sprite = new Sprite(makeTexture());
    sprite.position.set(i * 14, 20);
    view.addChild(sprite);
}
view.addChild(new RenderContainer({
    render: ({ renderTarget: system }) => {
        const target = system.renderTarget;
        target.ensureDepthStencilTexture();
        system.adaptor.startRenderPass(target, false, undefined, system.viewport);
    },
}));
// Only one after it, which the first frame leaves out
view.addChild(new Sprite(makeTexture()));

renderer.render(stage);
```

The first render logs the error, and the second doesn't. With eight sprites
after the render container instead of one, neither does.

**The fix we offered.** One line, at the end of `_attachDepthStencilTexture`:
`renderer.texture.unbind(source);`. That method runs on every pass, so the
line fixes both cases, and there is a unit test for each. The branch is
`fix/depth-texture-feedback-loop`, in `yortus/pixijs`. Adding the depth
texture to the colour textures that `startRenderPass` unbinds at its start
isn't enough, because the texture may not have been made by then.

**How this repo works round it.** It doesn't need to yet, since nothing here
puts a filter over a `View3D`. If something does, add a `RenderContainer`
as the filtered container's first child. Its `render` calls
`ensureDepthStencilTexture` on the current render target, binds and unbinds
that texture with `renderer.texture`, then calls `startRenderPass` as the
repro does. The texture is then made, and unbound, before anything needs it.

**Once fixed.** Nothing here to remove.

## PixiJS 3D

These two are in PixiJS 3D (`@pixi/3d`), which has its own repo and issue
tracker, at `github.com/pixijs/3d`. Source paths are under
`node_modules/@pixi/3d/dist/`. This repo installs 0.1.0, but 0.2.1 is out
(2026-12-21), so check each against 0.2.1 before filing. This repo hasn't
reproduced either one yet. So each needs a repro written from scratch, a
small scene that shows the bug and nothing else.

### 4. A spot light's shadows start 1 unit in front of it

**Confidence:** a limitation more than a bug, but one that a scene can't
work round from outside. It is still there in 0.2.1.

**What goes wrong.** `updateSpotShadowMatrices`, in
`core/render-passes/shadow/shadowPassUtils.mjs`, builds a spot light's
shadow projection with a near plane fixed at 1 world unit (`const near =
1`). The far plane is the light's `range`, or 1000 without one. Anything
nearer the light than 1 unit is left out of the shadow map, so it casts no
shadow, and the light shines straight through it. How much that matters
depends on the scene's scale. In a scene built in metres, it is only the
first metre. But a scene may use bigger units, such as one grid cell or one
character's height. Then a wall close in front of a light lets the light
through, and the floor behind it is lit.

**Repro to write.** A floor that receives shadows, a spot light pointing
along it, and a thin box standing across the beam, which casts shadows.
Put the box 0.5 units in front of the light, and the floor behind it is
lit. Move the box to 2 units away, and the floor behind it is dark, as it
should be in both cases. Two pictures side by side make the report.

**The fix to offer.** A `shadowNear` option on the spot light, kept at 1
by default so that no scene changes. Or set the near plane from the range,
such as `range / 1000`, though that changes every scene's shadows. A near
plane closer to the light spreads the depth buffer's precision more thinly,
which may be why it's fixed at 1. So ask for an option, which is safer. The
function's own comment cites PixiJS 3D's issue #473, which set the far
plane from `range`. Read that issue before filing, in case the near plane
came up there.

**How this repo works round it.** It doesn't need to yet. Chicane, the
only entry here that casts shadows, lights its scene with a directional
light, whose shadow camera is fitted to the view, not fixed.

**Once fixed.** Nothing here to remove. A scene that cuts a spot light's
`range` to stop its light passing through a near wall can drop that
workaround.

### 5. 2D drawn after a shadow-casting 3D scene may be missing from the first frame

**Confidence:** a possible bug, seen but not explained. It hasn't been
seen in this repo.

**What was seen.** In 0.1.0, a stage drew a `View3D` holding a spot light
with `castShadow` on. After it came 2D views, such as a HUD (the score and
other readouts drawn over the game). The first frame that a new renderer
drew left out all of that 2D. Every later frame drew it. With the light's
`castShadow` off, the first frame drew it too. Later, after changes that
had nothing to do with it, the first frame drew the 2D again. So the bug
may depend on what else the stage draws, and may only be hidden now.

**Where to look.** `ShadowRenderPassGl.render`, in
`core/gl/ShadowRenderPassGl.mjs`, binds the shadow map's render target
once for each light and cascade, with `renderTarget.bind`. It sets
`session.activeTarget` to `null` when it is done, which says that the pass
leaves the renderer's target for the next pass to bind again. A first
frame does more than later ones: it creates the shadow map, compiles the
shaders and builds the draw lists. One of those may leave the renderer's
target, or its colour mask, wrong for the 2D that follows. 0.2.1 rewrote
this pass, so it may be fixed already.

**Repro to write.** A new WebGL renderer, and a stage holding a `View3D`
(a camera, a mesh and a spot light with `castShadow` on) and then a
`Graphics` rectangle. Render the stage once to a texture, and read back the
rectangle's pixels. Then the same with a second render, and the same with
`castShadow` off. The rectangle should be there all three times. Try it
with a directional light too. Chicane's visual tests draw its HUD over a
directional light's shadows, even in the first image, so that case may be
fine. If the
first frame draws the rectangle on both 0.1.0 and 0.2.1, add a little
more 2D before the `View3D`, then stop and record what was tried. Don't
file a report without a repro.

**How this repo works round it.** Nothing here does yet.

**Once fixed.** Nothing to remove.

## Pixi's Visual Test Harness

These three are in the code that runs Pixi's own visual tests, in its repo,
`github.com/pixijs/pixijs`. They were found on 2026-12-23, while finding out
whether v-snap would suit Pixi
([124](../../archive/124-v-snap-for-pixis-visual-tests.md)). No game that
uses Pixi is affected, and this repo has nothing to work round. They are
small, and useful to the Pixi team whichever way its tests go. So they make
good first pull requests.

Source paths are in Pixi's repo. Each was checked at 8.24.0 (`faa85b9db`,
2026-12-18). Both files were the same on its `dev` and `main` branches on
2026-12-23, and a search of its issues found no report of any of them.

### 6. A scene with no reference image passes, even in CI

**Confidence:** a bug, confirmed by running it. **Status:** the fix and the
pull request are drafted, and wait for review (2026-12-31).

**What goes wrong.** `renderTest`, in `tests/visual/tester.ts`, saves the
image it has just drawn when the scene has no reference image. Then it loads
that same file and compares the two, so the test always passes. That
suits a new scene on the author's own machine. In CI, it means that a pull
request can add a scene and forget its reference images, or lose one by
renaming a scene, and the check still passes. From then on, that scene
tests nothing, until somebody runs it and commits the images. It has
happened: Pixi's #11299 (March 2025) and #12092 (July 2026) each added a
scene without its images, which came in a later pull request.

**Repro.** Add a scene that draws one rectangle, with no reference images.
Run it with `GITHUB_ACTIONS=true`, which is how the harness knows that it's in
CI. It passes on all four backends, and leaves four new images in
`tests/visual/snapshots/`.

**The fix to offer.** When `isCI` is true and the reference is missing,
`renderTest` throws an error that names the file, before it draws anything.
PixiJS 3D's harness already does much the same (`compareScreenshot`, in its
`scripts/test/compare-command.mts`). At 8.24.0, every scene has its images,
except the two marked `skip`, so the fix doesn't fail CI itself. The fix and
its test are uncommitted edits on the branch
`fix/visual-test-missing-reference`, in the local clone of Pixi's repo. The
draft is beside that clone, in
`pixijs-drafts/visual-test-missing-reference/`. It needs no issue: Pixi takes
changes to its harness as a pull request alone, and its bug form needs a live
repro, which this can't have.

### 7. A scene can be drawn by a different renderer from the one its test names

**Confidence:** a gap, found by reading the code. It hasn't been seen to
happen.

**What goes wrong.** `getRenderer`, in `tests/visual/tester.ts`, passes
`preference: 'webgpu'` (or `'webgl'`, or `'canvas'`) to
`autoDetectRenderer`. A single preference is only the first choice. If it
isn't supported, `autoDetectRenderer` goes on to the others. In the same way,
a WebGL renderer that asks for WebGL 2 gets WebGL 1 where there is no WebGL
2. The harness never checks which one it got. The backends draw most scenes
alike, so on a machine without WebGPU, the WebGPU tests could pass
without WebGPU ever being used.

**Repro to write.** Make `navigator.gpu` unavailable, such as by turning
WebGPU off in Electron's flags, and run one scene. The `webgpu` test should
fail, and it passes.

**The fix to offer.** After making the renderer, check its `name`, and for
WebGL its `context.webGLVersion` too, and throw if either is wrong. Passing
the preference as an array of one stops the fallback as well, and
`autoDetectRenderer`'s docs describe that. PixiJS 3D's harness checks
`app.renderer.name` in its `tests/test-utils.ts`. That check is what showed
that WebGPU wasn't working in 124's runs.

### 8. The harness never reuses a renderer, though it's written to

**Confidence:** a bug in the harness, or code left over. Ask which.

**What goes wrong.** `getRenderer`'s comment says that a scene with no options
of its own always gets the same renderer, which `cachedPromise` keeps. But
`tests/visual/visuals.test.ts` passes `scene.data.options ?? {}`. An empty
object still counts as options, so every test makes a renderer and destroys
it. The cache came in with `b0e055474` (2024-01-11), and the `?? {}` came
back later the same day, in `8af877bf8`. So the cache has hardly ever
been used. The tests give the right result, but they do more work than they
need to.

**Don't just remove the `?? {}`.** With a shared renderer, one scene could
change how the next is drawn. `text-dynamic-res.scene.ts` sets
`renderer.resolution = 4` and never sets it back, which is harmless while
each scene has its own renderer. When 124's harness shared renderers, that
scene changed the ones after it. The scenes that lose the WebGL
context on purpose needed a renderer of their own too.

**The fix to offer.** One of two, so ask first:

- **Remove the cache,** and correct the comment. This is the safe one, and
  changes nothing about how the tests run.
- **Make the cache work.** Pass `scene.data.options` as it is, reset the
  resolution after each scene, and give the scenes that lose the context
  their own renderer. Measure it first. It was much faster in 124, but that
  was with software drawing, where making a renderer costs far more than on a
  GPU.

## Acceptance Criteria

- [x] Item 1 confirmed on the latest Pixi, reported with its repro (#12651),
      and offered as a pull request (#12652)
- [x] Item 2 reported, and its link recorded here: others had already
      reported it (#9538) and offered a fix (#12210)
- [ ] Item 3 confirmed against 8.20 and the latest Pixi, and reported; the
      issue's link recorded here
- [x] Item 9 reported with its repro (#12666), and offered as a pull request
      (#12667)
- [ ] Item 4 confirmed on PixiJS 3D 0.2.1 with its repro, and reported,
      asking for a near-plane option; the issue's link recorded here
- [ ] Item 5 tried on 0.1.0 and 0.2.1 with its repro, and reported if it
      reproduces, or recorded here as not reproduced, with what was tried
- [ ] Item 6 offered as a pull request; its link recorded here
- [ ] Item 7 reproduced, and offered as a pull request; its link recorded here
- [ ] Item 8 raised with the Pixi team, and whichever fix they choose offered;
      its link recorded here
- [ ] Decided whether the sites' Pixi stage patches `BatchableGraphics.reset`
      meanwhile, as v-snap does
- [ ] The three places that set only `TextureSource.defaultOptions.scaleMode`
      each checked, and set both defaults where a pooled texture can reach them
- [ ] Each workaround taken out once a Pixi with its fix is installed, or
      left with a note saying why

## Progress Log

- 2026-12-23: Created, gathering the Pixi bugs found so far. Item 1 moved
  here from task 017, item 2 from 095's open question and 098's fix, and
  item 3 from the comment in the entry host's Pixi stage. Checked all three
  against Pixi 8.23.0, where each remains.
- 2026-12-23: Added PixiJS 3D's two, items 4 and 5, neither yet reproduced
  here. Checked item 4 against 0.1.0 and 0.2.1, where the near plane is
  still 1. 0.2.1 rewrote the shadow pass that item 5 points at, so item 5
  is to try again there first.
- 2026-12-23: Added items 6 to 8, bugs in the harness that runs Pixi's own
  visual tests, found by
  [124](../../archive/124-v-snap-for-pixis-visual-tests.md). Confirmed item 6
  by running a scene with no reference image as CI would. The changed
  resolution in `text-dynamic-res.scene.ts` isn't an item of its own, since
  it does no harm until renderers are shared (item 8).
- 2026-12-25: Added item 9, a depth texture that Pixi leaves bound while it is
  being drawn to. Confirmed it with a repro in plain Pixi, on 8.23.0 and
  8.24.0, and confirmed that the one-line fix stops it.
- 2026-12-30: Confirmed item 1 in 8.24.0, reported it as #12651, and offered
  its fix, with a test, as #12652. Found what the bug needs before it shows,
  and replaced the repro suggested here, which draws one shape after one
  shape and so may never show it. Found that item 2 is already reported, as
  #9538, with a fix offered in #12210.
- 2026-12-30: Drafted item 9's fix, with its tests, issue and pull request.
  Found that the bug is more common than we thought: it drops draws on every
  frame once a shader has read the depth texture. We plan to submit it after
  #12652 gets a first response, or in mid-January if it hasn't by then.
- 2026-12-31: #12652 was approved by a Pixi member, with its CI passing.
  Reported item 9 as #12666, and offered its fix, with two tests, as #12667.
- 2026-12-31: Drafted item 6's fix, with its test and pull request. Found two
  scenes that were merged into Pixi without their images. We plan to submit it
  once #12652 or #12667 merges, so that Pixi doesn't get three at once.
