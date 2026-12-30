# Proposal: v-snap: ad-hoc pictures and films

> An agent that changes a view needs to see what it draws. Today it writes a
> throwaway visual test, reads the reference image that the run writes, and
> deletes both. For an animation, it has to write a still for each moment.
>
> This proposal adds a command, `npx v-snap draw <file>`, for throwaway
> pictures. The file poses views as a visual test does. The command draws
> them, writes the images to an ignored folder, and prints their paths. A
> **picture** is one image of a view. A **film** is a grid of frames from an
> animation, with a log of how much changed on every tick.
>
> Visual tests stay as they are. Films are for looking at, and v-snap
> doesn't compare them with a reference. A later stage keeps a browser
> running between calls, which cuts a look from about 7 seconds to under
> half a second.

**Status:** proposed. A prototype of films was drawn and tried (section 2),
and a warm browser was timed (section 6). Neither was kept. The design below
isn't built yet.

**Written:** 2026-12-15, against `vnext` at `080c37dc` and v-snap 0.8.1. The
design uses the test functions of proposal 121 (`pixiTest`, `threeTest`),
which were released in v-snap 0.9.0, so this work can start.

**Related:** [v-snap's README](../../packages/libraries/v-snap/README.md),
[Chapter 17, Visual Tests](../../packages/sites/docs/chapters/17-visual-tests.md),
[042](../archive/042-visual-snapshot-tests.md), which designed v-snap, and
[121](../archive/121-v-snap-canvas-only.md), which gave each renderer its own
test function.

| # | Decision or recommendation | Section |
| --- | --- | --- |
| 1 | Support throwaway pictures as a second use of v-snap, beside its tests | 1 |
| 2 | Draw animations as films, for looking only, and not as snapshot tests | 2, 8 |
| 3 | Expose it as a command, `v-snap draw`, with Vitest running behind it | 3.1 |
| 4 | Pose views the way that visual tests do, so a useful picture can become a test | 3.2 |
| 5 | Keep the files and images in `.vsnap/`, which ignores itself | 3.3 |
| 6 | Pair each film's grid with a per-tick change log, because a grid misses short glitches | 4 |
| 7 | Tell agents about it in `AGENTS.md` and a short skill, and say when a test is still needed | 5 |
| 8 | Later, keep a browser warm behind the same command. It starts by itself, and closes after 10 idle minutes | 6 |

## 1. What Agents Do Today

The sessions recorded for this repo show how agents check their own visual
work. These counts come from matching file names and commands, so they are
rough.

| Approach | How often | Drawback |
| --- | --- | --- |
| Visual tests, throwaway ones included | 800 commands | Slow to start. A throwaway one also leaves references to clean up |
| Playwright scripts, most of them against a dev server | 170 scripts | The script must play to the right moment in real time |
| Scripts that zoom, crop or stitch images | 80 commands | Extra work on images that already exist |
| The thumbnail generator | 85 commands | It draws only an entry's card pictures |

About 39 of the visual test files were throwaways, with names such as
`zz-probe.test.tsx`. They account for about 160 runs, over 350 image reads
and 65 clean-up commands. One agent checked a long animation by declaring
16 stills, each at a time that it picked.

A throwaway test works, but it's the wrong tool in four ways:

- It writes its images beside the real references. They show up in the
  editor and in `git status` until someone deletes them.
- Its second run fails if the view changed, though changing the view was the
  point. So it needs `-u`.
- It has the limits that a committed image needs, such as the size budget.
- It can't show motion.

## 2. The Film Trial

The prototype was a helper of about 70 lines. It called a function to move
time on, drew the view after each tick, and laid the frames out in a grid.

The trial used a badge that slides in, holds still and fades out over a
second. One version was correct, and six had a planted bug each:

- The first frame was wrong.
- The ease was linear.
- The badge jumped at the end of its slide.
- The fade was cut short.
- The badge flickered for one tick.
- The badge turned about the wrong point.

Four fresh agents each judged all seven versions in one format. Each read a
description of the intended animation. They weren't told how many versions
had bugs.

| Format | Bugs found | Bugs missed |
| --- | --- | --- |
| Three stills | 3 of 6 | The flicker, the first frame, the fade |
| A grid with a frame every 64 ms | 5 of 6 | The flicker |
| A grid with a frame for every tick, 65 in all | 6 of 6 | |
| The 64 ms grid, with a change log | 6 of 6 | |

All four agents passed the correct version. They also described the causes
well, such as "it turns about its top-left corner".

The flicker matters most for the design. Its 64 ms grid was identical, byte
for byte, to the correct one. The log showed it at once, as two ticks of
change in the middle of a run of zeros.

This was a small trial. It used one simple view, one agent for each format,
and a precise description. Real views are busier, and their descriptions are
vaguer.

Films of three real views were easy to read too. They showed the fruit
machine's win banner, the puzzles' pointer, and a volley in Neon Monsoon.
This is what the films cost:

| Film | Size | Time to draw |
| --- | --- | --- |
| The badge, 17 frames at 160 by 60 | 17 KB | 30 ms, for all 65 ticks |
| The pointer, 21 frames at 150 by 80 | 16 KB | 38 ms |
| Neon Monsoon's whole screen, 12 frames at 240 by 320 | 70 KB | 262 ms, with the first draw's set-up |

## 3. Drawing a Picture

### 3.1 The Command

```sh
npx v-snap draw .vsnap/lever.tsx
```

The command loads the project's Vitest config and finds the `vsnap()` call
whose root holds the file. It runs the file in that call's project alone,
with the project's Vite config, fonts and `vsnap.config.ts`. So a picture is
drawn by the same code, in the same browser, as the project's tests.

It prints each image's full path, since that's what an agent opens next:

```
pulled      V:/games/fruit/.vsnap/images/lever.pulled.png      720 x 900
the pull    V:/games/fruit/.vsnap/images/lever.the-pull.png    980 x 958, 12 frames
            V:/games/fruit/.vsnap/images/lever.the-pull.txt    the change log
```

It exits with an error only if a pose throws, or its view can't be drawn.
It doesn't compare the images with anything, so a picture can't pass or fail.

The other ways to expose it were weighed:

| Option | Why not |
| --- | --- |
| A library that a script imports | Drawing a view needs a browser, the project's Vite config and its view settings. Something still has to run them |
| An npm script | It would only wrap the command, and passing arguments through `--` is awkward |
| An MCP server | Each client has to be configured, and not every agent supports MCP. But it could return an image directly, which saves the agent a call, so it may be worth adding later on top of the same code |

### 3.2 The File

```tsx
// .vsnap/lever.tsx
import { advanceTime } from '@mvtjs/three';
import { threeFilm, threePicture } from 'v-snap/three';

threePicture('pulled', { ...IMAGE, zoom: 3 }, () => poseLever(200));

threeFilm('the pull', { ...IMAGE, frames: 12, everyMs: 60 }, () => {
    const lever = createLever();
    return { view: lever, advance: (ms) => advanceTime(ms, lever) };
});
```

Each renderer has the two functions beside its test function: `pixiPicture`
and `pixiFilm` in `v-snap/pixi`, `threePicture` and `threeFilm` in
`v-snap/three`, and `canvasPicture` and `canvasFilm` in `v-snap`.

A picture's pose and options are those of a test. To keep a picture as a
test, move it to a test file and change the function's name. A picture also
has two options that a test doesn't:

- **`zoom`** enlarges the image by a whole number. Pixel art keeps its hard
  edges, and other art is drawn at a higher resolution.
- **`crop`** keeps one part of the view, given as `{ x, y, width, height }`.

These replace the zooming and cropping scripts of section 1.

Pictures don't have the tests' size budget of 500,000 pixels, which exists
to keep committed images small. They still need some limit, so that a
mistake doesn't draw an enormous image. The seeded random numbers, the fonts
and the software drawing stay the same as in a test, so that a picture shows
what a test of the same pose would.

### 3.3 The Folder

`draw` accepts a file anywhere inside the project's root. The docs recommend
`.vsnap/`, in that root. From there, a file can import the project's views
and packages as usual.

The images go in `.vsnap/images/`, named as a test's are: the file's stem,
then the picture's name. Each run of a file first deletes the images that
its last run wrote.

The command writes a `.gitignore` in `.vsnap/` that ignores everything in
it, so you don't have to set the folder up. v-snap's search for visual tests
already skips folders whose names start with a dot, so these files never
run as tests.

## 4. Drawing a Film

A film's pose returns the view, and an `advance` function that moves time on
by some milliseconds. That's all v-snap needs, so films work with any
animation that a function can step. Like the rest of v-snap, they don't
depend on MVT. `advance` can also change the view's state part way through,
such as by releasing a button at 300 ms.

v-snap draws the view at the start, and then after every tick, which is 16 ms
by default. Each time, it runs the project's `prepare` step and then
draws. For an MVT view, `prepare` refreshes it, as a game loop would. A test
runs `prepare` once for each view, and a film runs it many times, so the
docs must say so.

- **The grid** has the frames at `everyMs`, each labelled with its time. A
  grid suits a model better than one long strip, because models shrink a
  large image before they look at it.
- **The change log** has a line for every tick, with the share of pixels
  that changed, and by how much in total. It covers the gaps between frames.

Three details came out of the prototype:

- **A film needs a `width` and a `height`.** A view's bounds change as it
  moves, so frames that followed them would each have a different size.
- **The check for a blank image must look at the frames,** before the labels
  are added. One prototype film was empty, because its pose passed the wrong
  shape of data. The labels hid that from v-snap's existing check. If every
  frame is blank, `draw` should say so.
- **Frames aren't shrunk by default.** Half size worked for smooth art. But
  it made Neon Monsoon's text unreadable, and dropped pixels from its
  sprites. v-snap already refuses to shrink pixel art in a test, for the
  same reason. Fewer frames, or a `crop`, keep a film small instead.

## 5. When to Use Something Else

`AGENTS.md` gets a line in its visual testing section, and the view skill
gets an example. Both should also cover what a picture doesn't replace:

- **A test.** A picture isn't a check, and it's soon deleted. If you fix
  a visual bug, or a view has a state worth protecting, write a test.
  Otherwise agents may look, be satisfied, and commit fewer tests.
- **The running game.** A pose shows one view. It can't show that input,
  loading, page layout or the whole game works. Text is drawn in v-snap's
  fonts, unless the project registers its own. Use a browser script for
  those.
- **A person's judgement.** A film can show that an ease overshoots. It
  can't show whether the movement feels good.

## 6. Keeping the Browser Warm

### 6.1 The Speed-Up

These were timed on one Windows machine, on 2026-12-15:

| Approach | Time for one look |
| --- | --- |
| v-snap from the command line | 6.8 s |
| v-snap in a process kept alive, Neon Monsoon's whole screen | 0.43 s |
| v-snap in a process kept alive, real edits to a tiny view | 0.40 to 0.54 s |
| A Playwright script, with the dev server already running | 3 to 5.5 s to load the game, up to 2 s for the screenshot, then the time to play to the right moment |

Without a warm browser, `draw` is about as fast as a browser script. With
one, it's at least 10 times faster. In the recorded scripts, the fixed waits
alone had a median total of 6.7 s, and a pose skips that time.

The saving is smaller than it sounds. An agent also spends time writing the
pose and looking at the image. Over about 400 recorded runs of a single
visual test file, 6.4 s each would come to about 45 minutes. The larger
gain is probably that an agent looks more often when a look is cheap. That
is a guess, and stage 1 should show whether agents use `draw` at all.

### 6.2 Starting and Stopping

The first `draw` starts the process if it isn't running. Later calls reuse
it, and each one resets its timer. After 10 idle minutes it closes its
browser and exits.

Starting it by hand must not be required. Agents forget such steps, lose track
of them when a long session is summarised, and often end without cleaning up.
The explicit commands are still there for when an agent needs them:

| Command | What it does |
| --- | --- |
| `v-snap start` | Starts the process early, such as while the agent is still writing code |
| `v-snap stop` | Closes the browser and exits |
| `v-snap status` | Prints what is running, and for which project |
| `v-snap draw --fresh` | Restarts the process first, in case an earlier picture left something behind |

### 6.3 Rules for the Warm Process

- **The timer runs in the process that owns the browser.** It then works
  even if the session that started it crashes. On the day this was written,
  12 headless browsers were still running after three days, holding 1.8 GB.
  A test runner had started them, and it didn't have a timer to close them.
- **Each checkout has its own process.** Sessions in the same checkout share
  it and take turns. Each worktree gets its own.
- **It loads only the project that it draws.** In the trial, a process that
  loaded all of this repo's projects took 78 s to start once, and failed to
  connect to a browser another time. With one project it started in 14 s,
  and every edit was redrawn. The cause wasn't found.
- **It never draws old code.** An agent may edit a file and call `draw` at
  once, before the file watcher has seen the edit. So the process must check
  the files for changes itself before it draws.
- **It restarts** when the config or the installed packages change.
- **It accepts calls from this machine's user only,** through a named pipe
  or a Unix socket. It runs any file that it is passed, so it mustn't listen
  on a port that a web page could reach.
- **It only makes `draw` faster.** If it can't start, `draw` runs without it,
  and says so.

## 7. Costs and Risks

- **v-snap gets a second purpose.** Its README is about tests alone. The two
  uses share their poses and their drawing code, so most of what's new is
  the command, the two functions and the grid. The README needs a short
  section, and the docs a page.
- **Types aren't checked.** Vitest removes the types without checking them.
  So a pose that passes a wrong argument may draw a blank image. The
  prototype did exactly that. The blank check in section 4 covers the worst of it.
- **Agents may not find it.** Section 5's notes should be enough, since
  agents reach for visual tests already. The trial in section 10 checks.
- **The warm process is the hard part.** Most of the risk is there, so it
  comes last, and only if the rest is used.

## 8. Options Ruled Out

Don't reopen these without new information.

- **Film snapshot tests.** v-snap fails a test when any pixel changes by
  more than 2 levels of 255. So one tuned ease would change most frames of a
  committed film. A grid also passes when a glitch falls between its frames,
  as the flicker did. A film of 12 whole game screens is twice the tests'
  size budget. Stills at the moments that matter still guard against
  regressions.
- **Video or GIF files.** Agents read still images. For a person, running
  the game, or a live preview, is better.
- **All the frames laid over each other in one image.** The prototype drew
  one, and the badge became a smear.
- **An automatic check for jerky movement.** It would need a threshold for
  every kind of movement. The change log leaves the judgement to its reader.

## 9. Open Questions

1. **Names.** Are `draw`, "picture" and "film" the right words?
2. **Existing tests.** Should `draw` also accept a visual test file, and draw
   its images without comparing them? It would let an agent look at a test's
   view without `-u`.
3. **Other renderers.** `createCanvasTest` makes a test function for a
   renderer that v-snap doesn't support. Does it also return the picture and
   film functions, or do they have creators of their own?
4. **The cost of the change log.** It needs every tick drawn, not only the
   grid's frames. That was cheap for small views. Measure it for a whole 3D
   screen before deciding whether a film can turn it off.
5. **A fresh page.** Should the warm process reload its page for each `draw`?
   That would stop one picture affecting the next, but the shaders would
   compile again. Measure it in stage 3.

## 10. Implementation Steps

Stop for review after each stage.

1. **Pictures.** Add the `v-snap` command with `draw`, `pixiPicture`,
   `threePicture` and `canvasPicture`, `zoom` and `crop`, and the `.vsnap/`
   folder. Test the command on a small project, as `plugin-project` tests the
   plugin. Write the docs page, and add the notes for agents.
2. **Films.** Add `pixiFilm`, `threeFilm` and `canvasFilm`, with the grid,
   the change log and the blank check. Run section 2's trial again on two
   real views.
3. **Check that agents use it.** After a few weeks of sessions, count the
   throwaway visual tests and the browser scripts again, against section 1.
   If agents still write throwaway tests, find out why before going on.
4. **The warm process,** if stage 3 says it's worth it. Test that it exits
   when idle, when its project's folder is deleted, and when its starter is
   killed. Test that its browser closes even if the process itself is
   killed. Test a `draw` straight after an edit, and two at once. Time it
   again on Windows, and for the first time on macOS and Linux.
