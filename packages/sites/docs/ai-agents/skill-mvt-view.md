# Skill: Writing MVT Views

> Load before writing or changing anything under a `views/` directory. What
> a view is, and why, is taught in the docs, from
> [Chapter 7, Views](../chapters/07-views.md) to
> [Chapter 14, Lists and Switches](../chapters/14-lists-and-switches.md),
> with sound in [Chapter 20](../chapters/20-sound-and-music.md) and visual
> tests in [Chapter 17](../chapters/17-visual-tests.md). This file is the
> checklist, the lint rules, and what must pass before you hand over.

---

## Before You Write

Read the sections you need, by anchor:

| Topic | Read |
| --- | --- |
| What a view is, and what belongs in one | [Chapter 7](../chapters/07-views.md#the-role-of-a-view), [what belongs](../chapters/07-views.md#concerns-that-belong-in-a-view) |
| The `refresh()` contract | [Chapter 7](../chapters/07-views.md#the-refresh-contract) |
| Doing less work in `refresh()` | [Chapter 7](../chapters/07-views.md#doing-less-work-in-refresh) |
| `setUpdate`, `setRefresh`, `updateView`, `refreshView`, `SKIP_DESCENDANTS` | [Chapter 7](../chapters/07-views.md#updating-and-refreshing-views-with-the-mvtjs-libraries); edge cases (wrapping a method, a child added mid-walk, clearing with `undefined`) in the [`@mvtjs/pixi` notes](https://github.com/yortus/mvt-games/blob/main/packages/libraries/pixi/src/README.md) |
| Releasing a listener, texture or shared context | [Chapter 7](../chapters/07-views.md#releasing-a-view-s-resources) |
| Query and relay bindings | [Chapter 8](../chapters/08-bindings.md#query-bindings), [relay](../chapters/08-bindings.md#relay-bindings-and-input-handling) |
| `() => T`, `T` or `ValueOrGetter<T>` | [Chapter 8](../chapters/08-bindings.md#fixed-values-and-getters) |
| Optional relay bindings, wiring at the construction site | [Chapter 8](../chapters/08-bindings.md#optional-bindings), [wiring](../chapters/08-bindings.md#wiring-bindings) |
| Top-level views take `{ model }` | [Chapter 8](../chapters/08-bindings.md#when-to-pass-the-whole-model) |
| Reactions, watchers, computed values | [Chapter 9](../chapters/09-noticing-changes.md#three-tools-one-idea), [the four rules](../chapters/09-noticing-changes.md#the-four-rules-of-change-detection) |
| Counts for moments that repeat | [Chapter 9](../chapters/09-noticing-changes.md#counts-moments-that-repeat) |
| Presentation state and the view's `update` | [Chapter 11](../chapters/11-presentation-state.md#a-view-s-update-deltams) |
| What `update` and `refresh` each do | [Chapter 11](../chapters/11-presentation-state.md#the-jobs-of-update-and-refresh) |
| Start valid: refresh may come before update | [Chapter 11](../chapters/11-presentation-state.md#start-valid-the-first-refresh-may-come-before-the-first-update) |
| A JSX body: attributes, `visible`, `ref`, `onRefresh`, `onUpdate`, `onDestroyed`, `owns` | [Chapter 12](../chapters/12-writing-views-in-jsx.md#fixed-values-and-getters), [`visible`](../chapters/12-writing-views-in-jsx.md#hiding-a-subtree-with-visible), [stepping out](../chapters/12-writing-views-in-jsx.md#stepping-out-into-code) |
| JSX or plain TypeScript | [Chapter 12](../chapters/12-writing-views-in-jsx.md#choosing-between-jsx-and-plain-typescript), [mixing](../chapters/12-writing-views-in-jsx.md#mixing-the-two) |
| Parent views and children | [Chapter 13](../chapters/13-composing-views.md#parent-views-wire-their-children) |
| `<List>` and `<Switch>` | [Chapter 14](../chapters/14-lists-and-switches.md#how-list-works), [item views](../chapters/14-lists-and-switches.md#two-rules-for-item-views), [`<Switch>`](../chapters/14-lists-and-switches.md#showing-one-of-several-switch) |
| Helpers (tweens, metronome, sequences), view models | [Chapter 18](../chapters/18-growing-a-complex-view.md#reach-for-a-helper), [view models](../chapters/18-growing-a-complex-view.md#extract-a-view-model) |
| Audio views | [Chapter 20](../chapters/20-sound-and-music.md#audio-views), [collections](../chapters/20-sound-and-music.md#sound-for-a-collection), [music](../chapters/20-sound-and-music.md#music), [testing](../chapters/20-sound-and-music.md#testing-an-audio-view) |
| Hot paths in `refresh()` | [Chapter 24](../chapters/24-hot-paths.md#the-hot-path-rules) |
| Every view and binding rule | [Appendix A](../appendices/a-mvt-on-one-page.md#view-rules), [bindings](../appendices/a-mvt-on-one-page.md#binding-rules) |

## Checklist

**Shape** ([Code Style: Views and Bindings](../working-in-this-repo/code-style.md#views-and-bindings))

- `export function XxxView(bindings: XxxViewBindings)`, returning its Pixi
  container, three.js object or DOM element. Never `createXxxView`, never
  `props`.
- File sections: Bindings, View, Internals. A JSX body is a `.tsx` file
  starting `/** @jsxImportSource @mvtjs/pixi */` (or `three`, `html`).
- Query bindings named for what they return (`At`, `For` suffixes when
  they take arguments), relay bindings `on` + what the user did, usually
  optional and called with `?.()`.
- Leaf views take query and relay bindings. A top-level view takes
  `{ model }`. Another view written for one game takes a whole model only if
  it reads nearly all of that model's state, and as its read-only type if
  there is one. Otherwise list what it reads. If one of its callers passes
  made-up data, type the binding as a `Pick` of the members that the view
  reads.

**Refresh**

- Every getter binding is read in `refresh()`, never kept from
  construction. A value read once is declared `T`.
- `refresh()` only writes output, worked out from current state with no
  time involved. It never changes a model or starts a timer. It's idempotent,
  and it may remember what it drew.
- Never read back what you wrote. Keep state in variables, not on display
  objects. A measurement is input: read one on a change, in either step.
- Display objects are made once, at construction or in `refresh()`, never
  in `update()`. Properties change in `refresh()`.
- Never forward `update` or `refresh` to child views. `updateView` and
  `refreshView` find them.
- Skip a hidden subtree with `SKIP_DESCENDANTS` (or a `visible` getter in
  JSX). `visible = false` alone doesn't skip anything.
- Don't use Pixi's `onRender` for refresh.

**Relays and input**

- `update` and `refresh` never change a model, directly or through a relay.
- A relay fires outside the frame: from an event the browser delivers, or
  from `queueMicrotask` for something noticed during a tick. An event your
  own code causes during a tick, such as `.focus()`, must not fire one.
- The top-level view says what each control does, by wiring it to a model's
  action. A key listener or a panel only reports, and never receives the
  model to act on ([Wiring Controls](../working-in-this-repo/code-style.md#wiring-controls)).
- "Make this button also do X" is a change to the wiring, not to the model.
- A view never polls a gamepad itself. Listen to the page's `Gamepads`,
  which the page's loop polls before each tick, or to the arcade controls.
- A gesture such as a long press goes in a view model, which times it in
  game time and reports it. The view only ticks it
  ([Chapter 18](../chapters/18-growing-a-complex-view.md#example-a-press-that-turns-into-a-hold)).

**Change detection**

- Text from a number is a `createComputed`, made once. Slow rebuilds go
  behind a reaction or a watcher. Fast writes read their values directly.
- Reactions are called, and watchers polled, on every step,
  unconditionally. A reaction is named effect-then-trigger
  (`playPumpSoundWhenInflationRises`).
- A reaction never reacts to its first read, so draw (or play) the
  starting state as the view is made.

**Presentation state**

- Only cosmetic state that the model doesn't track. Advanced in the view's
  `update(deltaMs)`, set with `setUpdate` or `onUpdate`. Never hardcode a
  frame delta, or read a clock or a shared ticker.
- `update` accepts a `deltaMs` of 0: nothing measured in time moves, and a
  second `update(0)` changes nothing.
- Valid from construction, from the bindings if it depends on them.
- Private to the view. A view sees another's only if the owner passes it
  down through a binding, and the owner moves it on.
- Tween a plain state object, and apply it in `refresh()`. More than one
  value, or logic worth testing, goes into a view model (named like
  bindings), or a helper from `@mvtjs/utils`.

**Sound** (an audio view)

- Plays in `refresh()`, on a change (a phase changing, a count rising
  with `when: increased`), never on a state.
- Takes its chips as fixed values, `MusicChip<'audio80'>` and
  `SfxChip<'audio80'>` from `@mvtjs/game-kit/sound`. Music: `play`, `queue`, `stop` and
  `tempoScale` on the music chip. A jingle is no longer than its phase.
- In a `<List>`, a `when` that a newly arrived item can't trigger
  (`changedFrom(true)`). An item removed in the tick it finishes is
  counted by the model, and played from a view outside the list.
- Pan and loudness: [Sounds in Stereo](https://github.com/yortus/mvt-games/blob/main/packages/libraries/audio90/docs/using-the-audio90.md#sounds-in-stereo)
  and [Loudness](https://github.com/yortus/mvt-games/blob/main/packages/libraries/audio90/docs/using-the-audio90.md#loudness).
  The starter's side is in
  [Adding an Entry: Sound](../../arcade/src/entries/README.md#sound).

**Hot path**

- No allocations per tick in `refresh()` or a getter attribute: index
  loops, numeric keys, no `map`/`filter`/spread, no template strings.
- Before a per-frame redraw, check whether drawing once and then scaling,
  tinting or resizing would do.

## Views in 3D

A 3D view on the site's Pixi stage draws with PixiJS 3D, through
`@mvtjs/pixi-3d`. See [its README](../../../libraries/pixi-3d/README.md),
and the `pixijs-3d` skill for PixiJS 3D's own API.

- A JSX file starts with `/** @jsxImportSource @mvtjs/pixi-3d */`. Any
  file that imports `@pixi/3d` imports the view tick API from
  `@mvtjs/pixi-3d` too.
- A view frees what it makes. List each geometry, material and texture
  that the view makes in `owns` on its root element, or call
  `ownResources(node, [...])` in a plain TypeScript view. Make each one in
  a variable, never inside the attribute that uses it. A part that several
  views share belongs to the view that made it, such as the scene that
  makes one set of car parts for every car. A texture loaded with `Assets`
  or received through a binding doesn't belong to the view.
- Time comes from `deltaMs` alone. Pose a model with `<model clip
  clipTimeMs>`, run particles with `ParticlesView`, and show a 2D view in
  the scene with `ScreenView`. Never turn on `autoUpdate`. Don't use
  PixiJS 3D's orbit or first-person cameras, which move on Pixi's shared
  ticker. Write a camera view instead. `Scene3DView` finds the scene's
  camera once, so keep one `<camera>` outside any `<Switch>` or `<List>`,
  and move it rather than swap it.
- Lights are elements, with `shadow` and `castShadow` as attributes.
  Write `lookAt` after `x`, `y` and `z`, since attributes are applied in
  order.
- To draw a 2D view over a point in the scene, use `ScreenAnchorView`.
  The `Scene3DView` places it right after it refreshes the scene, once
  the camera has moved.
- Each 3D entry's visual tests check that it frees what it made, with
  `destroyAndFindLeaks(view, { shared })`. List anything loaded with
  `Assets` in `shared`.

## Lint

| Rule | Reports |
| --- | --- |
| `@mvtjs/no-unowned-resource` | A `new` inside a `geometry`, `material` or `texture` attribute, where the view can't list the resource in `owns` |
| `@mvtjs/no-self-updating-3d` | A PixiJS 3D object that updates itself on Pixi's shared ticker, because its `autoUpdate` isn't `false` |
| `no-restricted-syntax` (view files) | `createXxxView`, `XxxViewProps`, a `get` prefix in `XxxViewBindings`, `XxxViewModel` or `XxxViewModelOptions` |
| `@mvtjs/no-conditional-poll`, `no-repeated-poll`, `no-unused-watch`, `no-inline-watch` | A watcher or reaction called behind a condition, twice in a step, never, or made and used in one expression |
| `@mvtjs/no-control-names` | Off in a view model (`views/**/*-model.ts`), where controls are handled |
| `no-restricted-imports` | The view tick API imported from `@mvtjs/utils` rather than the renderer package |

## Visual Tests

A new or changed view that's drawn on a canvas gets a visual test
([Chapter 17](../chapters/17-visual-tests.md#posing-a-view)):

- In `visual-tests/` beside the view, named for the view's file
  (`visual-tests/hud-view.test.tsx`). No `describe` block that only names
  the view.
- One test per state the bindings can show: `pixiTest` (`v-snap/pixi`) for
  a Pixi view, `threeTest` (`v-snap/three`) for a three.js view, or
  `canvasTest` (`v-snap`) for a canvas that the pose drew. v-snap doesn't
  test HTML views. The pose returns the view, built from
  stand-in bindings, or for a top-level view a model brought into a state by
  its actions. `advanceTime(ms, model, view)`, from the renderer package,
  moves presentation state on.
- Draw a leaf view at its own size: leave out `width` and `height` unless
  the view fills the screen. A whole screen draws ten or twenty times as
  slowly as one view, and fails with almost any change.
- Give a top-level view one or two whole-screen tests, not one per state,
  at moments the game reaches quickly. Test its parts as leaf views
  ([Testing a whole game's screen](../chapters/17-visual-tests.md#testing-a-whole-game-s-screen)).
  A Pixi entry already gets one at its start from `canvas-entries`.
- Keep a pose's game time short: a model that does a lot of work in each
  update can take seconds to move on. Start the model in the state through
  its options instead
  ([Keeping game time short](../chapters/15-testing-models.md#keeping-game-time-short)).
  The run's summary lists the slowest tests.
- The sites' options (`pixelArt: false`, `camera`, `scene`) are in
  [Adding an Entry](../../arcade/src/entries/README.md#step-6-list-it-and-take-its-thumbnail).
- A new reference image is written on the first run. Look at every new one.
- When images change, the test run's output ends with the paths of sheets that
  show each one before and after, with the changed pixels marked. Open every
  sheet, and check that each change is one you meant. Then accept them with
  `npx vitest run <test files> -u`
  ([Reviewing a Change](../chapters/17-visual-tests.md#reviewing-a-change)).
  Never accept a change you haven't looked at. Don't write a script to compare
  the images, or fetch the old ones from git: a run with `-u` makes the same
  sheets, with the references it replaced.
- The sheets show the 50 largest changes. If there are more, run the test files
  in smaller groups to see the rest. Each run replaces the last run's sheets.
- Visual runs use Playwright's own browser, so you can repeat them freely.

### Looking at a View While You Work

Use `v-snap draw` to see what a view draws. Don't write a throwaway test in
`visual-tests/`, or a script that joins, crops or enlarges images. The
command draws every pose in a visual test file, without testing it, and
prints the path of a labelled sheet to open:

```sh
npx v-snap draw src/entries/crumb-chase/views/visual-tests/hud-view.test.tsx
```

For other states, write a throwaway file in `.vsnap/`, in the root of the
site or game. It's an ordinary visual test file, and git and lint ignore it:

```tsx
// .vsnap/hud.tsx
import { pixiTest } from 'v-snap/pixi';
import { HudView } from '../src/entries/crumb-chase/views/hud-view';

pixiTest('a high score', () => HudView({ score: () => 98_765, hint: '', width: 560 }));
pixiTest('a long hint', () => HudView({ score: () => 0, hint: 'Swipe anywhere to steer', width: 560 }));
```

- To draw several files, name them all in one command. It's quicker than a
  command for each.
- `-t <name>` draws some of the poses. `--crop <x,y,width,height>` and
  `--zoom <n>` show a part of each one, enlarged.
- After a change, `--beside last` shows each picture that changed next to its
  old one, and names those that didn't change. Check that both lists are what
  you meant. Draw the file once before you start, so there is an old one.
- Before a change that will take several tries, draw with `--keep <name>`,
  then compare each try with `--beside <name>`. To compare with the committed
  images, run the tests, which make sheets of every image that changed.
- The last lines of the output name each failure and the images to open, so
  it's safe to read only its end.
- To see an animation, or a stretch of play, draw a filmstrip, as shown below.
- `console.log` in a pose prints values under the picture's name.
- If you write the same long set-up in several poses, such as starting a whole
  game at some place, move it to a function beside the game's visual tests.
- **A picture isn't a check.** If you fix a bug in how a view looks, or a
  state is worth protecting, write a visual test as well.
- **A pose shows one view.** To check input, loading or the page's layout, run
  the page. To judge how movement feels, ask the user to look.

A filmstrip draws still frames of a view as time moves on, for looking at
only. Keep it in `.vsnap/`, since it fails in a test run:

```tsx
// .vsnap/game.tsx
import { advanceTime } from '@mvtjs/pixi';
import { pixiFilmstrip } from 'v-snap/pixi';
import { startGame } from '../src/entries/crumb-chase/views/visual-tests/start-game';

const SCREEN = { width: 320, height: 240 };

// Frames at regular times, for an animation
pixiFilmstrip('the first second', { ...SCREEN, frames: 11, everyMs: 96 }, () => {
    const { model, view } = startGame();
    return { view, advance: (deltaMs) => advanceTime(deltaMs, model, view) };
});

// Frames at moments that you choose, for a stretch of play
pixiFilmstrip('losing a life', SCREEN, () => {
    const { model, view } = startGame();
    return {
        view,
        advance: (deltaMs) => advanceTime(deltaMs, model, view),
        moments: [
            { label: 'caught', when: () => model.phase === 'dying' },
            { label: 'back in play', when: () => model.phase === 'playing' },
        ],
    };
});
```

- Return the promise from `advanceTime`, so that v-snap waits for it. v-snap
  refreshes the view before each frame.
- Regular frames come with a log of what changed on every tick, which finds a
  glitch between two frames. Look for a tick whose `changed back` count stands
  out from its neighbours'. A moving camera hides a glitch, so hold it still, or
  draw one view.

[Looking at Views](../../../libraries/v-snap/docs/looking-at-views.md) has the
details.

## Before You Hand Over

- `npm run lint`, `npx tsc -b`, `npm run test:unit` and
  `npm run test:visual` pass.
- Every new reference image has been looked at, and every sheet of changed ones.
- Load the `code-style` skill's checklist too.
