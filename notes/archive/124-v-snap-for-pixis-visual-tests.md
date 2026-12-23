# Would v-snap Suit Pixi's Own Visual Tests?

| Field    | Value      |
| -------- | ---------- |
| Priority | low        |
| Created  | 2026-12-23 |
| Updated  | 2026-12-23 |

## Description

Find out what Pixi (`pixi.js`) and PixiJS 3D (`@pixi/3d`) would gain, if
anything, by replacing their visual testing systems with v-snap. This was
speculative from the start. It would only be raised with the Pixi team after
some goodwill, such as accepted fixes for the bugs in
[123](../tasks/active/123-pixi-bugs-to-report.md), and only if the benefits
were large.

There were six reasons to think it might be worth raising. The table below
takes them one at a time.

## The Answer

**Don't propose v-snap to either project.** Its two real benefits are images
that match on every platform, and a much stricter comparison. Both come from
its approach, which is to draw in software with fixed fonts. Pixi could take up
that approach without v-snap, and v-snap itself doesn't fit Pixi's tests
(section 3).

| Reason | Finding |
| --- | --- |
| Faster | 2D: about twice as fast on the test machine, but probably no gain in Pixi's CI. 3D: several times slower. |
| Same output on every platform | Largely true, and the best argument. HTMLText is the exception. |
| Works with 3D | True of software drawing, but 3D already has a good, modern system. |
| Misses fewer regressions | True. v-snap's exact comparison caught 18 of 20 planted bugs, and Pixi's caught 11. |
| Easier to use | No clear gain. Pixi's scenes are already small files with no boilerplate. |
| Drops old tools | True for Pixi, but that takes Vitest, not v-snap. |

## How It Was Tested

Checked on 2026-12-23 against Pixi 8.24.0 (`faa85b9db`), PixiJS 3D 0.2.1
(`c53e52b`) and v-snap 0.8.1, on a Snapdragon X Elite laptop:

- **Windows**, where Playwright's Chromium is an x64 build that runs under
  emulation. Pixi's Electron runs natively there.
- **Linux**, in WSL, where everything is native arm64.

So the two platforms also cover SwiftShader's two shader compilers, Subzero
and LLVM ([113](./113-v-snap-on-machines-that-draw-differently.md)).

- **2D:** Pixi's real scenes ran through v-snap's `canvas` kind of test. v-snap was
  patched to allow WebGPU and Chromium 159.
- **3D:** 3D's own harness ran with browser flags like v-snap's, and kept each
  image. So this tested software drawing, not v-snap itself.

**Not tested:** macOS, an ordinary x64 Linux machine, and any CI runner. The
harnesses were throwaway and weren't kept.

## 1. What They Have Now

### Pixi

Jest 26 and Electron 32 draw 486 scenes on four backends (WebGPU, WebGL 2,
WebGL 1 and canvas), with 1,781 reference images (25 MB).

**Strengths**

- It tests the browser's real text and a real GPU, on all four backends.
- In CI, the visual tests take about 62 s. They run beside unit tests that take 53
  to 124 s, so they often aren't what a pull request waits for.
- CI is fairly steady. Of the last 100 pull request runs, 3 failed on visuals.

**Limitations**

- **It passes only on machines like the team's.** On the test laptop, about
  30% of the images failed. Nearly all were text. Graphics, filters,
  masks and meshes had no failures at all.
