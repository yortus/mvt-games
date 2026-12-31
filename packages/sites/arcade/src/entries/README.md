# Adding an Entry

> Step-by-step guide to adding a game, a demo or a puzzle to one of the
> sites: the Arcade, the Demos or the Puzzles. Covers the
> directory layout, the `start/` directory every entry has, models, views,
> the two kinds of starter, the catalogue and the thumbnail.

See the [MVT documentation](../../../docs/index.md) for architecture background.

## Overview

Everything a site lists is an **entry**. The Arcade lists arcade games, the
Demos lists demos, and the Puzzles lists puzzles. A demo shows a technique,
or is a piece of art to watch. Each entry is a self-contained module under
`packages/sites/<site>/src/entries/<id>/`, named for its id. This guide
lives with the Arcade's entries, but it goes for every site's. Games and
demos are built the same way. What differs is which site lists them: each
site says whether its entries are games, which are played and get controls,
or demos (`entryKind`, in its `src/site.ts`). To add one, you need:

1. A directory with data, models, and views.
2. A `start/` directory: `entry.ts`, what the Arcade's card shows,
   `details.ts`, the entry's long text, and `load.ts`, the code it imports
   when the entry is launched.
3. A line in its site's `catalogue.ts`.
4. A thumbnail.

The Arcade lists every entry without loading any entry's code, so the first
paint of the page stays small. The code, and the renderer it draws with,
load only when someone launches the entry. The long text, for the info
panel and the search, loads just after the first paint.

## Originality

An entry here can be inspired by a classic, but must not copy it. Ideas,
genres and mechanics are free to use; titles, character names and designs,
artwork, music and specific level layouts are not.

- **Art** is drawn from scratch, in a generator script in its site's `scripts/`
  (`generate-<name>-textures.ts`) or in the entry's views, so where it came
  from is in the repo. Never use sprites ripped from another game, and do not
  trace or closely follow someone else's artwork, even reworked.
- **Characters** are your own designs, named for what they are.
- **Levels and mazes** are designed from a blank grid, not transcribed.
- **The title** is your own. Before adopting it, search it as a game (the
  web, Steam, the app stores) and in the trademark registers (USPTO, TMview).
