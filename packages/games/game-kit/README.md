# The Game Kit

> What any game needs, whether a site lists it or it plays on a page of its
> own. It holds a game's input, the host that runs it, the types of its
> starter and session, the types of the sound chips its views play on, a
> seeded random source, storage in the visitor's browser, the Pixi views
> that games share, and the pixel glyphs. The three sites share
> [the site kit](../../sites/site-kit/README.md), which is built on this one.

**Related:** [The site kit](../../sites/site-kit/README.md) ·
[Adding an Entry](../../sites/arcade/src/entries/README.md)

## What Is Here

| Where | What | An entry imports it as |
| --- | --- | --- |
| [`src/entry-types/`](./src/entry-types/) | How an entry starts: its starter, its session, and the loaders that make them (`definePixiLoader`, `defineElementLoader`) | `@mvtjs/game-kit/entry-types` |
| [`src/game-page/`](./src/game-page/) | `startGamePage`, which runs a standalone game on a page of its own: the entry host, the page's sound and the loop. The game builds the rest of its page on what it returns | `@mvtjs/game-kit/game-page` |
| [`src/game-page/plain/`](./src/game-page/plain/) | The kit's plain settings and pause menu for a game's page (`createGamePageModel`, `GamePageView`), for a game that doesn't build its own | `@mvtjs/game-kit/game-page/plain` |
| [`src/perfmon/`](./src/perfmon/) | The Perfmon's floating panel, which the visitor can drag about, and its meter. The sites' page imports it the first time its Perfmon opens, and a game adds it to its own page | `@mvtjs/game-kit/perfmon` |
| [`src/runner/`](./src/runner/) | The entry host, which runs one entry of any renderer in the MVT order, the page's sound, starting an entry headless, for tests and thumbnails, and the longest step every page's loop takes | `@mvtjs/game-kit/runner` |
| [`src/input/`](./src/input/) | Input that needs no renderer: the arcade controls, a game's own controls, prompts that name a key or a button, the gamepads, taps and drags over a grid, taps and holds on a row of keys, pans and zooms over an element, and one pointer followed over a DOM element | `@mvtjs/game-kit/input` |
| [`src/input/pixi/`](./src/input/pixi/) | Input on a Pixi stage: `listenToPointer`, `listenToDragZoom`, `listenToPress`, and the touch, swipe and drag views | `@mvtjs/game-kit/input/pixi` |
| [`src/shared/`](./src/shared/) | The Pixi views that games share: the overlay and pixel text | `@mvtjs/game-kit/shared` |
| [`src/sound/`](./src/sound/) | The chip types that views play on, `MusicChip` and `SfxChip` | `@mvtjs/game-kit/sound` |
| [`src/exact-math/`](./src/exact-math/) | Sine, cosine and their like with the same bits in every browser (`exactMath`), so a recorded game replays in any of them | `@mvtjs/game-kit/exact-math` |
| [`src/random/`](./src/random/) | The seeded random source that models take (`createRandom`), which gives the same sequence for the same seed | `@mvtjs/game-kit/random` |
| [`src/pixel-glyphs/`](./src/pixel-glyphs/) | Every printable character as rows of cells, which entries draw their own way | `@mvtjs/game-kit/pixel-glyphs` |
| [`src/storage/`](./src/storage/) | What the page keeps in the visitor's browser between visits | `@mvtjs/game-kit/storage` |
| [`src/device/`](./src/device/) | What the visitor's device supports, such as touch | `@mvtjs/game-kit/device` |
| [`scripts/`](./scripts/) | `defineGameConfig`, the Vite config a standalone game exports, `createBaseViteConfig`, which it and the sites' config build on, their plugins (`spritesheetPlugin`, `dataFilesPlugin`), `parsePixelArt`, for a texture script, and `generate-textures.ts`, which runs a package's texture scripts. Also `findGameDirs`, which finds the standalone games in `packages/games/`, the scripts behind the root's `typecheck`, `build:game`, `dev:game` and `proprietary`, `game.ts`, which a game's own `package.json` scripts call, and `build-game-pages.ts`, which builds a deploy's pages | `@mvtjs/game-kit/vite` and `@mvtjs/game-kit/pixel-art` |
| [`tsconfig.game.json`](./tsconfig.game.json), [`vsnap.config.ts`](./vsnap.config.ts) | The presets that a standalone game's `tsconfig.json` and `vsnap.config.ts` start from. The second is also the kit's own v-snap config | `@mvtjs/game-kit/tsconfig.game.json` and `@mvtjs/game-kit/vsnap` |