- **Its comparison is loose.** Up to 100 pixels may differ, which is 0.6% of a
  typical 128x128 image, and each may differ by a good deal before it counts.
  Pixi's own [#10974](https://github.com/pixijs/pixijs/pull/10974) says that
  tolerances raised for CI let bugs slip through, and
  [#12085](https://github.com/pixijs/pixijs/issues/12085) was a test that
  failed only because another machine drew the reference.
- **It can't easily be split up.** The team tried running it across four Macs and
  reverted it (`b10fae8eb`), because some text scenes use fonts that an
  earlier scene loaded.
- **Its tools are old.** Node is pinned to 24.15.0, because later versions
  break the Electron install. The unit tests use the same runner, so Electron
  can go only when they move too.

It also has bugs of its own, items 6 to 8 of
[123](../tasks/active/123-pixi-bugs-to-report.md).

### PixiJS 3D

Vitest 5 and Playwright 1.65 draw 360 scenes on WebGL and WebGPU, with 626
reference images of 512x512 (24 MB). That is close to what v-snap itself is
built on.

**Strengths**

- It checks that each scene got the renderer it asked for, fails in CI when a
  reference is missing, saves diffs, and runs across four Macs at about 40 s
  each.

**Limitations**

- **Its images depend on the GPU.** Its README says to raise a scene's
  tolerance when CI's GPU draws it differently, and scenes too heavy for CI's
  GPUs are skipped there.
- **Its WebGPU tests couldn't run on the test laptop.** Playwright's headless
  browser has no `dxcompiler.dll`, which WebGPU needed there, so all 323
  failed. WebGL passed 292 of 303.

## 2. What Software Drawing Would Bring

### The Images Are Right

- **2D:** all but 8 of the 1,781 images can be drawn, and those 8 only need a
  Times font. Outside the text folders, 875 of 895 match the team's Mac images
  by Pixi's own comparison.
- **3D:** 617 of 626 drew, and 541 of those (88%) match the team's Mac images
  by 3D's own comparison. Most of the rest are just over its limit. Eight of
  the nine that didn't draw hit one WebGPU error, which looks like Pixi's open
  [#12420](https://github.com/pixijs/pixijs/issues/12420). That wasn't
  confirmed.

### The Images Match Across Platforms

This compares Windows (Subzero) with Linux (LLVM). "Exact" allows 2 levels in
any channel, as v-snap does within one shader compiler. "One-sample" is
the rule that v-snap uses across the two (113, section 4).

| Images | Compared | Exact | One-sample |
| --- | --- | --- | --- |
| WebGL 2, without HTMLText | 424 | 422 | 423 |
| WebGPU, without HTMLText | 433 | 431 | 432 |
| WebGL 1, without HTMLText | 407 | 405 | 406 |
| Canvas, without HTMLText | 311 | 298 | 310 |
| HTMLText, on each backend | 42 | 0 | 18 |
| 3D | 443 | 405 | 436 |

- On every 2D backend, the one image left over is `text-dynamic-res`, which
  draws an `HTMLText` too.
- Of 3D's seven, six are from scenes that draw text. 3D's harness draws it in
  the system's fonts, which differ between the two. The seventh is out by one
  pixel.
- 3D's row covers what both runs drew. The Linux run stopped at its time
  limit, with 450 images done.

### More Regressions Are Caught

Twenty small bugs, such as strokes 3% thinner or a blur 5% weaker, were chosen
before any results were seen. Each was put into Pixi in turn, and the WebGL 2 scenes
were drawn. Then every comparison judged the same images:

| Comparison | Bugs caught |
| --- | --- |
| v-snap, exact | 18 |
| v-snap, one-sample | 13 |
| PixiJS 3D's | 12 |
| Pixi's | 11 |

- Pixi's comparison missed group opacity 2% too low, which changed 457 images. It
  also missed errors in blurs, arcs and gradients.
- v-snap's exact comparison missed two. One changed no image, and the other
  changed one image by 2 levels or less.
- The exact figure needs a machine with the same shader compiler as the
  reference. That's why v-snap advises a CI runner for each one.
- **A comparison can be this strict only if the drawing never varies.** That
  comes from drawing in software. On a GPU, it would fail all the time.

### It's Quick for 2D, and Slow for 3D

| Suite | Current system | In software |
| --- | --- | --- |
| 2D, Windows | 108 s | about 47 s, as four processes at once |
| 2D, Linux | not run | about 66 s, with WebGPU's part incomplete |
| 3D | about 160 s in all, across four CI Macs | 779 s, on Windows |

v-snap's usual few milliseconds an image don't carry over. Pixi's scenes use
many shaders, fonts and renderer options, so the median was 20 to 50 ms.
A new renderer for each scene, as Pixi's harness makes, took about 350 ms.

## 3. What Rules v-snap Out

1. **It replaces the text under test.** v-snap draws canvas text itself, from
   font files, so that every machine draws it alike. About half of Pixi's
   images are text. Pixi would stop testing how it uses the browser's text,
   which is part of what it ships.
2. **It doesn't support `HTMLText`,** and Pixi has 43 scenes of it.
3. **It doesn't support WebGPU.** It took a patch and Chromium 159 to add. On Windows,
   v-snap's `--disable-gpu` flags had to go. On Linux, the browser crashed until it
   was given `--use-vulkan=swiftshader --enable-features=Vulkan
   --disable-vulkan-surface`.
4. **It patches Pixi's internals.** `patchPixiPools` works round item 1 of 123,
   so tests of Pixi run through v-snap would hide that bug.
5. **It can't see GPU or driver bugs.** Pixi would still need tests on a real
   GPU.
6. **It's a new package with one maintainer,** which is a lot to ask a large
   project to depend on.

Moving to it would also mean drawing every reference image again.

## 4. What to Do Instead

**For Pixi, in this order, after the fixes in 123:**

1. **Fix the harness's own bugs,** items 6 to 8 of 123. They are small, easy
   to review, and useful whatever comes next.
2. **Suggest that Pixi's visual tests move to 3D's harness.** The team already
   maintains it, and it leads away from Jest 26 and Electron. A search of
   Pixi's issues found nobody discussing it, so ask before building anything.
3. **Then offer software drawing as an extra, strict check of 2D scenes that
   have no text,** beside the runs on Macs. Contributors could run it on any
   machine. The two results to show are the planted bugs and the match across
   platforms, with v-snap as a working example.

Software drawing isn't worth proposing for 3D, except perhaps for a few small
scenes.

**Reconsider v-snap itself** if it gains WebGPU, a mode that draws the
browser's own text, and a way to run without patching Pixi, and once other
projects use it.

## Acceptance Criteria

- [x] Pixi's and PixiJS 3D's visual testing described, from their source, CI
      history and a run of each
- [x] v-snap's fit tested on Pixi's real scenes, and software drawing on 3D's
- [x] A recommendation, with its evidence and what wasn't tested
- [x] Loose ends passed on: Pixi's harness bugs to 123, and two bugs in v-snap
      to [017](../tasks/backlog/017-misc-loose-ends.md)

## Progress Log

- 2026-12-23: Investigated and written up. While writing it up, scored the
  images from the two platforms again with v-snap's own comparison. The first
  scoring had used only the exact one, and wrongly found v-snap too strict for
  3D. Archived, with no proposal to Pixi.
