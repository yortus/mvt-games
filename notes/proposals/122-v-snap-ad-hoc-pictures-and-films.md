# Proposal: v-snap: ad-hoc pictures and filmstrips

> An agent that changes a view needs to see what it draws. Today it writes a
> throwaway visual test, and reads the reference images that the run writes.
> Then it joins and enlarges them with a script of its own, and deletes it
> all.
>
> This proposal adds a command, `npx v-snap draw <file>`. It draws the views
> that a visual test file poses, without comparing them with references. It
> writes the images to an ignored folder, lays them out on a labelled contact
> sheet, and prints the sheet's path. It can also crop and enlarge them, and
> show each one beside how it looked before.
>
> A **filmstrip** shows a view at several moments of an animation or a stretch
> of play. It can come with a log of what changed on every tick. Filmstrips
> are for looking at, and v-snap doesn't compare them with a reference. A
> later stage keeps a browser running between calls, which saves about 6
> seconds a look.

**Status:** stages 1 to 3 of section 12, the `draw` command, before and after,
and filmstrips, are built. The rest is proposed. Before that, prototypes of
filmstrips were drawn and tried twice (sections 2 and 5), and a warm browser
was timed (section 7). They were thrown away afterwards.

**Written:** 2026-12-15, against `vnext` at `080c37dc` and v-snap 0.8.1.
**Revised:** 2026-12-30, against `0fecb87e` and v-snap 0.9.0, after checking
the design against how agents worked on a standalone game. The changes are
listed in section 11.