Inside the kit, `#shared`, `#pixel-glyphs` and `#input/pixi` are aliases for
its own folders, which its `package.json` defines.

## A Standalone Game

A standalone game plays on a page of its own, rather than in a site's card
wall. It keeps its starter in `start/load.ts`, as an entry does, and its
page starts it:

```ts
// src/main.ts
import { startGamePage } from '@mvtjs/game-kit/game-page';
import { createGamePageModel, GamePageView } from '@mvtjs/game-kit/game-page/plain';
import { load } from './start';

const page = startGamePage({ starter: await load() });
// The kit's plain pause menu and sound settings. Build your own in place of these two lines, if you like
const model = createGamePageModel({ page, id: 'my-game' });
page.element.append(GamePageView({ model }));
await page.ready;
```

Its config files are a few lines each:

```ts
// vite.config.ts
import { defineGameConfig } from '@mvtjs/game-kit/vite';

export default defineGameConfig({ id: 'my-game', root: import.meta.dirname });
```

```jsonc
// tsconfig.json
{ "extends": "@mvtjs/game-kit/tsconfig.game.json", "include": ["src", "*.config.ts"] }
```

```ts
// vsnap.config.ts. The first line is for a game that draws in 3D
import '@mvtjs/pixi-3d';

export { default } from '@mvtjs/game-kit/vsnap';
```

The game is served at `/my-game/`, and built into its own `dist/`. A deploy
sets `GAME_BASE_URL` to serve it somewhere else, such as `/my-repo/demo/`.
In this repo, a game lives in `packages/games/<id>/`, where the root's
scripts find it: `npm run dev:game -- <id>` serves it, and
`npm run build:game -- <id>` builds it.

Its `package.json` holds scripts too, so that `npm run build` and `npm test`
work from the game's own folder. Each one calls the kit's
[`game.ts`](./scripts/game.ts), which runs this repo's own tool on that game
alone:

```jsonc
// package.json
"scripts": {
    "dev": "node ../game-kit/scripts/game.ts dev",
    "build": "node ../game-kit/scripts/game.ts build",
    "typecheck": "node ../game-kit/scripts/game.ts typecheck",
    "lint": "node ../game-kit/scripts/game.ts lint",
    "lint:fix": "node ../game-kit/scripts/game.ts lint --fix",
    "test": "node ../game-kit/scripts/game.ts test",
    "test:unit": "node ../game-kit/scripts/game.ts test:unit",
    "test:visual": "node ../game-kit/scripts/game.ts test:visual",
    "test:visual:update": "node ../game-kit/scripts/game.ts test:visual -u",
    "check": "node ../game-kit/scripts/game.ts check",
    "deploy": "node ../game-kit/scripts/game.ts deploy"
}
```

`check` runs what the game's CI runs. `deploy` is for a proprietary game.
That's a clone of a private repo there, with CI and deploys of its own. See
[Proprietary Games](../../sites/docs/working-in-this-repo/proprietary-games.md).

### Building the Page

`startGamePage` only runs the game. It makes the entry host, the page's
sound and the loop, and returns them as a `GamePage`. It doesn't draw a
pause menu, handle a key or keep a setting. Your `main.ts` builds the rest
of the page on what it returns, so each part is yours to use, to replace or
to leave out.

A game that isn't played by touch passes `hasTouchControls: false`. Without
it, a laptop with a touch screen keeps room round the play area for touch
controls, and a pixel art game is no longer scaled by whole numbers.

A `GamePage` has these:

