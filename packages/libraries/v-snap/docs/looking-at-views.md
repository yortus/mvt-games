# Looking at Views

While you work on a view, you often want to see what it draws now. The
`v-snap draw` command shows you. It draws the views that a visual test file
poses, and saves them as pictures, without testing them. It suits AI agents
especially, since an agent can open an image but can't watch your screen.

- [Drawing a File](#drawing-a-file)
- [Drawing Several Files](#drawing-several-files)
- [Throwaway Files](#throwaway-files)
- [Sheets](#sheets)
- [Looking Closer](#looking-closer)
- [Before and After](#before-and-after)
- [Filmstrips](#filmstrips)
- [What Happens Between the Frames](#what-happens-between-the-frames)
- [Printing Values](#printing-values)
- [When Something Goes Wrong](#when-something-goes-wrong)
- [How a Picture Differs From a Test's Image](#how-a-picture-differs-from-a-tests-image)
- [How the Command Finds Your Config](#how-the-command-finds-your-config)
- [When to Use Something Else](#when-to-use-something-else)

## Drawing a File

Name a visual test file:

```sh
npx v-snap draw src/hud/visual-tests/hud-view.test.tsx
```

The command draws every view in the file, and prints which image to open:

```
sheet       C:/game/.vsnap/images/src/hud/visual-tests/hud-view/sheet.png   532 x 122, 2 pictures
            at the start
            a high score
pictures    C:/game/.vsnap/images/src/hud/visual-tests/hud-view/   each 242 x 68

open        C:/game/.vsnap/images/src/hud/visual-tests/hud-view/sheet.png
```

The last lines repeat which images to open. So if the output is long, you can
read only its end.

It never writes the tests' reference images. So you can draw a
view as often as you like, while its test still passes or fails as before.

## Drawing Several Files

Name as many files as you like:

```sh
npx v-snap draw src/hud/visual-tests/hud-view.test.tsx src/map/visual-tests/map-view.test.tsx
```

This takes less time than a command for each file, since the browser
starts only once. The output has a part for each file, and each file has sheets
of its own. The options apply to every file, so `-t` can leave out all the
pictures of some of them.

One config has to cover all the files. If you have several, draw the files of
each in a command of its own.

## Throwaway Files

To look at a state that has no test, write a file for it in `.vsnap/`, a
folder in your project's root. It's an ordinary visual test file, with the
same test functions and options:

```tsx
// .vsnap/lever.tsx
import { pixiTest } from 'v-snap/pixi';
import { LeverView } from '../src/lever-view';

pixiTest('at rest', () => LeverView({ angle: () => 0 }));
pixiTest('pulled', () => LeverView({ angle: () => 60 }));
```

```sh
npx v-snap draw .vsnap/lever.tsx
```

- **Name the file as you like.** It doesn't need to end in `.test.tsx`.
- **It never runs as a test.** v-snap leaves out folders whose names start
  with a dot when it looks for test files.
- **git ignores the folder.** The command writes a `.gitignore` there, which
  ignores everything in it, itself included.
- **A useful picture can become a test.** Move the file to a `visual-tests/`
  folder, end its name in `.test.tsx`, and correct its imports.

ESLint checks folders that start with a dot, so tell it to leave this one
out:

```js
// eslint.config.js
export default [
    { ignores: ['**/.vsnap/**'] },
];
```

## Sheets

A sheet, short for contact sheet, holds the pictures side by side, in the
file's order, each under its name. It's the image to open first.

- **Pictures are never shrunk.** They fill a row, then the next. When a
  sheet is full, the command starts another.
- **A sheet is at most 2,000 pixels each way.** AI models shrink an image
  that is much larger, and small details are lost. A picture that is larger
  than a sheet gets one to itself.
- **Each picture is also saved on its own,** at full size, in the folder that
  the command prints.
- **One picture doesn't need a sheet,** so the command prints its own path.

The next time you draw the same file, its new images replace the old ones.
With `-t`, only the pictures that you choose are replaced. If a picture
changed, the command keeps the old ones too, so that you can
[compare them](#before-and-after).

## Looking Closer

| Option | What it does |
| --- | --- |
| `-t <name>` | Draws only the pictures whose names match, as Vitest's `-t` does |
| `--crop <x,y,width,height>` | Shows only this part of each picture on the sheet |
| `--zoom <n>` | Enlarges the pictures on the sheet `n` times, with hard edges |
| `--beside <set>` | Shows each picture beside an earlier one. See [Before and After](#before-and-after) |
| `--keep <name>` | Keeps the pictures, to compare with later |
| `--config <path>` | Uses this Vitest config, in place of the one that the command finds |

For example, this shows a part of one picture, at four times its size:

```sh
npx v-snap draw .vsnap/lever.tsx -t pulled --crop 200,60,120,90 --zoom 4
```

Cropping and zooming change only the sheet. The pictures saved on their own
stay whole. Zooming enlarges the pixels that were drawn, so it doesn't add
detail to a smooth view. To see one drawn larger, scale the view in its pose.

## Before and After

Once you've changed a view, you want to know whether it changed as you meant,
and whether anything else changed too. Add `--beside last`:

```sh
npx v-snap draw .vsnap/lever.tsx --beside last
```

The sheet then has a row for each picture that changed, with the old one
first. A picture that stayed the same is named in the output, and left off
the sheet:

```
sheet       C:/game/.vsnap/images/lever/sheet.png   532 x 122, 1 picture
            pulled: 214 pixels changed, in 116,108,16,16
unchanged   at rest
pictures    C:/game/.vsnap/images/lever/   each 242 x 68

open        C:/game/.vsnap/images/lever/sheet.png
```

The four numbers are the smallest rectangle that holds every changed pixel,
in the form that `--crop` takes. So if a change is hard to see, crop to those
numbers and zoom in. Both pictures are cropped and enlarged alike.

`--beside` takes one of these:

| Set | What it shows beside each picture |
| --- | --- |
| `last` | The picture from before the latest change |
| `reference` | The test's reference image, if the file is a visual test file |
| Any other name | The picture that an earlier draw kept, with `--keep <name>` |

**`last` is always there.** You don't need to save anything before you make a
change, as long as you've drawn the file once. When a draw changes any
picture, the command keeps the whole file's pictures from before that draw.
If you draw again without a change, such as to zoom in, `last` stays as it
was.

Every change replaces `last`, even one that you see in a draw with `-t`. So if
a change will take several tries, keep the pictures under a name first. Then
compare each try with them:

```sh
npx v-snap draw .vsnap/lever.tsx --keep before
npx v-snap draw .vsnap/lever.tsx --beside before
```

If you keep pictures under the same name again, they replace the ones that
were there. With `-t`, only the pictures that you choose are replaced.

**With `reference`, a picture is unchanged if its test would pass.** A test
allows small differences, since another machine may have drawn the reference.
With the other sets, any difference counts.

This is only for looking. The command doesn't fail because a picture changed.

## Filmstrips

A picture shows one moment. To see an animation, or a stretch of play, draw a
filmstrip: a series of still frames on one sheet, each labelled with its time.
`pixiFilmstrip`, from `v-snap/pixi`, draws one of a Pixi view:

```tsx
// .vsnap/lever-pull.tsx
import { pixiFilmstrip } from 'v-snap/pixi';
import { createLever } from '../src/lever';

pixiFilmstrip('the pull', { width: 240, height: 300, frames: 12, everyMs: 64 }, () => {
    const lever = createLever();
    lever.pull();
    return { view: lever.view, advance: (deltaMs) => lever.update(deltaMs) };
});
```

The pose returns the view, and an `advance` function that moves time on by
some milliseconds. v-snap calls `advance` once for each tick, which is 16 ms
unless you set `tickMs`. If `advance` returns a promise, v-snap waits for it.
Your function can also change something part way through, such as let go of a
button after 300 ms.

`threeFilmstrip`, from `v-snap/three`, does the same for a three.js object, and
`canvasFilmstrip`, from `v-snap`, for a canvas that `advance` draws again. Each
takes the options of its renderer's test function, and these:

| Option | What it does |
| --- | --- |
| `frames` | How many frames to draw. The first shows the view as the pose returns it |
| `everyMs` | The time between frames. Each is drawn on the first tick that reaches its time |
| `tickMs` | The length of a tick, in milliseconds. The default is 16 |
| `maxMs` | How long to wait for the last [chosen moment](#choosing-the-moments). The default is 20,000 |
| `changeLog` | Whether to print [what happens between the frames](#what-happens-between-the-frames) |

- **Set the `width` and `height`.** A view's bounds change as it moves, so
  frames that followed them would differ in size. As in a test, each frame
  starts at 0, 0, so a view that is centred there needs a container that
  moves it into the frame.
- **`prepare` runs before each frame,** where a test runs it once. It's an
  [option for every test](renderers.md#preparing-and-disposing-of-views).
- **`-t`, `--crop`, `--zoom`, `--beside` and `--keep` work on frames** as they
  do on pictures. Crop a large view, and more of its frames fit on a sheet.
- **A filmstrip isn't a test.** If a test run finds one, it fails, and its
  message says so. So keep filmstrips in `.vsnap/`.

### Choosing the Moments

Regular times suit an animation. In a stretch of play, you may want to see the
warning, then the door as it opens, and you can't tell when they will come. So
the pose can return the moments to draw, in order, in place of `frames` and
`everyMs`:

```tsx
pixiFilmstrip('through the airlock', { width: 852, height: 480 }, () => {
    const { game, view } = startGame();
    return {
        view,
        advance: (deltaMs) => game.update(deltaMs),
        moments: [
            { label: 'as the game starts', atMs: 0 },
            { label: 'the warning', when: () => game.airlock.phase === 'warning' },
            { label: 'the door opens', when: () => game.airlock.phase === 'open' },
        ],
    };
});
```

v-snap moves time on until each moment comes, then draws it. It waits for
20 seconds of the filmstrip's own time in all, unless you set `maxMs`. If a
moment still hasn't come, the command draws those before it, names the one that
it was waiting for, and exits with code 1.

## What Happens Between the Frames

A glitch that lasts for one tick can fall between two frames. So under a
filmstrip with regular frames, the command also prints a change log. It has a
row for each tick, and ticks in a row that changed nothing share one:

```
the pull
changes     tick    changed   amount   changed back
            16 ms   1.83%     86       0
            32 ms   1.93%     289      256 in 400,200,16,16
            48 ms   1.91%     288      0
            64 ms   1.84%     84       0
```

| Column | What it shows |
| --- | --- |
| `changed` | The share of the image's pixels that changed since the tick before |
| `amount` | How much they changed by in total. A pixel that goes from black to white counts as 1 |
| `changed back` | How many pixels changed on this tick and returned to their old colours on the next, and the rectangle that holds them, as `--crop` takes it |

Look for a tick that stands out from those around it. Here, something 16
pixels square was drawn for one tick, at 32 ms. To see that tick, set
`everyMs` to 16, or add a moment at that time.

- **Hold the camera still.** When it moves, almost every pixel changes on
  every tick, which hides a glitch. The log says so when most ticks changed
  more than a tenth of the image. You can also draw one view alone.
- **Something that moves fast changes back too,** since it leaves each place
  on the next tick. So compare each row with its neighbours, not with 0.
- **If you have a version that works, draw that too.** A tick that differs
  between the two logs is easier to spot than one that is odd by itself.
- **A log takes longer,** since v-snap draws every tick. A second of a whole
  game's screen can take several seconds. Turn it off with `changeLog: false`.

A filmstrip with chosen moments can run for many seconds of play, so it only
has a log if you set `changeLog: true`. A log of more than 100 rows prints only
the 20 that changed back the most.

## Printing Values

The command prints what a pose writes with `console.log`, under the
picture's name. This is useful when you want to know where something is, as
well as how it looks:

```tsx
pixiTest('pulled', () => {
    const lever = createLever({ angle: 60 });
    console.log('handle', lever.handle.x, lever.handle.y);
    return lever;
});
```

```
pulled
log         handle 41 -18
```

## When Something Goes Wrong

If a pose throws an error, the command says which, prints the error, and
draws the rest. It then exits with code 1. It does the same if it draws
nothing at all.

Near its end, the output has one line for each thing that went wrong. You can
find the whole error, and the line of code that it came from, further up:

```
1 of 3 poses couldn't be drawn, or not in full:
  pulled: TypeError: Cannot read properties of undefined (reading 'angle')

open        C:/game/.vsnap/images/lever/sheet.png
```

A picture that is one colour all over usually means that the view drew
nothing. The command still saves it, and prints a note that says it's blank.
For a filmstrip, the note appears if every frame is blank. Another note
appears if every frame is the same, since `advance` may not move the view on.
The command also prints a note if the view asks for a font that v-snap doesn't have,
since a test font stands in for it.

## How a Picture Differs From a Test's Image

v-snap draws a picture as it draws a test's image. The page, the seeded
random numbers, the fonts and your
[options for every test](renderers.md#options-for-every-test) are the same.
Two things differ:

- **The size limit is higher.** A picture may have 4 million pixels, which is
  a little more than a 2560 by 1440 screen. The tests' size budget,
  `maxPixels`, keeps committed images small, and pictures aren't committed.
  So a large smooth view, which a test draws at half size, is usually drawn
  at full size here. With `--beside reference`, the tests' budget applies, so
  that the two sizes match.
- **The environment isn't checked.** v-snap checks the browser's build and a
  set of small images before it runs your tests, since their images must
  match on every machine. Pictures are only for looking at, so the command
  skips those checks.

## How the Command Finds Your Config

The command looks for a Vitest or Vite config in the file's folder, then in
each folder above it. It uses the first one that calls `vsnap()` or
`vsnapProjects()` with a `root` that holds the file. If a config has several
such calls, it uses the one with the nearest root.

So in a monorepo, the command works from any folder. A package may have a
Vite config of its own while the `vsnap()` call is in the repository's
config. Vitest would stop at the package's config, but this command goes
on to the repository's.

Only that call's tests are set up. The config's other projects, such as
your unit tests, don't start.

## When to Use Something Else

- **To protect a view, write a test.** A picture doesn't check anything, and
  it's soon deleted. If you fix a bug in how a view looks, or a state is
  worth keeping as it is, [write a test](writing-tests.md) for it.
- **To check the whole page, run it.** A pose draws one view. It can't show
  that input, loading or the page's layout works.
- **To judge how movement feels, watch it.** A filmstrip can show that a slide
  goes too far. It can't show whether the slide feels good.
