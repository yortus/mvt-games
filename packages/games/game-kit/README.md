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
| [`src/runner/`](./src/runner/) | The entry host, which runs one entry of any renderer in the MVT order, the page's sound, and starting an entry headless, for tests and thumbnails | `@mvtjs/game-kit/runner` |
| [`src/input/`](./src/input/) | Input that needs no renderer: the arcade controls, the keyboard, taps and drags over a grid, taps and holds on a row of keys, pans and zooms over an element, and one pointer followed over a DOM element | `@mvtjs/game-kit/input` |
| [`src/input/pixi/`](./src/input/pixi/) | Input on a Pixi stage: `listenToPointer`, `listenToDragZoom`, `listenToPress`, and the touch, swipe and drag views | `@mvtjs/game-kit/input/pixi` |
| [`src/shared/`](./src/shared/) | The Pixi views that games share: the overlay and pixel text | `@mvtjs/game-kit/shared` |
| [`src/sound/`](./src/sound/) | The chip types that views play on, `MusicChip` and `SfxChip` | `@mvtjs/game-kit/sound` |
| [`src/random/`](./src/random/) | The seeded random source that models take (`createRandom`), which gives the same sequence for the same seed | `@mvtjs/game-kit/random` |
| [`src/pixel-glyphs/`](./src/pixel-glyphs/) | Every printable character as rows of cells, which entries draw their own way | `@mvtjs/game-kit/pixel-glyphs` |
| [`src/storage/`](./src/storage/) | What the page keeps in the visitor's browser between visits | `@mvtjs/game-kit/storage` |
| [`src/device/`](./src/device/) | What the visitor's device supports, such as touch | `@mvtjs/game-kit/device` |
| [`scripts/`](./scripts/) | `spritesheetPlugin`, for a Vite config, `parsePixelArt`, for a texture script, and `generate-textures.ts`, which runs a package's texture scripts | `@mvtjs/game-kit/vite` and `@mvtjs/game-kit/pixel-art` |

Inside the kit, `#shared`, `#pixel-glyphs` and `#input/pixi` are aliases for
its own folders, which its `package.json` defines.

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