- `element` is the page's element, which holds the game. Append your own
  HTML views to it, and they show over the game. The page updates and
  refreshes them each frame, whether the game is paused or not.
- `isPaused` is whether the game stands still. While it's paused, its
  models, its views' update steps and its sound chips all stop.
- `sound` is the page's sound. Set `sound.isMuted` and `sound.settings`,
  which holds a volume for the music and one for the sound effects.
  `sound.pageSfx` is the page's own chip, an Audio80. It plays on while the
  game is paused, so it suits a menu's sounds, such as a beep as the volume
  changes.
- `gamepads` is the page's gamepads, which play a game that uses the arcade
  controls. Your own views can listen to them too, as
  [Playing on a Gamepad](#playing-on-a-gamepad) shows.
- `playRect` is where the game's play area shows in the window. A pixel art
  game divides its width by the play area's own width. The result is the
  size of one of the game's pixels on the page.
- `isMeasured` turns the page's measuring of each frame on and off, for a
  Perfmon. `metrics` is what it measured.
- `ready` resolves once the game has loaded and started.

`startGamePage` returns the page at once, before the game has loaded. So
you set the sound and add your views before the game's first frame.

Set `isPaused` and the sound from your event handlers, such as a key's or a
button's. The page doesn't keep a setting between visits. Keep what you
like with `createLocalStore`, from `@mvtjs/game-kit/storage`.

The kit has two parts to build with, and you can use either without the
other:

- **The plain settings and pause menu**, from
  `@mvtjs/game-kit/game-page/plain`. `createGamePageModel` holds whether
  the game is paused, whether the sound is off, a volume each for the
  music and the sound effects, and whether the Perfmon is open. It sets
  each change on the page, and keeps the sound's settings between visits.
  `GamePageView` draws a pause button in a corner and a pause menu with a
  slider for each volume. Escape pauses, and M turns the sound off.
- **The Perfmon's panel**, `PerfmonFloatView`, from
  `@mvtjs/game-kit/perfmon`. It's the floating panel of how fast the page
  runs that the sites have.

To draw the pause menu in your game's look, write your own model and view
in place of the plain ones. Your model decides which settings the game has,
such as one volume, and where they are kept:

```ts
// src/main.ts
const hasPerfmon = import.meta.env.DEV;
const page = startGamePage({ starter: await load() });
const model = createPageModel({ page, hasPerfmon });
page.element.append(PageView({ model, playRect: () => page.playRect, sfx: page.sound.pageSfx }));

// The panel's code is loaded only on a page that offers it
if (hasPerfmon) {
    const { PerfmonFloatView } = await import('@mvtjs/game-kit/perfmon');
    page.element.append(PerfmonFloatView({
        isOpen: () => page.isMeasured,
        metrics: () => page.metrics,
        unmeasured: () => page.unmeasuredMetrics,
        infoNote: 'Drag this panel to move it. To close it, use the pause menu.',
    }));
}
await page.ready;
```

Your view handles the page's keys too, so it decides which key pauses. Mark
the menu's element as a modal dialog (`aria-modal="true"`). While a modal
dialog shows, `listenToKeys` leaves every key to it. Add a way to pause on
a touch screen as well, such as a button, since a touch screen doesn't have
an Escape key.

One thing stays out of your game's own views. The two chips that a starter
receives leave out `pause` and the volume, because the same starter also
runs as an entry on a site, where the site's page sets them. On your own
page, you set them on `page.sound` and `page.isPaused`.

### Playing on a Gamepad

A game that uses the arcade controls plays on a gamepad without any work of
its own. The d-pad or either stick steers. A or a trigger is the primary
button, B or a shoulder button is the secondary one, and Back is Restart.
So the player can steer with either hand. `ARCADE_CONTROL_TABLE` lists each
control's keys and buttons.

A prompt such as "Press Space" is wrong for a player who is holding a
gamepad. The controls' `deviceInUse` says which the player last used. Any
key or button counts, even in a pause menu, and it goes back to the keyboard
if the gamepad disconnects. `createControlPrompt` follows it for you, and
returns a function that reads the prompt's text:

```ts
// "Press Enter to restart", or "Press Back to restart" on a gamepad
const restartHint = createControlPrompt({
    controls,
    control: 'restart',
    text: (name) => `Press ${name} to restart`,
    touchText: 'Tap to restart',
});
```

A game can have controls that the arcade controls leave out, too, such as
one to skip a scene. List their keys and buttons in a table of your own, and
listen with `listenToControls`. You say what each control means, and never
which key or button it was. The host passes the gamepads to the starter's
`start` as `gamepads`, and it ignores their presses while the game is
paused:

```ts
const CONTROLS = {
    skip: { keys: ['Tab'], buttons: ['y'] },
} satisfies ControlTable<string>;

// In the game's top-level view, which stops listening as it's destroyed
const stopListening = listenToControls({
    controls: CONTROLS,
    gamepads,
    isActive: () => model.phase === 'scene',
    pressed: { skip: model.skipScene },
});
```

`pressed` is for a control that acts once for each press, `repeating` for
one that acts again while it's held, such as moving a menu's cursor, and
`held` for one that works for as long as it's down. `describeControl` names
an entry of your table in a prompt, as `describeControl(CONTROLS.skip,
device)`.

Your page's own views use `page.gamepads`, which the page polls each frame,
even while the game is paused. Set `isForPage` there, for a control that
pauses, and for a pause menu's controls. Their keys then work while the menu
is open, when the game's don't:

```ts
const stopListening = listenToControls({
    controls: PAGE_CONTROLS,
    gamepads: page.gamepads,
    isForPage: true,
    isActive: () => true,
    pressed: { pause: togglePause },
});
```

`isActive` says whether a listener handles presses. A press that chooses a
line in your pause menu, and closes it, never reaches the game as well,
whether it's a key or a button.

To pause as a gamepad's battery runs out, or to hide the mouse while the
player isn't using it, follow the player's devices with
`createDevicesInUse`.

A browser hides a gamepad from the page until the player presses one of
its buttons. It also needs a secure page, so a phone on your network sees
gamepads only over HTTPS (`npm run dev:https`).

### Saving the Game

A standalone game keeps its own saves. It decides when to save, such as at a
save point, what a save holds, and when to load one, such as from its title
screen's Continue. `createLocalStore`, from `@mvtjs/game-kit/storage`, keeps
them in the visitor's browser. It never throws, even where storage is
blocked, and every key it writes starts with the build's prefix, so a test
deploy never touches the real game's saves.

The save is the model's state, since the model decides when to save. A
model never reads or writes storage itself, so the session does both: it
passes the kept save to the model as it starts, and keeps a new one as soon
as the model makes it.

```ts
// In the starter's start()
const store = createLocalStore();
const model = createGameModel({ savedGame: parseSavedGame(store.readJson(SAVE_KEY)) });
let keptSave = model.savedGame;
return {
    update(deltaMs) {
        model.update(deltaMs);
        // A save that the model made in this tick is kept at once
        if (model.savedGame === keptSave) return;
        keptSave = model.savedGame;
        store.writeJson(SAVE_KEY, keptSave);
    },
    destroy() { /* ... */ },
};
```

`parseSavedGame` checks the save's shape, and returns undefined for one it
can't read, such as a save from an older version of the game. The session's
`saveGame` and `loadGame` are something else: a site calls them to offer to
resume an entry, and `startGamePage` doesn't.

## Rules for the Game Kit

The game kit never imports the site kit. The site kit is built on the game
kit, so their imports go one way only, and a game can use the game kit
without the page, its card wall or its highscores. This kit's
`package.json` doesn't list the site kit, so ESLint's
`import/no-extraneous-dependencies` reports an import of it.

What needs a renderer sits in a folder named for it, inside the area it
belongs to: `input/` needs none, and `input/pixi/` needs Pixi. A site's page
imports `input/`, `sound/` and `device/` before its first paint, so they
never import a renderer, and the home page budget check fails if one does.
