# The Site Kit

> What the three sites share: the Arcade, the Demos and the Puzzles. Each
> site is a small package that lists its own entries. Everything else is
> here: the page they all run, its card wall and showcase, the highscores,
> and the build. It's built on [the game kit](../../games/game-kit/README.md), which
> holds what any game needs, whether a site lists it or not: its input, the
> host that runs it, and the views that games share.

**Related:** [The game kit](../../games/game-kit/README.md) ·
[The page](./src/arcade/README.md) ·
[Adding an Entry](../arcade/src/entries/README.md) ·
[The highscores Worker](./highscores-worker/README.md)

## What Is Here

| Where | What | A site imports it as |
| --- | --- | --- |
| [`src/arcade/`](./src/arcade/README.md) | The page each site runs: its model, its views, its styles, and its loop | `@mvtjs/site-kit/arcade`, and `@mvtjs/site-kit/site-page` for `startSitePage` |
| [`src/entry-types/`](./src/entry-types/) | What a site lists about an entry: `ArcadeEntry`, its tags and its long text. How an entry starts is in the game kit | `@mvtjs/site-kit/entry-types` |
| [`src/highscores/`](./src/highscores/) | The highscore tables' rules, and the page's stores | `@mvtjs/site-kit/highscores` |
| [`src/snapshot/`](./src/snapshot/) | The page `generate-thumbnails` photographs each entry on | `@mvtjs/site-kit/snapshot` |
| [`src/testing/`](./src/testing/) | `describeCatalogue`: the checks every site's catalogue passes | `@mvtjs/site-kit/testing` |
| [`scripts/`](./scripts/) | `defineSiteConfig`, which each site's `vite.config.ts` exports, its plugins, the one dev server, and the thumbnail and pixel-font scripts | `@mvtjs/site-kit/vite` |
| [`highscores-worker/`](./highscores-worker/README.md) | The Cloudflare Worker that keeps the highscore tables | |

Inside the kit, `#highscores` is an alias for its own folder, which its
`package.json` defines.

The page imports the game kit's `input/`, `sound/` and `device/` before its
first paint. They never import a renderer, and the home page budget check
fails if one does.

## A Site

Each site is the same small package. Its `src/site.ts` says what it is:

```ts
export const SITE: SiteConfig = {
    id: 'demos',
    name: 'MVT Demos',
    label: 'Demos',
    wordmark: 'DEMOS',
    about: 'Demos and art, each built with Model-View-Ticker (MVT)...',
    catalogue: CATALOGUE,
    entryKind: 'demo',
};
```

Its `src/main.ts` starts the page with it, `startSitePage(SITE)`, and its
`vite.config.ts` is one line, `defineSiteConfig({ site: 'demos', root:
import.meta.dirname })`. The site is built into `dist/demos/`, at the
address `<root>demos/`, with a page of its own for each entry, at
`<root>demos/<id>/`.

The arcade is the site's root: its build also writes the root's
`index.html`, which sends visitors on to it, and a `404.html` that sends an
address to the card wall of the site whose folder it is in. Entries that moved
from the arcade to another site keep their old addresses, which send
visitors on (`movedEntries`, in its `vite.config.ts`).

The sites share one origin, so what the page keeps in the visitor's browser
(the favourites, the saved games, the sound settings, the theme) is the same
on each.

## Themes

Each site has a theme of its own (`SITE_THEMES`, in
[`src/arcade/site-config.ts`](./src/arcade/site-config.ts)): the arcade
Neon, the demos Night, the puzzles Paper. The visitor can choose one for
every site's card wall from the nav's Browse menu. The themes are CSS custom
properties, in `src/arcade/themes.css` and `theme-*.css`. See
[the page's README](./src/arcade/README.md#10-themes-a-setting-the-stylesheet-follows).

## Running the Sites

`npm run dev`, from the repo's root, runs
[`scripts/run-dev-server.ts`](./scripts/run-dev-server.ts): one server, at
:5173, with each site's own Vite, the playground's and VitePress's for the
docs mounted under their paths. `npm run dev -w @mvtjs/demos` runs one site
alone.

To make a site's thumbnails and its card wall's link preview:

```bash
npm run generate-thumbnails -w @mvtjs/demos           # every entry, and the card wall
npm run generate-thumbnails -w @mvtjs/demos -- boids  # one entry
npm run generate-thumbnails -w @mvtjs/demos -- demos  # the card wall alone
```
