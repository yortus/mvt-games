# Pixi Bugs to Report

| Field    | Value      |
| -------- | ---------- |
| Priority | medium     |
| Created  | 2026-12-23 |
| Updated  | 2026-12-23 |

## Description

Over time, this repo has found a few bugs in Pixi (`pixi.js`) and worked
around each one in its own code. Two more are in PixiJS 3D, and are listed
after Pixi's. The workarounds were meant to be
temporary, but we haven't reported any of the bugs yet. This task puts
them in one place, so you can work through them one at a time. For each,
confirm it against the latest Pixi and report it with a small repro. Where
the fix is small, offer it as a pull request too. Once a fixed Pixi is
installed, take out the workaround.

Each item says what goes wrong, where it is in Pixi's source, how this repo
works around it, and what to remove once Pixi fixes it. Source paths are
under `node_modules/pixi.js/lib/`. Each item was last checked against Pixi
8.23.0, the version this repo installs.

Before filing, search Pixi's issues and its `dev` branch. Someone may have
reported or fixed it already.

### 1. A pooled `BatchableGraphics` keeps `roundPixels`

**Confidence:** a bug. **Found:** 2026-10-07, in Pixi 8.21, while building
v-snap (042, "Consistency within a run", item 2).

**What goes wrong.** `reset()` in
`scene/graphics/shared/AbstractBatchableGraphics.mjs` clears
`applyTransform`, `renderable` and `topology`, but not `roundPixels`. A
graphic drawn with rounding (a pixel-art entry, or `roundPixels` on the
renderer) returns its batches to the pool still marked to round. When the
pool reuses one for the next graphics context, that context's curves snap
to whole pixels. So how a smooth view draws depends on what was drawn before
it. In v-snap, it showed as one MSAA sample's difference at rounded
corners, and only when the tests ran in a different order.

**Repro to write.** Draw a `Graphics` with rounding on, destroy it, then
draw a large smooth `roundRect` with rounding off. Compare its pixels with
the same `roundRect` drawn on a fresh page.

**The fix to offer.** One line, `this.roundPixels = 0;`, in `reset()`.
Small enough for a pull request with the issue.

**How this repo works round it.** v-snap patches `reset` once per page
(`patchPixiPools`, in `packages/libraries/v-snap/src/pixi/pixi-views.ts`).
A test in `pixi-views.test.ts` beside it fails once Pixi clears the field
itself, and says that the patch can go. The sites don't patch it. A smooth
entry that follows a pixel-art one on the same page can hit the bug. That
is rare, and slight when it happens.

**Once fixed.** Remove `patchPixiPools` and its test, and the example in
`packages/libraries/v-snap/CONTRIBUTING.md` ("Some unit tests check
details of the libraries...") that names it.

### 2. Pixi never handles the DOM's `pointercancel`

**Confidence:** a bug, or at least a gap in what Pixi's API offers.
**Found:** 2026-11, in Pixi 8.21, while working on input across the sites.
It is 095's section 10, and 098 worked round it here.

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

**Repro to write.** A container with `pointerdown` and `pointercancel`
listeners, and a test that dispatches a DOM `pointerdown` and then a
`pointercancel` on the canvas. The container's `pointercancel` listener
never runs.

**The fix to offer.** Larger than item 1: `EventSystem` would listen for
the DOM's `pointercancel`, and `EventBoundary` would dispatch it to the
targets of the pointer's press. Report it first and ask whether Pixi wants
a pull request, and how a cancel should reach the targets.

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

## Acceptance Criteria

- [ ] Item 1 confirmed on the latest Pixi, reported with its repro, and
      offered as a pull request; the issue's link recorded here
- [ ] Item 2 confirmed on the latest Pixi, and reported with its repro; the
      issue's link recorded here, and a pull request offered if Pixi wants one
- [ ] Item 3 confirmed against 8.20 and the latest Pixi, and reported; the
      issue's link recorded here
- [ ] Item 4 confirmed on PixiJS 3D 0.2.1 with its repro, and reported,
      asking for a near-plane option; the issue's link recorded here
- [ ] Item 5 tried on 0.1.0 and 0.2.1 with its repro, and reported if it
      reproduces, or recorded here as not reproduced, with what was tried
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
