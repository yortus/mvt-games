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
| [`src/game-page/`](./src/game-page/) | `startGamePage`, which runs a standalone game on a page of its own: the game in an entry host, and pausing and muting it | `@mvtjs/game-kit/game-page` |
| [`src/runner/`](./src/runner/) | The entry host, which runs one entry of any renderer in the MVT order, the page's sound, starting an entry headless, for tests and thumbnails, and the longest step every page's loop takes | `@mvtjs/game-kit/runner` |
| [`src/input/`](./src/input/) | Input that needs no renderer: the arcade controls, the keyboard, taps and drags over a grid, taps and holds on a row of keys, pans and zooms over an element, and one pointer followed over a DOM element | `@mvtjs/game-kit/input` |
| [`src/input/pixi/`](./src/input/pixi/) | Input on a Pixi stage: `listenToPointer`, `listenToDragZoom`, `listenToPress`, and the touch, swipe and drag views | `@mvtjs/game-kit/input/pixi` |
| [`src/shared/`](./src/shared/) | The Pixi views that games share: the overlay and pixel text | `@mvtjs/game-kit/shared` |
| [`src/sound/`](./src/sound/) | The chip types that views play on, `MusicChip` and `SfxChip` | `@mvtjs/game-kit/sound` |
| [`src/random/`](./src/random/) | The seeded random source that models take (`createRandom`), which gives the same sequence for the same seed | `@mvtjs/game-kit/random` |
| [`src/pixel-glyphs/`](./src/pixel-glyphs/) | Every printable character as rows of cells, which entries draw their own way | `@mvtjs/game-kit/pixel-glyphs` |
| [`src/storage/`](./src/storage/) | What the page keeps in the visitor's browser between visits | `@mvtjs/game-kit/storage` |
| [`src/device/`](./src/device/) | What the visitor's device supports, such as touch | `@mvtjs/game-kit/device` |
| [`scripts/`](./scripts/) | `defineGameConfig`, the Vite config a standalone game exports, `createBaseViteConfig`, which it and the sites' config build on, their plugins (`spritesheetPlugin`, `dataFilesPlugin`), `parsePixelArt`, for a texture script, and `generate-textures.ts`, which runs a package's texture scripts. Also `findGameDirs`, which finds the standalone games in `packages/games/`, the scripts behind the root's `typecheck`, `build:game`, `dev:game` and `proprietary`, and `build-game-pages.ts`, which builds a deploy's pages | `@mvtjs/game-kit/vite` and `@mvtjs/game-kit/pixel-art` |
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
import { load } from './start';

void startGamePage({ id: 'my-game', starter: await load() });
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
import config from '@mvtjs/game-kit/vsnap';

export default config;
```

The game is served at `/my-game/`, and built into its own `dist/`. A deploy
sets `GAME_BASE_URL` to serve it somewhere else, such as `/my-repo/demo/`.
In this repo, a game lives in `packages/games/<id>/`, where the root's
scripts find it: `npm run dev:game -- <id>` serves it, and
`npm run build:game -- <id>` builds it. A proprietary game is a clone of a
private repo there. See
[Proprietary Games](../../sites/docs/working-in-this-repo/proprietary-games.md).
On the page, Escape pauses the game, and M turns the sound off, which the
page remembers.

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