**Related:** [v-snap's README](../../packages/libraries/v-snap/README.md),
[Chapter 17, Visual Tests](../../packages/sites/docs/chapters/17-visual-tests.md),
[042](../archive/042-visual-snapshot-tests.md), which designed v-snap, and
[121](../archive/121-v-snap-canvas-only.md), which gave each renderer its own
test function.

| # | Decision or recommendation | Section |
| --- | --- | --- |
| 1 | Support throwaway pictures as a second use of v-snap, beside its tests | 1 |
| 2 | Expose it as a command, `v-snap draw`, with Vitest running behind it | 3.1 |
| 3 | Draw ordinary visual test files, with the test functions that exist already, and skip the comparison | 3.2 |
| 4 | Lay the pictures out on labelled sheets, and start another sheet rather than shrink them | 3.3 |
| 5 | Make zoom, crop and the choice of pictures flags of the command | 3.4 |
| 6 | Keep the throwaway files and all images in `.vsnap/`, which ignores itself | 3.5 |
| 7 | Search upwards for the config, and load only the project that is drawn | 3.6 |
| 8 | Keep the pictures from before the latest change, and show the two side by side | 4 |
| 9 | Draw animations as filmstrips, for looking only, and not as snapshot tests | 5, 9 |
| 10 | Let a filmstrip's pose choose its moments, by time or by a condition | 5.2 |
| 11 | Offer a change log with a filmstrip, and count the pixels that change and then change back. It needs a still camera | 5.3 |
| 12 | Tell agents about it in `AGENTS.md` and the view skill, and say when a test is still needed | 6 |
| 13 | Later, keep a browser warm behind the same command. It starts by itself, and closes after 10 idle minutes | 7 |

## 1. How Agents Look at Views Today

The recorded sessions show how agents check their own visual work. All of
these counts come from matching file names and commands, so they are rough.

### 1.1 Across the Repo

These cover the sessions up to 2026-12-15.

| Approach | How often | Drawback |
| --- | --- | --- |
| Visual tests, throwaway ones included | 800 commands | Slow to start. A throwaway one also leaves references to clean up |
| Playwright scripts, most of them against a dev server | 170 scripts | The script must play to the right moment in real time |
| Scripts that zoom, crop or stitch images | 80 commands | Extra work on images that already exist |
| The thumbnail generator | 85 commands | It draws only an entry's card pictures |

### 1.2 In One Standalone Game

A standalone game is the hardest user of this feature, and so a good judge of
it. It has a large 3D screen in pixel art, a camera that follows the player,
and dozens of states to look at. These are from 16 of its sessions, from
2026-12-06 to 2026-12-30.

| What agents did | How often |
| --- | --- |
| Wrote a throwaway visual test, or rewrote one | 113 scripts |
| Ran a command on a throwaway test | 275 commands, with a median of 9 s each |
| Drew several images from one throwaway test | 62 of the 113 scripts |
| Built the whole game in the pose, rather than one view | 74 of the 113 scripts |
| Waited in the pose for the game to reach some state | 27 of the 113 scripts |
| Printed values from the pose, or threw an error to show them | About 20 of the 113 scripts |
| Joined, enlarged or cropped images with a script of their own | 285 commands |
| Read an image | 1,255 reads |
| Played the real page with a browser script | about 160 commands |

The scripts that join images are the clearest sign of what is missing. Agents
wrote them again in session after session. Where a script had a setting for
the number of columns, it was nearly always two.

### 1.3 What a Throwaway Test Lacks

A throwaway test works, but it's the wrong tool in these ways:

- It writes its images beside the real references. They show up in the
  editor and in `git status` until someone deletes them.
- Its second run fails if the view changed, though changing the view was the
  point. So it needs `-u`, which overwrites the earlier image. An agent that
  wants to compare the two has to copy the first one away in time.
- It has the limits that a committed image needs. The size budget stopped 11
  of the 275 commands.
- Each image is a file of its own, so looking at eight takes eight reads, or a
  script to join them.
- It can't show motion.

## 2. The First Filmstrip Trial

The first prototype was a helper of about 70 lines. It called a function to
move time on, drew the view after each tick, and laid the frames out in a
grid.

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

The flicker's 64 ms grid was identical, byte for byte, to the correct one. The
change log showed it at once, as two ticks of change in the middle of a run of
zeros.

This was a small trial. It used one simple view, one agent for each format,
and a precise description. Section 5.3 has a second trial, on a whole game's
screen, where the log does much less well.

Filmstrips of three real views were easy to read too:

| Filmstrip | Size | Time to draw |
| --- | --- | --- |
| The badge, 17 frames at 160 by 60 | 17 KB | 30 ms, for all 65 ticks |
| The puzzles' pointer, 21 frames at 150 by 80 | 16 KB | 38 ms |
| Neon Monsoon's whole screen, 12 frames at 240 by 320 | 70 KB | 262 ms, with the first draw's set-up |

## 3. Drawing Pictures

### 3.1 The Command

```sh
npx v-snap draw .vsnap/lever.tsx
```

It draws every view that the file poses, and prints what to open next:

```
sheet       V:/games/fruit/.vsnap/images/lever/sheet.png   1752 x 1066, 4 pictures
            at rest
            pulled halfway
            pulled
            sprung back
pictures    V:/games/fruit/.vsnap/images/lever/   each 852 x 480
```

It also prints what the poses wrote with `console.log`, under each picture's
name. Agents want to know where a robot is as well as how it looks, and some
of them threw an error to find out.

If a pose throws, or its view can't be drawn, the command says which, and
draws the rest. It then exits with an error. A blank picture is drawn too, and
reported, but isn't an error. The images aren't compared with anything, so a
picture can't pass or fail.

The other ways to expose it were weighed:

| Option | Why not |
| --- | --- |
| A library that a script imports | Drawing a view needs a browser, the project's Vite config and its view settings. Something still has to run them |
| An npm script | It would only wrap the command, and passing arguments through `--` is awkward |
| An MCP server | Each client has to be configured, and not every agent supports MCP. But it could return an image directly, which saves the agent a call, so it may be worth adding later on top of the same code |

### 3.2 The File

A throwaway file is a visual test file. It uses the functions that exist
already, with the options they have today:

```tsx
// .vsnap/lever.tsx
import { pixiTest } from 'v-snap/pixi';
import { poseLever } from '../src/views/visual-tests/pose-lever';

pixiTest('at rest', () => poseLever(0));
pixiTest('pulled', () => poseLever(200));
```

So agents don't have a second set of functions to learn. This has three
other benefits:

- **A useful picture becomes a test by moving its file** into a
  `visual-tests/` folder, with its imports corrected.
- **`draw` works on the visual tests that a project has already.** You can
  look at a test's view without `-u`, which was awkward before.
- **A renderer of your own works as it is.** A test function made with
  `createCanvasTest` draws pictures too.

The seeded random numbers, the fonts and the software drawing stay the same as
in a test. The size budget is different. The tests' budget of 500,000 pixels
keeps committed images small, and these images aren't committed. `draw` has a
limit of its own, so that a mistake doesn't draw an enormous image. Start with
4 million pixels, which is a little more than a 2560 by 1440 screen. A smooth
view that a test draws at half size, to fit the budget, is therefore drawn at
full size here.

### 3.3 Sheets

A sheet, short for contact sheet, has every picture that the file draws, in
order, each labelled with its name. It's the image to open first. The pictures
are also saved one by one, at full size.

- **Pictures are never shrunk to fit.** They fill a row, then the next. When
  a sheet is full, the command starts another. In the standalone game, frames
  at half size still showed who was where, but not small text.
- **A sheet is at most 2,000 pixels each way.** Models shrink a large image
  before they look at it. A sheet 3,424 pixels wide was shown to an agent at
  2,576, so its pixels no longer matched the game's. At 2,000 pixels, a sheet
  has room for six to eight of the standalone game's screens, two across,
  which is how agents laid them out by hand. Different models have different
  limits, so treat this as a starting point.
- **A picture larger than a sheet gets one to itself,** at its full size.
- **One picture doesn't need a sheet,** so the command prints its own path.

### 3.4 Looking Closer

| Flag | What it does |
| --- | --- |
| `-t <name>` | Draws only the pictures whose names match, as Vitest's `-t` does |
| `--crop <x,y,width,height>` | Shows only that part of each picture on the sheet |
| `--zoom <n>` | Enlarges the pictures on the sheet by a whole number, with hard edges |

```sh
npx v-snap draw .vsnap/lever.tsx -t pulled --crop 200,60,120,90 --zoom 4
```

They are flags, rather than options in the file, because an agent usually
decides to look closer after it has seen the sheet. It can then look again
without editing the file, and a test file never needs them at all.

Both work on the finished image. So they work the same way for every renderer,
and on pictures that were drawn earlier (section 4). Zooming in on smooth art
shows its real pixels, enlarged. To see it drawn larger instead, scale the view
in its pose.

### 3.5 The Folder

`draw` accepts a file anywhere inside the project's root. The docs recommend
`.vsnap/`, in that root. From there, a file can import the project's views
and packages as usual.

```
.vsnap/
├── .gitignore           Ignores everything in .vsnap/, itself included
├── lever.tsx            A throwaway file
└── images/
    └── lever/           One folder for each file that was drawn
        ├── sheet.png
        ├── at-rest.png
        ├── pulled.png
        ├── last/        Each picture before the latest change (section 4)
        └── kept/        The sets that `--keep` kept (section 4)
```

A file outside `.vsnap/`, such as a project's own visual test file, keeps its
path in the name of its folder, such as
`images/src/hud/visual-tests/hud-view/`. Two folders may each have a file of
one name.

The command writes the `.gitignore`, so you don't have to set the folder up.
v-snap's search for visual tests already skips folders whose names start with
a dot, so these files never run as tests.

Linters don't skip them. ESLint checks folders that start with a dot, so in
this repo a hurried throwaway file would fail `npm run lint`. The repo's
`eslint.config.ts` has to ignore `**/.vsnap/**`, and v-snap's docs should
suggest the same.

### 3.6 Finding the Project

The command has to find the `vsnap()` call that covers the file, since that
call names the Vite config, the fonts and the view settings.

It can't leave this to Vitest. Vitest uses the first `vitest.config` or
`vite.config` that it finds, from the current folder upwards. A standalone
game has a `vite.config.ts` of its own, but its `vsnap()` call is in the
repo's root config. So from the game's folder, Vitest stops at a config that
doesn't call `vsnap()`.

- **The command searches upwards from the file,** and goes on past a config
  that doesn't have a `vsnap()` call whose root holds the file. If two calls
  match, it picks the one with the nearest root. `--config <path>` names a
  config instead.
- **It loads only that call's project.** This repo's root config has a call
  for each site and each game. Each of the others must return without adding a
  project, or bundling anything. In the trial of section 7.3, loading them all
  took 78 s once.

## 4. Before and After

After a change, an agent has to judge whether the view changed as it meant, and
whether anything else changed too. That needs the old picture beside the new
one.

```sh
npx v-snap draw .vsnap/lever.tsx --beside last
```

This draws a sheet with a row for each picture, showing the old one, then the
new one. A picture that didn't change at all is named in the output, and left
off the sheet. That is useful in itself, since it shows that a change didn't
reach a view that it shouldn't have.

| `--beside` | What it shows beside each picture |
| --- | --- |
| `last` | The picture from before the latest change |
| `reference` | The test's reference image, if the file is a visual test file |
| Any other name | The pictures that an earlier `draw --keep <name>` kept |

- **`last` is kept without being asked for.** It's easy to think of saving the
  "before" only once the change is made. When a draw changes any
  picture, `last` becomes a copy of all of them as they were. So drawing twice
  without a change, such as to zoom in, doesn't lose it.
- **`last` changes as a whole.** The first design kept each picture's own most
  recent version that was different. A picture that the latest change missed
  would then be shown beside a much older one, as if the change had reached
  it. The cost is that a draw of one picture with `-t` moves the others on
  too, so a change that takes several tries needs `--keep`.
- **The output says where each picture changed,** as a rectangle that `--crop`
  takes. If a crop misses the change, a note says so.
- **With `reference`, a picture is unchanged if its test would pass.**
- **`--keep <name>` keeps a set for longer.** Use it before a change that will
  take several tries, or to compare three designs of one thing.
- **`--crop` and `--zoom` apply to both sides,** because full-size images are
  what is kept.

This only compares pictures to help someone look. It never fails, and it isn't
a replacement for a test's comparison.

## 5. Drawing a Filmstrip

A filmstrip is a series of still frames, taken from an animation or a stretch
of play, and laid out on a sheet. It's an image, not a video.

### 5.1 Frames at Regular Times

A filmstrip needs a function of its own, because a test's pose returns a view at
one moment, and a filmstrip's needs a way to move time on. The functions are
`pixiFilmstrip`, in `v-snap/pixi`, `threeFilmstrip`, in `v-snap/three`, and
`canvasFilmstrip`, in `v-snap`.

```tsx
// .vsnap/lever-pull.tsx
import { advanceTime } from '@mvtjs/pixi';
import { pixiFilmstrip } from 'v-snap/pixi';

pixiFilmstrip('the pull', { width: 240, height: 300, frames: 12, everyMs: 64 }, () => {
    const lever = createLever();
    return { view: lever, advance: (ms) => advanceTime(ms, lever) };
});
```

A renderer that v-snap doesn't support doesn't get a filmstrip function of its
own for now. `createCanvasTest` makes only a test function. You can still make
a filmstrip of such a view with `canvasFilmstrip`, by drawing it to its canvas
in `advance`. Add a `createCanvasFilmstrip` once someone needs more than that.

The pose returns the view, and an `advance` function that moves time on by
some milliseconds. So filmstrips work with any animation that a function can
step. Like the rest of v-snap, they don't depend on MVT. `advance` can also
change the view's state part way through, such as by releasing a button at
300 ms.

v-snap calls `advance` one tick at a time, which is 16 ms by default, and waits
for it if it returns a promise, as `advanceTime` does. A frame is drawn on the
first tick that reaches its time, so ticks are never cut short. After
each tick that it draws, it first runs the project's `prepare` step. For an
MVT view, `prepare` refreshes it, as a game loop would. A test runs `prepare`
once for each view, and a filmstrip runs it many times, so the docs must say so.

The frames are laid out on a sheet by section 3.3's rules, each labelled with
its time. Four details came out of the prototypes:

- **A filmstrip needs a `width` and a `height`.** A view's bounds change as it
  moves, so frames that followed them would each have a different size.
- **The check for a blank image must look at the frames,** before the labels
  are added. One prototype filmstrip was empty, because its pose passed the
  wrong shape of data. The labels hid that from v-snap's existing check. If
  every frame is blank, `draw` should say so.
- **`--crop` keeps a filmstrip small.** A crop of a game's screen fits many more
  frames on a sheet, at full size.
- **A filmstrip function only works in `draw`.** In a visual test run, it
  throws an error that says so.

Three more came out of building it:

- **Each filmstrip has sheets of its own,** and each frame is saved as a picture
  too. So `--beside`, `--keep`, `--crop` and `--zoom` work on frames.
- **If every frame is the same, a note says so.** The usual cause is an
  `advance` that doesn't move the view.
- **A filmstrip has at most 64 million pixels,** since Node holds every frame
  until the run ends. That is 156 of the standalone game's screens.

### 5.2 Frames at Chosen Moments

Regular times suit an animation. They don't suit a stretch of play, where you
want to see the warning, the door as it opens, and the player caught in it. An
agent can't work out those times in advance, so today its pose steps the game
until some condition holds. It repeats the whole lead-up for each picture.

So a pose can return the moments to draw, in order, in place of `frames` and
`everyMs`:

```tsx
pixiFilmstrip('through the airlock', { width: 852, height: 480 }, () => {
    const { model, view } = startGame();
    const { airlock } = model;
    return {
        view,
        advance: (ms) => advanceTime(ms, model, view),
        moments: [
            { label: 'as the game starts', atMs: 0 },
            { label: 'the warning', when: () => airlock.phase === 'warning' },
            { label: 'the door opens', when: () => airlock.phase === 'open' },
        ],
    };
});
```

v-snap steps the filmstrip until the next moment arrives, and draws it. A
filmstrip stops after 20 seconds of its own time by default, so that a
condition that never holds doesn't run for ever. It then draws the moments
that it reached, names the one that it was waiting for, and exits with an
error, since a picture that was asked for is missing.

### 5.3 The Change Log

A sheet of frames misses whatever happens between them. The change log covers
the gaps. It draws every tick, and has a line for each one:

| Column | What it shows |
| --- | --- |
| Changed | The share of pixels that changed since the tick before, and by how much in total |
| Changed back | How many pixels changed on this tick, and returned to their old colour on the next, with the box that holds them |

The second column is new. The first trial's log had only the first, and that
was enough for a small view that was otherwise still. A second trial, on
2026-12-30, planted a glitch in the standalone game's whole screen, at 852 by
480. It was a white square of 16 by 16 pixels, drawn for one tick.

| Whole screen | Changed, at the glitch | Changed back, at the glitch |
| --- | --- | --- |
| The camera still, with little else moving | 0.14%, the same as an ordinary tick shortly before | **272 pixels, against about 20 on the ticks around it** |
| The camera scrolling, in a fight | 23%, like the ticks around it | 6,932 pixels, like the ticks around it |

So the "changed back" count finds a glitch that the share misses. But when the
camera scrolls, almost everything changes on every tick, and neither column
helps. The docs must say this, and suggest a pose with a still camera, a
single view, or a crop. The log itself should say it too, when most of its
ticks changed more than a tenth of the image. The count also finds only
changes that last one tick.

The log has a performance cost as well. The game's screen took 80 to 137 ms a
tick to draw, so a filmstrip of one second took 5 to 8 s. Drawing 12 frames
alone would take between 1 and 2 s.

- **A filmstrip with regular times has a log,** unless it sets
  `changeLog: false`. It's usually short, and about movement, which is what
  the log is for.
- **A filmstrip with chosen moments doesn't,** unless it sets
  `changeLog: true`. It can run for many seconds of play, and every tick would
  have to be drawn.

### 5.4 The Trial on Real Views

Section 2's trial was run again on the finished command, on 2026-12-31. The
views were the fruit machine's lever, which is a three.js object, and the
standalone game's whole screen, with its camera still. One fresh agent judged
all the versions of each view, from the sheets and the logs. Neither was told
how many had bugs.

| View | Versions | Bugs found | Correct versions passed |
| --- | --- | --- | --- |
| The lever, 12 frames, one every 64 ms | 5 | 4 of 4 | 1 of 1 |
| The game's screen, 6 frames, one every 96 ms | 4 | 3 of 3 | 1 of 1 |

- **Only the log showed three of the seven bugs,** each of which lasted for one
  tick between two frames: a white square of 16 by 16 pixels, a jump of the
  whole screen, and the lever vanishing.
- **A fast-moving view is harder to judge.** When the lever vanished, its log's
  numbers went down, since a fast swing changes back on every tick anyway. The
  agent found it from the place that changed back, which was the lever's base,
  and by comparing the log with the other versions'.
- **Having a correct version to compare with helped both agents.** An agent at
  work often doesn't have one, so these results may flatter the log.
- **Both agents asked for a picture of each odd tick.** They would have to draw
  again for it, with a moment at that time. The command could save the ticks
  that stand out, but it would need a rule for which those are, so this waits
  for stage 4 to show whether agents miss it.

This too was a small trial, with one agent for each view.

## 6. When to Use Something Else

`AGENTS.md` gets a line in its visual testing section, and the view skill
gets an example. Both should also cover what a picture doesn't replace:

- **A test.** A picture isn't a check, and it's soon deleted. If you fix
  a visual bug, or a view has a state worth protecting, write a test.
  Otherwise agents may look, be satisfied, and commit fewer tests.
- **The running game.** A pose shows one view. It can't show that input,
  loading or the page's layout works. Text is drawn in v-snap's fonts, unless
  the project registers its own. Use a browser script for those. The
  standalone game's sessions had about 160 such runs, and `draw` would replace
  only some of them.
- **A person's judgement.** A filmstrip can show that an ease overshoots. It
  can't show whether the movement feels good.

They should also suggest **a shared pose that starts the game**. In the
standalone game, two thirds of the throwaway scripts built the whole game
first, and each wrote that set-up out again. One function that starts the game
in a given place saves more typing than any part of this command. It belongs
in the game, beside its visual tests, since only the game can say how it
starts.

## 7. Keeping the Browser Warm

### 7.1 The Speed-Up

These were timed on one Windows machine, on 2026-12-15:

| Approach | Time for one look |
| --- | --- |
| v-snap from the command line | 6.8 s |
| v-snap in a process kept alive, Neon Monsoon's whole screen | 0.43 s |
| v-snap in a process kept alive, real edits to a tiny view | 0.40 to 0.54 s |
| A Playwright script, with the dev server already running | 3 to 5.5 s to load the game, up to 2 s for the screenshot, then the time to play to the right moment |

Without a warm browser, `draw` is about as fast as a browser script. With
one, it's at least 10 times faster for a small view. In the recorded scripts,
the fixed waits alone had a median total of 6.7 s, and a pose skips that time.

A warm browser saves only the start, which is about 6 s. A filmstrip of a whole
game's screen spends most of its time drawing, and would still take seconds.
An agent also spends time writing the pose and looking at the image. Over the
275 throwaway runs of section 1.2, 6 s each comes to about 27 minutes in three
and a half weeks. The larger gain is probably that an agent looks more often
when a look is cheap, but that is a guess.

### 7.2 Starting and Stopping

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

### 7.3 Rules for the Warm Process

- **The timer runs in the process that owns the browser.** It then works
  even if the session that started it crashes. On the day this was written,
  12 headless browsers were still running after three days, holding 1.8 GB.
  A test runner had started them, and it didn't have a timer to close them.
- **Each checkout has its own process.** Sessions in the same checkout share
  it and take turns. Each worktree gets its own.
- **It loads only the project that it draws** (section 3.6). In the trial, a
  process that loaded all of this repo's projects took 78 s to start once, and
  failed to connect to a browser another time. With one project it started in
  14 s, and every edit was redrawn. The cause wasn't found.
- **It never draws old code.** An agent may edit a file and call `draw` at
  once, before the file watcher has seen the edit. So the process must check
  the files for changes itself before it draws.
- **It restarts** when the config or the installed packages change.
- **It accepts calls from this machine's user only,** through a named pipe
  or a Unix socket. It runs any file that it is passed, so it mustn't listen
  on a port that a web page could reach.
- **It only makes `draw` faster.** If it can't start, `draw` runs without it,
  and says so.

## 8. Costs and Risks

- **v-snap gets a second purpose.** Its README is about tests alone. The two
  uses share their files, their poses and their drawing code, so most of
  what's new is the command, the sheets and the filmstrips. The README needs a
  short section, and the docs a page.
- **One file has two meanings.** `pixiTest` in a file that `draw` runs doesn't
  test anything. The folder makes that clear for a throwaway file, and the
  command's help and docs say that it compares nothing.
- **Types aren't checked.** Vitest removes the types without checking them.
  So a pose that passes a wrong argument may draw a blank image. The first
  prototype did exactly that. Reporting blank pictures covers the worst of it.
- **Agents may not find it.** Section 6's notes should be enough, since
  agents reach for visual tests already. Stage 4 checks.
- **The warm process is the hard part.** Most of the risk is there, so it
  comes last, and only if the rest is used.

## 9. Options Ruled Out

Don't reopen these without new information.

- **Picture functions beside the test functions,** such as `pixiPicture`. An
  earlier version of this proposal had three. They took the same poses and
  options as the test functions, so an agent would have had to learn a second
  name for each, and change it to keep a picture as a test.
- **Zoom and crop as options in the file.** See section 3.4.
- **Filmstrip snapshot tests.** v-snap fails a test when any pixel changes by
  more than 2 levels of 255. So one tuned ease would change most frames of a
  committed filmstrip. A grid also passes when a glitch falls between its
  frames, as the flicker did. A filmstrip of 12 whole game screens is far over
  the tests' size budget. Stills at the moments that matter still guard
  against regressions.
- **"Film" as the name.** It sounds like a video. The browsers' performance
  tools already use "filmstrip" for a row of still frames.
- **Video or GIF files.** Agents read still images. For a person, running
  the game, or a live preview, is better.
- **All the frames laid over each other in one image.** The prototype drew
  one, and the badge became a smear.
- **An automatic check for jerky movement.** It would need a threshold for
  every kind of movement. The change log leaves the judgement to its reader.

## 10. Open Questions

1. **Looking closer without drawing again.** A crop only needs the saved
   image, so it could skip Vitest and take well under a second. But the saved
   image may be older than the code. Decide once stage 1 shows how often
   agents crop.
2. **A fresh page.** Should the warm process reload its page for each `draw`?
   That would stop one picture affecting the next, but the shaders would
   compile again. Measure it in stage 5.

## 11. Changes on 2026-12-30

The first version was checked against a standalone game's sessions, and
revised:

- Pictures use the existing test functions, and `draw` accepts existing visual
  test files. This settled two of the first version's open questions.
- Zoom and crop became flags.
- Sheets, before and after, chosen moments, and printing `console.log` were
  added.
- The change log gained its "changed back" count, and its limits were
  measured. This settled the open question about its cost.
- The search for the config, and the lint rule, were added.
- Filmstrips for renderers that v-snap doesn't support were left until someone
  needs them (section 5.1).

## 12. Implementation Steps

Stop for review after each stage.

1. ~~**Pictures.** Add the `v-snap` command with `draw`, its search for the
   config, the `.vsnap/` folder, sheets, `-t`, `--crop` and `--zoom`, and the
   poses' `console.log` output. Test the command on a small project, as
   `plugin-project` tests the plugin, with a second project whose own
   `vite.config.ts` is nearer than the config that calls `vsnap()`. Ignore
   `.vsnap/` in this repo's ESLint config. Write the docs page, and add the
   notes for agents.~~ Done. The docs page is
   [Looking at Views](../../packages/libraries/v-snap/docs/looking-at-views.md).
   A small view takes about 3 s from the command line, and ten whole screens
   of the standalone game took 10 s.
2. ~~**Before and after.** Add `--beside` and `--keep`. Test that drawing twice
   without a change keeps the last different version.~~ Done, with `last`
   changed as section 4 says. On the standalone game, comparing 26 scenes with
   their references took 7 s.
3. ~~**Filmstrips.** Add `pixiFilmstrip`, `threeFilmstrip` and
   `canvasFilmstrip`, with regular times, chosen moments, the change log and
   the blank check. Run section 2's trial again on two real views, one of them
   in a standalone game.~~ Done. Section 5.4 has the trial.
4. **Check that agents use it.** The `/draw-review` skill
   (`.claude/skills/draw-review/`) reads the transcripts of past sessions. It
   lists each draw, its time and any trouble, and the throwaway tests, image
   scripts and browser scripts that agents wrote, to count against section 1.
   Run it about a week after the merge of 2026-12-31, then as needed. If agents
   still write throwaway tests in `visual-tests/`, find out why before going
   on. Before stage 5, find out where a slow draw's time goes: a warm browser
   saves the start-up, but not the drawing of a big 3D scene.
5. **The warm process,** if stage 4 says it's worth it. Test that it exits
   when idle, when its project's folder is deleted, and when its starter is
   killed. Test that its browser closes even if the process itself is
   killed. Test a `draw` straight after an edit, and two at once. Time it
   again on Windows, and for the first time on macOS and Linux.