- **In prose**, describe a game by its genre ("a maze chase", "inspired by
  golden-age arcade games"), not as a clone of a named game.
- **Sound** is made in your code. Design each sound effect and instrument
  from its technique, and don't copy a synthesiser's factory preset. Never
  record or download a sound. An Audio90 sample is bounced from the chip's
  own engines, and you shouldn't rebuild a famous drum break hit for hit.
  Write your own melodies, chords and arrangements, in a genre's style.
  Name each sound for what it is, such as `PAD` or `EXPLODE`, never for a
  console, a sound chip or a synthesiser.
- **Credit the classic** a game is inspired by, if it is one game rather
  than a genre, in its entry's `inspiredBy`: the info panel shows "Inspired
  by Pac-Man (Namco, 1980)". This is the one place another game's title
  appears; the name, description and everything else stay the entry's own.

## Directory Structure

Create a new directory under `packages/sites/arcade/src/entries/`, named for the
entry's id:

```
packages/sites/arcade/src/entries/breakout/
├── index.ts              Barrel - export { entry } from './start'
├── start/
│   ├── index.ts          Barrel - export { entry } from './entry'
│   ├── entry.ts          `entry`: what the Arcade's card shows, `loadDetails` and `load`
│   ├── details.ts        `details`: the long text, for the info panel and the search
│   ├── load.ts           `load()`: loads the assets, returns how to start the entry
│   ├── thumbnail.webp    Its card's picture (Step 6)
│   └── share.png         Its link preview's picture (Step 6)
├── data/
│   ├── index.ts          Barrel - re-exports shared constants
│   └── constants.ts      Shared constants (used by both models and views)
├── models/
│   ├── index.ts          Barrel - re-exports all models, types, and model constants
│   ├── model-constants.ts  Model-only constants (physics, scoring, timing)
│   ├── common.ts         Domain types (BrickKind, GamePhase, etc.)
│   ├── ball-model.ts     Ball position, velocity, bouncing
│   ├── paddle-model.ts   Paddle position, and the way it is steered
│   └── game-model.ts     Root model - composes children
├── views/
│   ├── index.ts           Barrel - re-exports GameView and view constants
│   ├── view-constants.ts  View-only constants (pixel sizes, HUD layout)
│   ├── game-view.ts       Top-level view - wires child views
│   ├── ball-view.ts       Ball renderer
│   ├── paddle-view.ts     Paddle renderer
│   └── brick-view.ts      Brick renderer
└── tools/                 Optional: dev-only editor pages, one folder each
```

`start/` is the same in every entry. Everything else is the entry's own: a
small demo may have only `models/` and `views/`.

A bigger game can keep editors for its own data in `tools/`, such as a
level editor. Each is a page with its own `index.html`,
which `npm run dev` serves and a build leaves out, since a build includes
only the site's own page. A page saves its data file by posting the
file's new text to `<base>__data/<name>`. The site lists each file that
may be saved, by name, in `dataFiles` in its `vite.config.ts`, and only
the dev server accepts the post. Keep the data in a format the game
checks as it loads, such as JSON with a parser beside it. A view whose body is
written in JSX is a `.tsx` file instead; see Step 3.

Note: The `data/` directory is a practical organisational choice, not an MVT
architectural layer.

## Step 1: Define Constants

Constants are split by consumer to enforce layer separation:

**`data/constants.ts`** - shared game constants used by both models and views:

```ts
// Arena dimensions in domain units
export const ARENA_WIDTH = 300;
export const ARENA_HEIGHT = 400;
```

**`models/model-constants.ts`** - model-only constants (physics, scoring, timing):

```ts
// Ball physics
export const BALL_SPEED = 200;     // domain-units per second
export const BALL_RADIUS = 4;      // domain-units

// Paddle
export const PADDLE_WIDTH = 50;    // domain-units
export const PADDLE_SPEED = 300;   // domain-units per second
```

**`views/view-constants.ts`** - view-only constants (pixel sizes, HUD layout):

```ts
/** Height of the HUD bar in pixels. */
export const HUD_HEIGHT = 30;
```

Models import model constants from `./model-constants` and shared constants
from `../data`. Views import view constants from `./view-constants` and shared
constants from `../data`. This structure makes it architecturally clear which
constants belong to which layer, and makes accidental cross-layer references
obvious.

## Step 2: Create Models (`models/`)

Start with domain types in `common.ts`:

```ts
export type GamePhase = 'playing' | 'ball-lost' | 'game-over' | 'level-clear';
export type BrickKind = 'normal' | 'hard' | 'unbreakable';
```

Create child models for each game entity. Each child model:

- Exposes a public interface with `readonly` properties and an
  `update(deltaMs)` method.
- Uses a factory function (e.g. `createBallModel(options)`).
- Defines positions in domain units.

Create a root game model that composes the children, following the
advance-then-orchestrate pattern:

```ts
function createGameModel(options: GameModelOptions): GameModel {
    const ball = createBallModel(/* ... */);
    const paddle = createPaddleModel(/* ... */);
    // ...

    const model: GameModel = {
        get ball() { return ball; },
        get paddle() { return paddle; },
        // ...
        update(deltaMs) {
            ball.update(deltaMs);
            paddle.update(deltaMs);
            checkCollisions();
        },
    };
    return model;
}
```

Every entry's top-level model has the same name, so anyone exploring the code
knows where to start. In a game or a puzzle it's `GameModel`, in
`game-model.ts`. In a demo it's `DemoModel`, in `demo-model.ts`.

A small demo, with one model and one view, just names them `DemoModel` and
`DemoView`, as [Coral](../../../demos/src/entries/coral/models/demo-model.ts) does.

A bigger demo often shows something with a good name of its own, such as a
flock or a scope. Keep that name for that thing's model, and have `DemoModel`
hold it, even if that's all `DemoModel` does.
[Fractalscope's](../../../demos/src/entries/fractalscope/models/demo-model.ts) has
one property and passes the time on. Anything that isn't the flock's own belongs
beside it: [the boids demo's](../../../demos/src/entries/boids/models/demo-model.ts)
also keeps how fast the flock's time runs.

## Step 3: Create Views (`views/`)

Create leaf views for each presentation entity. A view is a function that
takes a bindings object and returns a Pixi container (see
[Code Style: Views and Bindings](../../../docs/working-in-this-repo/code-style.md#views-and-bindings)):

```ts
export interface BallViewBindings {
    x: () => number;
    y: () => number;
}
```

How the function builds its container is up to you. Write its body in JSX or
in plain TypeScript: neither is required, both give the same outside, and
callers cannot tell which a view uses. Here is the same ball view both ways.

In JSX, in `ball-view.tsx`:

```tsx
/** @jsxImportSource @mvtjs/pixi */

export function BallView(bindings: BallViewBindings): Container {
    return (
        <graphics
            x={() => bindings.x() * SCALE}
            y={() => bindings.y() * SCALE}
            ref={(g) => g.circle(0, 0, BALL_RADIUS * SCALE).fill(0xffffff)}
        />
    );
}
```

In plain TypeScript, in `ball-view.ts`:

```ts
export function BallView(bindings: BallViewBindings): Container {
    const view = new Graphics();
    view.circle(0, 0, BALL_RADIUS * SCALE).fill(0xffffff);

    setRefresh(view, () => { view.position.set(bindings.x() * SCALE, bindings.y() * SCALE); });
    return view;
}
```

Which to choose, view by view:

- **JSX** tends to suit views that are mostly a tree of display objects whose
  properties follow the model: sprites, text, a HUD, an overlay, and views
  that compose child views or project collections with `<List>`. The
  structure reads at a glance, and the runtime writes the refresh step for
  you.
- **Plain TypeScript** tends to suit views whose work is mostly drawing, or
  managing their own display objects each frame (a pool of sprites, a ring
  buffer of scrolling terrain), and views that need tight control of what
  happens each frame. It is also the natural choice if you would rather not
  use JSX at all.

A game can mix the two freely. Fuel Run, for example, writes its terrain in
plain TypeScript and its other views in JSX.

Note: `SCALE` here is a view-level constant that converts world-units to pixels. The
view imports it from the data layer or computes it from screen dimensions and
arena size. Models never reference it.

Create a top-level game view that takes the model in its bindings and wires
the bindings of each leaf view. Again, either kind of body works:

```ts
export interface GameViewBindings {
    model: GameModel;
}
```

```tsx
/** @jsxImportSource @mvtjs/pixi */

export function GameView(bindings: GameViewBindings): Container {
    const { model } = bindings;
    return (
        <container>
            <BallView x={() => model.ball.x} y={() => model.ball.y} />
            <PaddleView x={() => model.paddle.x} width={PADDLE_WIDTH} />
            {/* ... more child views ... */}
        </container>
    );
}
```

```ts
export function GameView(bindings: GameViewBindings): Container {
    const { model } = bindings;
    const view = new Container();
    view.addChild(
        BallView({ x: () => model.ball.x, y: () => model.ball.y }),
        PaddleView({ x: () => model.paddle.x, width: PADDLE_WIDTH }),
        // ... more child views ...
    );
    return view;
}
```

`width={PADDLE_WIDTH}` is a fixed value: `PaddleViewBindings` declares
`width: number`, so the paddle view reads it once, at construction, and does
not support it changing.

The top-level view follows the same naming rule as the model: `GameView` in a
game or a puzzle, and `DemoView` in a demo. A `DemoView` around a model it
holds can simply return that model's view, as
[Fractalscope's](../../../demos/src/entries/fractalscope/views/demo-view.ts) does.

### Text in the Style of an Era

If your entry is in the style of the 1970s to the 1990s, set its text in
the site's pixel glyphs rather than a system font. That's how the arcades
of the time looked, and it suits a pixel-art screen far better. The glyphs
cover every printable ASCII character. Each one is 5 cells wide and 7 tall,
with two more rows for letters that hang below the line. They live in
`#pixel-glyphs`, and two shared views draw them for you:

- **`PixelTextView`**, from `#shared`, draws a string in capitals. It uses
  a whole number of screen pixels for each cell, so the text stays crisp at
  any size. You can give it a shadow or an outline, and a `maxWidth` that
  it shrinks to fit. It only draws again when its text changes, so a HUD
  costs almost nothing.
- **`OverlayView`**, the shared overlay for messages such as "Paused", sets
  its message in the glyphs when you pass `font: 'pixel'`.

For text that would be about 9 to 12 pixels tall, use a scale of 1. For 14
to 20 pixels, use a scale of 2, if it fits. If your entry draws the glyphs
its own way, such as into a texture, read them from `#pixel-glyphs`
directly.

## Step 4: Write the Starter (`start/load.ts`)

`load()` loads the entry's assets and returns a **starter**: how to start the
entry, and how the host should run it. Its types are in
[`entry-types/`](../../../../games/game-kit/src/entry-types/entry-starter.ts). An entry drawn with Pixi
returns a `pixi` starter, and draws on a stage the host owns. The entry
makes its `load` with `definePixiLoader`, which types it for the chip its
starter plays on, if any (see [Sound](#sound)):

```ts
import { definePixiLoader, type EntrySession } from '@mvtjs/game-kit/entry-types';
import { createGameModel } from '../models';
import { GameView, SCREEN_WIDTH, SCREEN_HEIGHT } from '../views';
import { textures } from '../data';

/** Loads Breakout's textures, and returns how to start it. It makes no sound, as yet. */
export const load = definePixiLoader(async () => {
    await textures.load();

    return {
        kind: 'pixi',
        pixelArt: true,
        integerScale: true,
        screenWidth: SCREEN_WIDTH,
        screenHeight: SCREEN_HEIGHT,
        // The paddle moves left and right, so the touch d-pad goes only those ways
        arcadeControls: { showDpad: true, dpadKind: 'left-right' },

        start({ stage, controls }): EntrySession {
            const gameModel = createGameModel({ /* options */ });
            const gameView = GameView({ model: gameModel, controls });
            stage.addChild(gameView);

            return {
                // The host ticks the view with the rest of the stage
                update(deltaMs: number): void {
                    gameModel.update(deltaMs);
                },
                destroy(): void {
                    stage.removeChild(gameView);
                    gameView.destroy({ children: true });
                },
            };
        },
    };
});
```

`start()` creates the model and view, mounts the view, and returns a
**session**. The session's `update()` advances the model and nothing else.
The host updates and refreshes the whole stage once per frame, after the
models, with `updateView(app.stage, deltaMs)`, which calls every view's
update method (for views with presentation state), then
`refreshView(app.stage)`, which calls every refresh method. So the session
never updates or refreshes its own views. Pausing is the host's call too:
while paused, it stops calling `update()` and leaves the entry's view out of
`updateView`, so an entry needs no pause logic of its own. `destroy()`
removes the view and cleans up.

A game that uses the **arcade controls** says so with `arcadeControls` on
its starter. The arcade controls are a d-pad, two buttons and Restart, like
the stick and buttons on an arcade cabinet. The host creates them for each
session, and passes them to `start` as `controls`. An entry that doesn't
declare `arcadeControls` isn't passed any, and its keys are its own.

The host holds the controls from the keyboard, and from a gamepad. On a
touch screen, it also draws touch controls beside the game. The keys and
the gamepad's buttons are listed in one table, `ARCADE_CONTROL_TABLE`. The
keys are the arrows or WASD, Space, E and Enter. The buttons are the d-pad
or either stick, then A or a trigger, B or a shoulder button, and Back. A
control stays held while any of its keys or buttons, or a touch on it, is
held. While the game is paused, the host ignores presses. It still counts a
key or a button released, so one held across a pause stays held.

`arcadeControls` also says which touch controls the host draws. It is a
layout, such as `{ showDpad: true }`. If your own view handles touch, use
`'keys-only'`, and the host doesn't draw any. A gamepad still plays the
game.

For a control that the arcade controls leave out, such as one to skip a
scene, list its keys and buttons in a table of your own. Your game's
top-level view passes the table to `listenToControls`, with the `gamepads`
that the host passes to `start`. See
[Playing on a Gamepad](../../../../games/game-kit/README.md#playing-on-a-gamepad).

Your game's top-level view wires the controls, with
`ArcadeControlsInputView` from `@mvtjs/game-kit/input/pixi`. Its relays are
named for the controls, such as `onPrimaryButtonChanged`. The wiring is
where you say what each one means. Give the model the meaning, never the
control. A control held to steer sets state named for what it does, such
as `paddle.direction` or `ship.isThrusting`. A press that asks for
something once calls an action:

```tsx
<ArcadeControlsInputView
    controls={controls}
    onXDirectionChanged={(direction) => { model.paddle.direction = direction; }}
    onRestartPressed={model.startNewRun}
/>
```

So the model never knows there is a button, and never watches for the
moment one is pressed. The controls report a button only when it goes down
or up, never again as a key repeats.

Left and right can also be held part of the way. `onXAmountChanged` reports
how far, from -1, all the way left, to 1, all the way right. A key holds it
all the way, and so does the four-way pad. The left-right pad and the
joystick hold it as far as the thumb is from their middle. A game that
steers reads the amount rather than the direction. Then a player on a touch
screen can turn gently round a bend, instead of swinging between full lock
and straight ahead.

A starter that uses the arcade controls can also play them for its
thumbnail, with `thumbnailInput`. It is called before each step as the
thumbnail is set up, so the picture shows the game in action, as Galaxy
Raiders' does.

On a touch screen, choose the controls that suit how your game steers. Each
one is a shared view from `@mvtjs/game-kit/input/pixi`, so the same gesture feels the same in
every game:

- **Swipe** (`SwipeInputView`), for a game on a grid, where the player keeps
  going the way they were sent, as in Crumb Chase, Fenceline and Garden
  Snake. A tap can do one more thing, such as stopping. Or the player can
  keep going only while the finger stays down, with `onLifted`, as in Burrow
  Bust.
- **Drag** (`DragInputView`), for a ship that follows the finger, as in
  Galaxy Raiders, Fuel Run and Neon Monsoon. The ship moves as the finger
  moves, from wherever it was, so the finger never covers it. Give the model
  where the player is flying the ship to (`targetX`), and let it fly there
  at its own speed, so a finger is no faster than the keys. A `gain` moves
  the ship further than the finger slides, and a ship may then need to fly
  a little faster to keep up, as Neon Monsoon's does. A drag can fire while
  the finger is down, and a game that only needs a finger held can listen
  for that alone, as Deep Dive does.
- **D-pad** (`showDpad: true`), drawn by the host beside the game, for a game
  that needs a direction held, and given the moment the thumb lands, as in
  Dojo Duel. With `dpadKind: 'left-right'`, it goes only left and right, as
  in Astrovoid. A d-pad gets in the way beside a swipe or a drag, since a
  thumb on the d-pad can start one too, so a game takes one or the other.

A game played by drawing or picking on a board, such as Minotaur, Sudoku
or Kwazy Cactii, takes taps and drags over its own grid. Two shared pieces
handle them, so every board follows a finger the same way:

- `listenToPointer`, from `@mvtjs/game-kit/input/pixi`, follows one finger or
  the mouse over your board's container, from a press until it lets go, and
  gives you its positions in the container's pixels. A second finger can't
  take a drag over.
- `createGridGesturesViewModel`, from `@mvtjs/game-kit/input`, takes those
  positions in cells, and reports taps and steps from cell to cell (or
  corner to corner, for lines drawn between cells). A fast drag steps
  through every cell it skips, and a drag reaches a cell only near its
  middle, so it can run past a corner without taking one in.

Neither knows what a tap or a step means. Your board turns steps into your
game's terms, such as Minotaur's edges, and reports them. The game's rules
for them, such as whether a drag draws or rubs out, belong where your
top-level view wires the board to the model.

A button in your own view, such as one on a toolbar, fires on a tap, with
`onPointerTap`. It fires as the finger lets go over the button. So a finger
that lands on it by mistake can slide off, and nothing happens. A button
that sinks or dips while it is held uses `listenToPress`, from
`@mvtjs/game-kit/input/pixi`, instead. It fires on a tap too, and returns
`isHeld`, which your view's refresh reads to show the hold. A control that
is held, such as the d-pad, reports as it goes down instead.

A few more shared pieces cover other gestures:

- `createPressGesturesViewModel`, from `@mvtjs/game-kit/input`, tells a tap
  on a key from a hold, as Sudoku's keypad does. Your view passes it each
  pointer's events, and moves it on in its update step, so the hold is
  timed in game time.
- `listenToElementPointer`, from `@mvtjs/game-kit/input`, follows one finger
  or the mouse over a DOM element, as `listenToPointer` does over a Pixi
  container. It's for an entry drawn in the DOM, or on a canvas of its own,
  as the Fruit Machine's cabinet is.
- `listenToElementPanZoom`, from `@mvtjs/game-kit/input`, turns drags,
  pinches, twists, the wheel and double taps over a DOM element into pans
  and zooms, as Penrose Tiling and Fractalscope do.
- `listenToDragZoom`, from `@mvtjs/game-kit/input/pixi`, does much the
  same over a Pixi container, with drags, pinches and the wheel, such as
  for moving a camera round a 3D scene. The entry host keeps a trackpad's
  pinch from zooming the page.

The two DOM pieces return a function that stops them. Call it as your view
is destroyed. The Pixi pieces need no stopping, since a container's
listeners go when it is destroyed.

Swipes and drags listen over the game's own view, so an entry that uses them
shows no d-pad, which is the default. The host's buttons still work beside
them, for a game that needs one, such as Astrovoid's Thrust.

The starter's other options say how the host should show the entry:
`pixelArt` (nearest-neighbour textures, no antialiasing), `integerScale`
(scale by whole numbers only, for crisp pixels), `backgroundColor` (the
colour around the play area, where its shape doesn't match the screen's,
black unless you name one, as the puzzles do for their paper), `fitTo` (for
an entry that lays itself out for the area it is given, as Boids does),
`draws3d` (for an entry that draws 3D scenes with PixiJS 3D, so the host
makes a new renderer for it after its `load` has imported PixiJS 3D), and
`thumbnailAdvanceMs` (how far to run the entry before taking its thumbnail).

### Sound

If your entry makes sound, its starter names the kind of sound chip it
plays on. There are two virtual sound chips, from `audio90`. The **Audio80**
has four voices, in the spirit of the 1980s home computers. The **Audio90**
has sixteen stereo voices of FM, analog and samples, in the spirit of the
1990s. The [Tune Tracker](../../../demos/src/entries/tune-tracker/start/load.ts) plays on the Audio90.

You name the kind in your starter's `soundChip`. The host gives each session
two chips of that kind: `music`, which your songs play on, and `sfx`, which
your sound effects play on. Each plays at the volume the visitor set for it,
and a sound effect never takes a voice from a song. `definePixiLoader` works
out the chips' types from `soundChip`, so you don't need to write any types
yourself. If you name a chip that doesn't exist, or use a chip as the other
kind, TypeScript tells you. The host loads the chips as it prepares your
entry, and gives them to each session for your audio views:

```ts
export const load = definePixiLoader(async () => {
    await textures.load();

    return {
        kind: 'pixi',
        soundChip: 'audio80',
        // ...
        start({ stage, music, sfx }): EntrySession {
            const gameModel = createGameModel({ /* options */ });
            const gameView = GameView({ model: gameModel, music, sfx });
            // ...
        },
    };
});
```

A view takes the chips it plays on as bindings, typed `MusicChip<'audio80'>`
and `SfxChip<'audio80'>`, from `@mvtjs/game-kit/sound`. They have only what a view
plays with, such as `play` and `stop`. Pausing the chips and their volumes
are the host's.

If your entry has one audio view, name it `AudioView`, in `audio-view.ts`. The
folder already says whose it is. If it has more than one, name each for what it
plays the sounds of, such as `GameAudioView` and `EnemyAudioView`.

Choose the chip that matches your entry's decade.
[Using the Audio90](../../../../libraries/audio90/docs/using-the-audio90.md#which-chip)
compares the two. If your entry plays samples on the Audio90, bounce them
in its `load`, beside its textures. Then none of them has to bounce while
the entry plays:

```ts
await textures.load();
prepareAudio90Samples(SAMPLES);
```

If your entry makes no sound, leave `soundChip` out, as the Breakout
example above does. Then its start options have no `music` or `sfx`, and
the host doesn't load a chip for it. If you read them anyway, you'll find
them typed `undefined`, so you can't give one to an audio view by mistake.

### Entries with their own renderers

An entry that draws with three.js, the DOM, or several renderers at once
returns an `element` starter instead, from a `load` made with
`defineElementLoader`. Its
`start({ element })` builds the
entry inside an element the host gives it, and returns a session with two
more members: `views`, the roots of its views of every renderer, and
`render()`, which draws a frame. The host still runs each frame in the MVT
order: the session's `update`, then `updateView` and `refreshView` over its
`views`, then `render`. Some renderers start asynchronously, as Pixi's
`init` does. If the entry has one, its session's `ready` is a promise that
settles once every renderer can draw. A host that produces one image, such
as the thumbnail script or a visual test, waits for it. See
[Boids in 3D](../../../demos/src/entries/boids-3d/start/load.ts) for a small one, and the
[Fruit Machine](../../../demos/src/entries/fruit-machine/start/load.ts) for one model with views on
three renderers.

A view of one renderer can't hold a view of another, so an entry on several
renderers still has one top-level view, but it can't return everything. Its
`start` makes the renderers, and passes the view the Pixi stage or three.js
scene it needs. The view adds its views to those, and returns the HTML. See the
[Fruit Machine's `DemoView`](../../../demos/src/entries/fruit-machine/views/demo-view.ts).

## Step 5: Describe the Entry (`start/entry.ts`)

`entry.ts` is what the Arcade shows without running anything. That's the
card, and what the search reads first. It's part of the home page's first
load, so keep it to what the card needs. It imports your entry's long text
and its starter only when they're wanted:

```ts
import type { ArcadeEntry } from '@mvtjs/site-kit/entry-types';
import thumbnail from './thumbnail.webp';

/** Breakout, as the arcade lists it. Its code loads on launch, from `load.ts`, and its long text after the Arcade's first paint, from `details.ts`. */
export const entry: ArcadeEntry = {
    id: 'breakout',
    name: 'Breakout',
    summary: 'Knock out every brick with a ball and a paddle.',
    tags: ['1970s', 'action'],
    screenWidth: 300,
    screenHeight: 400,
    thumbnail,
    cardColor: 'sky',
    loadDetails: async () => (await import('./details')).details,
    load: async () => (await import('./load')).load(),
};
```

`details.ts` holds your entry's long text. The info panel shows it, and
the search reads it as well as the summary. The Arcade loads every entry's
long text just after the page first appears, so the cards don't have to
wait for it:

```ts
import type { EntryDetails } from '@mvtjs/site-kit/entry-types';

/** Breakout's long text, for its info panel and the search. The Arcade loads it after its first paint, not with the cards. */
export const details: EntryDetails = {
    description: [
        'A bat-and-ball game. ...',
        'What it shows about MVT, for the info panel. ...',
    ].join('\n\n'),
    howToPlay: {
        intro: 'Break every brick to clear the wall.',
        controls: [
            { action: 'Move', inputs: [{ control: 'left-right' }], touchInputs: ['joystick'] },
            { action: 'Serve', inputs: [{ control: 'primary' }], touchInputs: [{ button: 'Serve' }] },
        ],
    },
};
```

- **`id`** is the directory's name, and the entry's address:
  `/arcade/breakout/` launches it. The build gives that address a page of
  its own, a copy of the Arcade's, so a link to it shows the entry's name,
  summary and thumbnail when it is shared.
- **`tags`** are what the search filters by, in one list: an era if it is
  in the style of one, then the genres that say what it is, such as `art`
  for a demo made to be looked at. No tag rules out another; the search
  shows the entries with every tag chosen. The values are listed in
  [`arcade-entry.ts`](../../../site-kit/src/entry-types/arcade-entry.ts).
- **`screenWidth`** and **`screenHeight`** are the play area, in the entry's
  own pixels: the same numbers its views use, written out, since importing
  them would bring the views, and their renderer, into the Arcade's first
  load. In development, the Arcade checks they match the starter's.
- **`laysItselfOut: true`** goes on an entry that lays itself out for the
  area it is given: an element entry, or a Pixi entry with `fitTo`. Leave it
  out for an entry at a fixed size on the host's Pixi stage. On a phone held
  upright, the site turns an entry wider than tall a quarter turn, but only
  one that doesn't lay itself out, and it needs to know which before the
  entry's code loads. In development, the site checks it against the starter.
- In `details.ts`, the **`description`** is a paragraph or two, separated
  by a blank line, about what the entry is, written for someone who wants
  to play it or watch it. How it's built goes in **`implementation`**, also
  a paragraph or two, written for a developer reading the code: its models,
  its views, and the techniques worth noticing. The info panel shows it
  under its own heading, How It's Made, after the description, so a player
  can stop reading before it. If your entry is a game, give it **`howToPlay`**, which
  the info panel shows on its How to Play tab, and which the runner's (i)
  opens over the game as it plays. It has an `intro` (what to aim for), the
  `controls`, and any `notes`. Each control is an action and the inputs
  that do it. Its `inputs` work on any device that has them. An input can
  be one of the arcade controls, such as `{ control: 'primary' }`, and
  `{ control: 'dpad' }` stands for all four directions. An entry that listens to
  the keyboard itself names keys instead, such as `'arrows'` or `'space'`.
  Inputs pressed together go in a list, such as
  `[{ control: 'primary' }, { control: 'up' }]`. Gestures and buttons that
  work with a mouse or a finger go in `inputs` too, such as a drag in a
  puzzle. Name the arcade controls, not their keys. The panel then shows the
  keys from the controls' table, so How to play can't name a key that does
  nothing. Text in your game can do the same with `createControlPrompt`, from
  `@mvtjs/game-kit/input`. It names the key or the gamepad's button,
  whichever the player is using. The entry's `touchInputs`
  work on a touch screen only: the touch controls the host draws (`'joystick'`,
  `{ button: 'Fire' }`), and the gestures your game takes only there, such
  as a swipe over its view. A `touchNote` says more, on a touch screen only.
  The panel draws them as a table, with a column for the keyboard and one
  for the mouse or touch, and shows only what the device has: the keyboard
  and the mouse on a desktop, and touch on a phone or a tablet. So give
  them as data rather than in the text, and keep the `notes` true on every
  device. The kinds are listed in
  [`arcade-entry.ts`](../../../site-kit/src/entry-types/arcade-entry.ts). If it's a demo, give
  it **`techniques`**, the patterns it shows off, and a `howToPlay` if it
  takes input.
- **`inspiredBy`** credits the classic the entry is inspired by, if there is
  one (`{ title, maker, year }`), as the [originality rules](#originality) ask.
  The info panel shows it, and the search finds the entry by its title.
- **`thumbnailCrop`** picks the part of the play area the card shows, and
  **`cardColor`** the card's colour, from the Arcade's palette. Both are
  optional.
- **`thumbnailFocus`** is the point of the play area the picture is of,
  such as the player's ship, in the entry's own pixels. The `dark` and
  `light` themes (Night and Paper) show every card's photo as a square, so
  a picture of any other shape is cropped closer, and the crop keeps this
  point at its centre, as nearly as it can. Every entry gives one: look at
  the card in both themes, and move it until nothing that matters is cut
  off.
- **`notice`** is something the visitor should know before they play
  (`{ title, text }`).
  It opens over the entry as it starts, with Continue and Back, and a box to
  not show it again. It also heads the Description in the info panel. Most
  entries need none. Keep it short enough to read before playing.

The entry's size in lines and files, and the renderers it draws with, are
measured from its source when the site builds. Nobody writes them down.

Then export it through both barrels, `start/index.ts` and the entry's own
`index.ts`:

```ts
// start/index.ts
export { entry } from './entry';

// index.ts
export { entry } from './start';
```

## Step 6: List It, and Take Its Thumbnail

Add the entry to [`catalogue.ts`](./catalogue.ts), naming it as you import
it:

```ts
import { entry as breakoutEntry } from './breakout';

export const CATALOGUE: readonly ArcadeEntry[] = [
    // ...
    breakoutEntry,
];
```

A game that will take a while to build can be listed in dev builds only.
Add it to `IN_DEVELOPMENT` in the same file instead. Dev builds include
`npm run dev`, the tests and the thumbnail script, so you can play it, test
it and take its thumbnail as usual, but a production build leaves it out.
It needs no cabinet in the showcase yet. When it's ready, move it into
`CATALOGUE`'s own list, and give it a cabinet.

A site's showcase holds its entries too, in an order chosen by hand. For a
game, give it a cabinet in the Arcade Hall, in
[`../showcase/data/cabinet-entries.ts`](../showcase/data/cabinet-entries.ts).
For a demo, give it a painting in the Gallery, in
[`demos/src/showcase/data/gallery-entries.ts`](../../../demos/src/showcase/data/gallery-entries.ts),
and a hanging spot. For a puzzle, give it a spread in the newspaper, in
[`puzzles/src/showcase/data/puzzle-entries.ts`](../../../puzzles/src/showcase/data/puzzle-entries.ts).
A test checks that each site's showcase holds every one of its entries.

The thumbnail is a picture of the entry running, taken by a script and
committed. Every page that lists the catalogue imports every entry's
thumbnail, so copy another entry's `thumbnail.webp` into `start/` as a
placeholder first, then take the real one:

```bash
npm run generate-thumbnails -w @mvtjs/arcade -- breakout
```

Name the site the entry is in: `-w @mvtjs/demos` for a demo.

It starts the entry headless, advances it by `thumbnailAdvanceMs`, and saves
two pictures. `start/thumbnail.webp` is for its card. `start/share.png` is
for its link preview, the picture a chat app or a social network shows
beside a shared link to the entry. It is 1200 by 630 pixels, the size those
sites draw a large preview at, so they don't stretch it and blur it. A
picture that would be too large as a PNG is saved as `start/share.jpg`
instead. The build stops if an entry has neither. Run the script again
whenever the entry's look changes.

If the dev server is running (`npm run dev`), the script uses it. Otherwise
it starts one of its own, for the site.

The entry also gets a visual test of its whole screen, at the same moment,
without any new code, if it's a Pixi entry.
`visual-tests/canvas-entries.test.tsx` makes one for every Pixi entry in the
catalogue. An entry that sets up its own renderers doesn't get one, so its
views' own tests matter more. Record the test's reference image, look at
it, and commit it:

```bash
npx vitest run packages/sites/arcade/src/entries/visual-tests/canvas-entries.test.tsx -u
```

Give the views their own visual tests too, with one test for each
state their bindings can show. Draw each view at its own size: leave out
`width` and `height` unless the view fills the screen. The top-level
view needs only one or two whole-screen tests of its own, beyond the one
above, for moments that matter, such as a game over. A whole screen draws
ten or twenty times as slowly as one view, and almost any change fails
it. Pick moments that the game reaches quickly, too. A pose runs the
game's models up to its moment, and a model that does a lot of work in
each update can take seconds to get there. See
[Visual Tests](../../../docs/chapters/17-visual-tests.md#testing-a-whole-game-s-screen).

Each site's `vsnap.config.ts` sets the options for its views. It refreshes
each posed view before its image is taken, and destroys it afterwards the
MVT way, so a pose does neither. The test function depends on what draws
the view:

- **`pixiTest`,** from `v-snap/pixi`, tests a Pixi view. The sites draw
  Pixi views as pixel art, since most of the games are. Pass
  `{ pixelArt: false }` for a view that its game draws with antialiasing,
  such as the fruit machine's.
- **`threeTest`,** from `v-snap/three`, tests a three.js view. Its options
  always include the image's `width` and `height`, and a `camera`. If the
  game lights the view with an environment map, pass the game's own scene
  setup function as `scene`, as the fruit machine's three.js tests do.
- **`canvasTest`,** from `v-snap`, tests a canvas that the pose drew
  itself, so the pose refreshes the view and destroys it. Penrose Tiling's
  canvas is tested this way.

v-snap doesn't test HTML views, so check those with
[ordinary tests](../../../docs/chapters/16-testing-views.md).

## Keeping Highscores

A game with a score can have a highscore table in the Arcade. The table
holds the ten best scores from everyone who plays, and the Arcade asks for a
player's initials when their score places. The game itself only says what
its score is, and when a run ends. It changes no model.

First, the session reports its score as `scoring`, in `start/load.ts`. Both
members are query bindings, which the Arcade reads every frame. It watches
`isOver` turn true, and reads `score` then:

```ts
return {
    // update and destroy, as before
    scoring: {
        score: () => gameModel.score,
        // True from the run's end until the game starts another
        isOver: () => gameModel.phase === 'game-over',
    },
};
```

A run that can also end in a win counts that as over too, as
`gameModel.phase !== 'playing'` does in Crumb Chase.

Next, `start/entry.ts` says the entry has a table, with
`hasHighscores: true`. Last, the game needs a table in the Worker that
keeps them. Add it to `GAMES` in
[`highscores/rules/games.ts`](../../../site-kit/src/highscores/rules/games.ts), with a cap
that no real score could reach, and deploy the Worker, as
[its README](../../../site-kit/highscores-worker/README.md#looking-after-the-tables)
says. Tests check that the entries
with `hasHighscores` and the games in `GAMES` are the same, and start each
of those games to check that it reports its score.

A game whose HUD shows a best score can show the best in the Arcade's table
instead. The start options give it as `bestScore`, which returns 0 while
the table is empty or out of reach. It is absent when the game runs outside
the Arcade, as in its thumbnail. Neon Monsoon's HUD shows the higher of
`bestScore` and its own best this session.

## Saving a Game

A game can be saved part way through, so the Arcade offers to resume it
next time. The Arcade saves every few seconds of play, as the visitor
leaves the game, and as the page is hidden. The session gives two methods. `saveGame` returns the
game as it stands, as a value JSON can hold. It returns undefined when there
is nothing worth resuming, such as a run that is over. `loadGame` restores a
saved game in place of the one the session started with, and returns
whether it could. A save from an older version of the game may not fit,
so `loadGame` checks the value's shape first:

```ts
return {
    // update, destroy and scoring, as before
    saveGame: gameModel.save,
    loadGame: gameModel.load,
};
```

The game model does the work, through its public actions. A version number
in the save lets a later change to its shape reject older saves. `save` is
called every few seconds, in any phase of the game, so it must give a
sensible answer whether the player is dying, between levels, or watching a
cascade play out.

A game with nothing worth resuming saves nothing. That is a game that is
over, and a game not yet under way, which resuming would only start again.
The player can always restart. When `save` returns undefined, the Arcade
removes any save the game had, so a visitor who leaves after a game over,
or before playing, is not offered a resume next time.

What a game saves depends on the game. A game whose whole state is small
and settles often saves all of it. Crumb Chase's `save` records the score,
the crumbs eaten, and each animal's tile, and its `load` rebuilds the maze
and the animals from them. Kwazy Cactii saves its board whenever it is at
rest. While a swap plays out, it saves the board as it stood before the
swap.

An action game saves a checkpoint instead, because its bullets, enemies and
explosions are too many to save and too fleeting to matter. A checkpoint is
the start of the current level or wave. The rule is that leaving and
resuming must never help the player, since the score may go on a highscore
table. So a save keeps:

- **The level:** the current one. A level just cleared saves the next one,
  since nothing in it is left to play.
- **The score as the level started.** The points won in the level are won
  again on resuming.
- **The lives as they are now.** A life lost in the level stays lost, even
  one whose loss is still playing out. A game with no lives left saves
  nothing. A game that awards lives for points leaves out the lives earned
  in the level, since the points that earned them are won again.
- **Nothing else lost in the level comes back.** Neon Monsoon keeps no more
  bombs or weapon power than the player has now.

An action game's checkpoint on its first level, with no score, is the
game's start, so it saves nothing. Astrovoid is the simplest example. Its
`save` returns the wave, the score as the wave began, and the lives left.
Fenceline also saves the state of its random numbers as the round began, so
a resumed round is laid out as it was, and leaving cannot deal a new one.

### Restarting a Game That Keeps Its Own Progress

The pause menu's Restart normally ends the session and starts a new one.
That doesn't work for a game that keeps its own progress, such as a puzzle
that saves every move: the new session would carry on where the old one
was. Such a game gives `restart`, and the host calls it instead of
starting a new session.

A restart that throws away the player's work should have the player
confirm it first. Give `restartQuestion`, which returns the question the
pause menu shows, with Restart and Cancel under it. It returns undefined when there is nothing to
lose, and then Restart takes effect at once:

```ts
return {
    // update and destroy, as before
    restartQuestion: () => (model.canRestartPuzzle ? 'Clear this puzzle and start it again?' : undefined),
    restart: model.restartPuzzle,
};
```

Any game can give `restartQuestion`, with or without `restart`. A long
game with no saves, where a stray R would cost the player an hour, is a
good place for it.

## A Puzzle's Day and Its Way In

Every game on the puzzles site has a puzzle for each day, at each of its
levels. Every one also has the same way in: a card that says how to play,
and a walkthrough on a practice puzzle. The parts they share are in
`packages/sites/puzzles/src/shared/`. Sudoku and Minotaur both use them, so
look at either for a whole example.

**The levels.** Every puzzle has the same four levels: Easy, Medium, Hard
and Expert, as `PUZZLE_LEVELS`, with their names in `LEVEL_NAMES`. So a
player knows what to expect from each, whichever game they open. Decide
what each level means for your puzzles, such as their size or the
reasoning they take. A puzzle maker with levels of its own maps the four
onto them, as Sudoku does onto Sudoku Digger's five.

**The day.** Make the game's records with `createDailyRecords`, under the
game's id. Then make its calendar with `createDailyCalendar`, and show it
with `CalendarView`. A puzzle's seed comes from its day and its level, so
every player gets the same puzzle on the same day.

**The text.** Write how to play once, in `start/how-to-play.ts`, as a
`HowToPlayText`: the rules, a short paragraph each, then the controls for
playing a puzzle, then notes for the info panel. `details.ts` builds its
`howToPlay` from it, and the card in the game shows it too. So the two
never disagree. Keep the file plain data, because the details load after
the page's first paint, and must not pull in Pixi.

**The walkthrough.** Its steps are data. Each step has a name, the text its
card shows, a check for whether the player has done it, and a way to find
its demo on the practice puzzle as it stands. A demo is a list of touches:
taps, double taps, holds and drags. Each touch is on targets of your game's own
kind, such as a cell or a key. The last step asks nothing, and never
counts as done. Make the demos follow the puzzle's solution, so that what
the arrow shows is right.

**Fitting the text on the cards.** The walkthrough card has room for two
lines of each step's text. The How to play card grows to hold its text,
but shrinks to fit the screen once it's too tall, and then all of its text
is smaller. A test,
[card-text.test.ts](../../../puzzles/src/entries/visual-tests/card-text.test.ts),
measures every puzzle's text on both cards, in a real browser. It fails if
a step's text spills out, or if the How to play card has to shrink. It
finds your text where every puzzle keeps it, so export the walkthrough
from your models' `index.ts`, and `HOW_TO_PLAY` from your start files'
`index.ts`. If it fails, shorten the text it names.

**The model.** Give the game model an `intro`, made with `createIntroModel`
from the records, a way to make a practice puzzle, and the walkthrough.
Call `intro.showCardIfNew()` as the model is made, so the card shows over
the calendar the first time the game opens. While a walkthrough plays, the
game's `puzzle` is the practice puzzle, and it is never kept. Its `phase`
is `playing` then, even for a walkthrough started from the calendar, so
the walkthrough plays on the puzzle's screen. As it ends, the player is
back where they started.

**Restarting.** A puzzle keeps every move, so it restarts itself (see
[Restarting a Game That Keeps Its Own Progress](#restarting-a-game-that-keeps-its-own-progress)).
Give the game model a `restartPuzzle` action that clears the open puzzle
and forgets its progress with the records' `forgetPuzzle`, so the calendar
no longer shows it started. Give it `canRestartPuzzle` too, which says
whether one of the calendar's puzzles is open. The practice puzzle isn't
one. A puzzle solved already stays ticked off on the calendar. The player
confirms before the open puzzle is cleared, and on the calendar, Restart
does nothing.

**The screen.** Put a **How to play** button beside Undo, which shows the
card. Then put `IntroView` last in the game's whole screen, over the
calendar and the puzzle's screen alike. Give it a small example of the
game, drawn by your own board view to fit `EXAMPLE_SIZE`, and a function
that finds where each target is on the puzzle's screen, for the arrow.
Everything the player sees of the way in is then laid out the same in
every game.

## A Showcase

A site browses its entries on its card wall, or in its showcase. A
showcase is a 3D scene that holds them, for the visitor to walk round and
play, such as the demos' Gallery. It isn't an entry, so it isn't in the
catalogue. It lives in the site's `src/showcase/`, not here. To build one,
or change one, see [Building a Showcase](../../../site-kit/src/showcase/README.md).

An entry doesn't need anything of its own to be in a showcase, beyond a
line in the showcase's list (see Step 6). One that would reload the page
to restart should check `launchedBy`, which is set while it plays in the
showcase, and restart in place instead, as Falling Sand does. A reload
would start it again on its own, outside the showcase.

## Checklist

- `data/` has constants in domain units (not pixels)
- Models have `update(deltaMs)` methods and use domain-level coordinates
- Models do not reference views or use wall-clock time
- Views are `XxxView(bindings)` functions; leaf views take query and relay
  bindings, the top-level view takes `{ model }`
- The top-level model and view are `GameModel` and `GameView`, or `DemoModel`
  and `DemoView` in a demo
- Views convert domain units to presentation units (pixels)
- `start/load.ts` returns a starter whose session's `update` advances only
  the models
- An entry that makes sound names its chip, `soundChip: 'audio80'` or
  `'audio90'`, and types its starter for it, and an Audio90 entry bounces
  its samples in `load` (see [Sound](#sound))
- An entry in the style of the 1970s to the 1990s sets its text in the pixel
  glyphs (see [Text in the Style of an Era](#text-in-the-style-of-an-era))
- `start/details.ts` exports `details`, the long text, and `entry.ts` loads
  it with `loadDetails`
- `start/entry.ts` exports `entry`, with its screen size matching the
  starter's
- Barrel files export public API at each level
- The entry is listed in `catalogue.ts`, and has its own thumbnail
- The entry's whole-screen reference image is recorded, and its views have visual tests
- Model tests exist and pass
- A game with a score reports it as `scoring`, says `hasHighscores: true`,
  and has a table in `GAMES` (see [Keeping Highscores](#keeping-highscores))
- A game that can be resumed gives `saveGame` and `loadGame` (see [Saving a Game](#saving-a-game))
- A puzzle has a puzzle a day, its text in `start/how-to-play.ts`, and the shared way in: a How to play button and `IntroView` (see [A Puzzle's Day and Its Way In](#a-puzzles-day-and-its-way-in))
- The title, characters, art, levels and sounds are the entry's own (see [Originality](#originality))
