# Proposal: Proprietary games, and a game kit they share with the sites

> Some games, starting with Robofleet, should not have their source on the
> internet, and should not be MIT licensed. Each of them gets a private repo
> of its own, which holds only the game. Everything else stays in public,
> in mvt-games: the libraries, a new `game-kit` package split out of
> `site-kit`, the build config, the lint rules, the checks and the
> workflows. A proprietary game is checked out inside mvt-games, at
> `packages/games/<id>/`, beside the game kit, where git ignores it, and
> mvt-games' own tooling finds it there. It isn't an npm workspace, so mvt-games' lockfile
> never mentions it, and a public clone works as it does today. Each game
> pins the mvt-games commit it builds against, so games can move to a new
> mvt-games when they are ready. Each game deploys from its own repo to
> GitHub Pages, as a standalone page that isn't linked from the sites.

**Status:** finished and archived on 2026-12-06, with stages 0 to 6 done.
Stage 0, the spike, said go (section 15, stage 0, records what it found).
Stages 1 to 5 split `game-kit` out of `site-kit`, at
`packages/games/game-kit/`, gave it standalone support, taught mvt-games to
find the games, added the reusable workflows, and moved Robofleet into a
private repo of its own under its real name, all merged into `vnext`. In
stage 6, the game deployed to its test path, `demo/`, from its own repo.
Stages 7 and 8 wait until they're wanted, in
[task 119](../tasks/backlog/119-proprietary-games-follow-ons.md). Its
questions were settled on 2026-12-06 (section 14).

**Written:** 2026-12-06, on the `robofleet` branch at `1b5a8806` (from
`vnext` at `88341527`), against `site-kit`'s runner, input and Vite
scripts, the three sites' configs, `eslint.config.ts`, `vitest.config.ts`,
the deploy workflows (`deploy.yml`, `deploy-zz9.yml`) and Robofleet's
entry as they stand.

**Related:**
117 (Robofleet, the first proprietary game, whose design moved to its own repo with it),
[109](../proposals/109-indie-game-maker.md) (gamefab, which needs a game kit and a
headless runner that can be used outside the sites),
[the site kit](../../packages/sites/site-kit/) and [the game kit](../../packages/games/game-kit/) (section 3's split),
[the entry host](../../packages/games/game-kit/src/runner/entry-host.ts),
[the sites' Vite config](../../packages/sites/site-kit/scripts/define-site-config.ts),
[the dev server](../../packages/sites/site-kit/scripts/run-dev-server.ts),
[deploy-zz9.yml](../../.github/workflows/deploy-zz9.yml) (the test copy, whose
pattern section 9 follows, but doesn't share).

## Summary

| # | Decision | Section |
| --- | --- | --- |
| 1 | A **proprietary game** is a game whose source is kept in a private repo, unlicensed. Everything it builds on stays open, in mvt-games | 1, 2 |
| 2 | Split **`game-kit`** out of `site-kit`: what any game needs (input, the entry host, sound, randomness, storage, the starter types). `site-kit` keeps what the sites share (the page, card wall, showcase, highscores, thumbnails) | 3 |
| 3 | `game-kit` gains what a **standalone game** needs: `defineGameConfig`, `startGamePage` and config presets. A game's editor pages stay with the game | 4 |
| 4 | Proprietary games live at **`packages/games/<id>/`**, one clone each, beside `game-kit`. Git ignores them, and they are **not npm workspaces**: the root lists its workspaces folder by folder, and a check fails if the lockfile names one | 5 |
| 5 | mvt-games' tooling **finds** `packages/games/*/` when it is there, through one helper, so every lint rule, test project and the dev server cover proprietary games locally | 6 |
| 6 | **One repo per game**, so each evolves on its own. The repo holds the game and a few files of config | 5, 7 |
| 7 | CI and deploys are **reusable workflows in mvt-games**, which each game repo calls, pinned to an mvt-games commit. That one pin fixes the workflow and the mvt-games commit it checks out | 8 |
| 8 | Each game **deploys to Pages from its own repo**, a standalone page linked from nowhere. Until it's ready for release, it deploys **only to a test path** below `yortus.com/<repo>/` (Robofleet's is `demo/`), and the deploy workflow refuses anything else. Later, a frozen demo can sit beside an obscure test page | 9 |
| 9 | Robofleet's code has never been pushed. It **moves without ever reaching a public branch**, and takes its real name as it moves: its history is carved out of the `robofleet` branch with `git filter-repo`, and the branch's public changes land on `vnext` as ordinary commits | 12 |

## 1. Why

mvt-games is public and MIT licensed, and should stay so: the libraries,
the sites, the book and the tooling are meant to be read and reused. Some
games shouldn't be. Robofleet is the first, and more may follow, perhaps
five or more.

What we want:

1. A proprietary game's source, history, notes and editor pages are not
   public, and carry no licence.
2. Everything that isn't the game stays in mvt-games, in public: lint
   rules, checks, build config, workflows, test setup, shared runtime code.
   A proprietary repo should be as small as possible, so a new one costs
   little to set up and nothing to keep in step by hand.
3. Each game evolves on its own. Moving one game to a newer mvt-games commit
   doesn't force the others to move.
4. A proprietary game isn't launched from the sites, or linked from them. It
   deploys to a path of its own on yortus.com.
5. Working on a proprietary game feels like working in mvt-games today: one
   dev server, the same lint and tests, the same agent guidance.

## 2. Terms

- **mvt-games:** this repo, the public one. Everything but the games themselves stays here.
- **A proprietary game:** a game in a private repo of its own, checked out
  at `packages/games/<id>/` inside the mvt-games repo.
- **A game repo:** that private repo. Its root is the game's folder.
- **The pin:** the mvt-games commit a game repo's CI and deploys build against
  (section 8.2).
- **A standalone game:** a game that runs on a page of its own, rather than
  through a site's card wall. Every proprietary game is one, and a public
  game could be too.

## 3. Split `game-kit` out of `site-kit`

### 3.1 Why

`site-kit` holds two kinds of thing: what any game needs (gestures, the
arcade controls, the entry host, seeded randomness, sound chip types) and
what the three sites share (their page, card wall, menus, showcase,
highscore tables, thumbnails). Today an entry imports gestures and
randomness from a package named for sites, and a standalone game would have
to depend on the card wall's package to get them.

The line already exists in the code. None of the folders a game uses
imports anything from `arcade/`, `showcase/`, `highscores/` or `testing/`.
Dependencies run one way only, from the sites' parts to the games' parts. So
the split moves folders, and untangles nothing.

Once it's split, a game that lists `@mvtjs/game-kit` and not
`@mvtjs/site-kit` in its `package.json` can't import the card wall: the
existing rule `import/no-extraneous-dependencies` rejects it. The same rule
stops `game-kit` depending on `site-kit`, with no new rule needed.

### 3.2 Where the line falls

| `game-kit` | `site-kit` |
| --- | --- |
| `input/`, `input/pixi` (arcade controls, gestures, touch views) | `arcade/` (the page: card wall, nav, themes, menus, pause menu, info panels) |
| `runner/` (entry host, page sound, headless) | `showcase/` (a way to browse a site) |
| `entry-types/entry-starter.ts` (`EntryStarter`, `EntrySession`, the loaders, `EntryLauncher`, `EntryScoring`) | `entry-types/arcade-entry.ts` (`ArcadeEntry`, tags, details, card colours), and `entry-facts.ts` |
| `random/`, `device/`, `storage/`, `sound/` | `highscores/` and its Worker. A standalone game is unlikely ever to use the sites' highscore tables |
| `shared/` (overlay, pixel text), `pixel-glyphs/` | `snapshot/`, thumbnails, `testing/` (`describeCatalogue`) |
| `game-page/` (new, section 4.2) | |
| Scripts: the core Vite config, spritesheet, data files, pixel art, textures | Scripts: `defineSiteConfig`, entry pages, nav, entry facts, share images, the dev server, the pixel font |

`entry-types` is the only folder cut in two. `entry-starter.ts` is the
contract between a game and whatever runs it, so it goes to `game-kit`.
`arcade-entry.ts` is catalogue metadata, so it stays, and it already imports
`EntryStarter`, which is the right direction.

Stage 1 corrected three of this section's first answers:

- `EntryLauncher` and `EntryScoring` stay in `game-kit`, with the rest of
  `entry-starter.ts`. They're used only by the showcase and the highscores,
  but `EntryLauncher` is a field of `StartOptions`, and `EntryScoring` a
  field of `EntrySession`. Moving them to `site-kit` would make `game-kit`
  import `site-kit`.
- The pixel font script stays in `site-kit`. It reads `game-kit`'s glyphs,
  but it writes the font that the page, the playground and the docs use.
- The runner's `startPixiHeadless` took an `ArcadeEntry` for its play area
  alone. Its `entry` option is now typed by `screenWidth` and
  `screenHeight`, which every `ArcadeEntry` has, so `game-kit` needs no
  catalogue type and its callers are unchanged.

`game-kit` sits at `packages/games/game-kit/`, as `@mvtjs/game-kit`
(private), beside the games that stand alone (section 5). `internal/` is for
code that never ships, and `game-kit`'s code ships in every bundle. It was
first put in `packages/sites/`, beside `site-kit`, and moved to
`packages/games/` the same day. It is one package with subpaths,
as `site-kit` is today. The name covers demos and puzzles too: "game" here
means anything the entry host runs.

### 3.3 Cost

About 380 files import `@mvtjs/site-kit/*`, and most of those imports move:
128 from `entry-types`, 72 `random`, 57 `sound`, 55 `input`, 44 `shared`,
35 `input/pixi`, 30 `storage`, 20 `device`. A script rewrites them. The
`entry-types` imports need care, since some name `ArcadeEntry` and some
`EntryStarter`. The sites, the benchmarks and the checks gain the new
dependency. AGENTS.md, the project structure page, the kit's READMEs and a
few book pages that cite `site-kit/src/...` paths are updated.

Nothing's behaviour changes, so the existing type-check, lint and tests are
the whole check, and no reference image should change.

## 4. What `game-kit` gains for standalone games

### 4.1 `defineGameConfig`

`defineSiteConfig` needs a `SiteKind` (`'arcade' | 'demos' | 'puzzles'`) and
always adds the entry pages, nav, theme and entry facts plugins. The parts a
game also needs are inside it: the `@mvtjs/source` condition, the drive
letter fix (without which Windows can bundle two copies of Pixi), HTTPS
mode, the spritesheet plugin and the data files plugin, which isn't exported
at all.

They move into a shared core, and two functions build on it, so they can't
drift apart:

- `defineGameConfig({ id, root, dataFiles?, dataFolders? })`, in `game-kit`.
  Its base is `GAME_BASE_URL` if set, else `/<id>/`. Its build writes to
  `<root>/dist/`, inside the game's own folder, so a proprietary game's
  output never lands in mvt-games' own `dist/`, which mvt-games deploys. Only
  `index.html` is an input, so editor pages stay out of a build, as now.
  Vite's cache (`cacheDir`) is mvt-games' own `node_modules/.vite/<id>/`.
  Left to itself, Vite, and Vitest with it, would make a `node_modules/`
  folder inside the game's folder, as the spike found.
- `defineSiteConfig`, in `site-kit`, unchanged for the sites.

A game's base has its own variable, `GAME_BASE_URL`, because the sites'
`BASE_URL` means the root that all of them share, not a page's own path.

### 4.2 `startGamePage`

Everything round the entry host lives in `startSitePage`, 900 lines for a
site. A standalone game needs a small page instead, about 100 to 150 lines,
in `game-kit/src/game-page/`, exported as `@mvtjs/game-kit/game-page`:

```ts
import { startGamePage } from '@mvtjs/game-kit/game-page';
import { load } from './start/load';

startGamePage({ id: '<id>', element: '#game', starter: await load() });
```

It takes a loaded starter, so a game that draws 3D has imported PixiJS 3D
before the entry host starts its renderer. What it does:

- makes the page sound and an entry host on the element, then prepares and
  starts the starter. The page sound already starts its audio context on
  the first key press or tap, so a page with no splash screen gets sound;
- runs the frame loop, with the same 50 ms clamp as the sites;
- pauses and resumes on Escape (`host.isPaused`), with a small overlay;
- mutes and unmutes on one key, at fixed default volumes.

The site page's `MAX_STEP_MS` is shared with it.

**The game keeps its own saves.** A game with a save system decides when to
save, such as at a save point, what a save holds, and when to load one, such
as from its title screen's Continue. So the page doesn't save or load the
game. The game keeps its saves with `createLocalStore`, from `game-kit`'s
`storage`: its model holds the save as state, and its session passes the
kept save to the model as it starts, and keeps a new one as the model makes
it. The session's `saveGame` and `loadGame` stay what they are, the way a
site offers to resume an entry, and the page doesn't call them. Decided
2026-12-06, after a first cut that saved and loaded for the game. Do not
reopen without new information.

Left out of the first cut, and offered by the sites: volume sliders, an
info panel with how to play, the Perfmon, and turning the game on a phone
held upright. Each can follow when a game wants
it. 109's game UI kit would grow from here.

### 4.3 Presets and helpers

- `@mvtjs/game-kit/tsconfig.game.json`, which a game's `tsconfig.json`
  extends. It sets no `include`, since that resolves from the file that
  sets it, so the game's own file includes `src` and its config files.
- A v-snap preset, `@mvtjs/game-kit/vsnap`: Pixi views in pixel art and
  HTML views, with the `Register` type augmentation. It's the kit's own
  v-snap config. A game's `vsnap.config.ts` imports it as `config` and
  has `export default config`, which v-snap looks for in the file, so
  `export { default } from` doesn't do. A game that draws in 3D imports
  `@mvtjs/pixi-3d` on the line before, since the preset doesn't import it.
- The data files plugin, exported, so a game's editor pages can save its
  data files, as Robofleet's do today.

A game's editor pages stay with the game, with their helpers
(`skipReloadsFromSaving`, `edit-history`, `slider-view`, `scope-view`).
Robofleet's notes board, sound lab and sequence lab might suit other games
one day, but they aren't general yet, and may never be. Whether any of them
moves to `game-kit` is weighed after the move, not as part of it
(section 14, question 5).

## 5. Proprietary games in `packages/games/`

```
mvt-games/                       public, MIT
├── packages/
│   ├── libraries/, sites/, internal/
│   └── games/
│       ├── game-kit/            tracked: part of mvt-games
│       ├── <id>/                ignored: a clone of the game's own repo
│       └── <another game>/      ignored: a clone of another repo
├── eslint.config.ts, vitest.config.ts, ...   find packages/games/*/ when it is there
```

The game kit and the games built on it share a folder. A game's being
proprietary isn't written down anywhere: it's a clone of a repo of its
own, which mvt-games doesn't track. A public game that stands alone, if
there's ever one, would live here too, tracked.

`.gitignore` leaves out everything in `packages/games/` but what it lists:

```
/packages/games/*
!/packages/games/game-kit/
```

So a new folder there is left out of mvt-games unless it's listed. That's
the safe way round: forgetting a line means a public folder doesn't get
committed, which you notice as you commit, and never that a proprietary
game does.

This replaced a root `proprietary/` folder, decided first, on 2026-12-06,
before any of it was built. The spike ran with that folder.

### 5.1 Not workspaces

A proprietary game isn't an npm workspace. When `packages/games/<id>/src/`
imports `@mvtjs/game-kit` or `pixi.js`, Node, Vite and TypeScript find it by
walking up to mvt-games' root `node_modules`. So mvt-games' `package-lock.json`
never mentions a proprietary game, and a public clone's `npm ci` does what
it does today.

Ruled out: making them workspaces. With a game present, `npm install`
writes it into the lockfile, which then names a private repo's package and
no longer matches a public clone, where `npm ci` fails. Do not reopen
without new information.

`packages/*/*`, the root's workspaces glob until now, would match a game in
`packages/games/`, so the root lists its workspaces folder by folder
instead: `packages/libraries/*`, `packages/sites/*`, `packages/internal/*`
and `packages/games/game-kit`. Broadening that list again would fail
silently, until a lockfile naming a game was committed. So a check,
`tracked-workspaces.test.ts` in `packages/internal/checks/`, fails as soon
as the lockfile names a workspace that git doesn't track.

The cost is one constraint. A proprietary game uses only packages mvt-games
installs. A game that needs a new library adds it to `game-kit` or to the
mvt-games repo's root. Dependency names aren't secret, so this is acceptable.

A game's `package.json` still lists what it imports, so
`import/no-extraneous-dependencies` keeps working, but it is never
installed. It has no scripts: mvt-games' root scripts take the game's id
(section 6).

Running `npm install` inside a game's folder by mistake does no harm. The
game depends on packages that aren't on npm, such as `game-kit`, so npm
fails with a 404 before it writes anything. The spike checked this. A
`preinstall` script can't guard it better, since npm resolves the
dependencies before it runs one.

### 5.2 Licence

A game repo has no LICENSE file. Its `package.json` says `"private": true`
and `"license": "UNLICENSED"`, npm's convention for "not licensed for use
by others", and its README says "Copyright (c) 2026 &lt;owner&gt;. All
rights reserved." The game isn't part of the mvt-games repo, so its MIT
licence doesn't reach it.

### 5.3 What "proprietary" can and can't mean

A deployed game is JavaScript that anyone can download and read, minified.
The build writes no source maps (Vite's default, which nothing turns on),
and the page carries the copyright line. Obfuscation isn't worth its cost.
What stays private is the source, its history, the notes and the editor
pages, and the copyright notice says what may be done with the rest.

## 6. How mvt-games finds proprietary games

One helper, `findGameDirs()`, returns each standalone game's folder: every
folder in `packages/games/` but `game-kit`. The tools below that need a
list of games use it, so the rule lives in one place.

- **ESLint: already done.** Most of its scopes cover `packages/*/*` or
  `packages/**`, and so does the import resolver's list of
  `tsconfig.json` files, so they cover a game in `packages/games/` with no
  change. The scopes that named site folders (the model rules, the
  restricted imports, view models, and PixiJS 3D's ticker) gained
  `packages/games/*` as the game kit moved there.
- **Vitest:** a `vsnap()` project for each game, which takes the game's
  `visual-tests/` folders out of the `unit` project, as the sites' do. The
  spike found the `unit` project loading a game's visual test without
  this, which fails in Node (`document is not defined`). The unit tests
  join through the globs already, `DOM_TESTS` included.
- **Type-checking:** the root `tsconfig.json`'s references can't be optional,
  so a `typecheck` script runs `tsc -b`, then `tsc -p` for each game found.
  `build:sites` calls it in place of `tsc -b`.
- **The dev server** mounts each game at `/<id>/`, with its editor pages at
  `/<id>/src/tools/<tool>/`. The sites' nav lists its sites by hand, so no
  link appears.
- **Root scripts:** `npm run build:game -- <id>` and `npm run dev:game --
  <id>`, which runs one game alone.
- **Checks:** `check:one-copy-of-utils` takes a folder, so a game's deploy
  can run it on the game's `dist/`.

mvt-games' own CI never sees a proprietary game, and needs no access to one.

## 7. What a game repo holds

```
packages/games/<id>/             the root of the game's repo
├── .github/workflows/           ci.yml and deploy.yml, about 15 lines each
├── src/                         data, models, views, tools, start/load.ts, main.ts
├── notes/  spec.md              the game's design notes and notes board
├── index.html
├── vite.config.ts               defineGameConfig({ id, root: import.meta.dirname, dataFiles })
├── tsconfig.json                { "extends": "@mvtjs/game-kit/tsconfig.game.json", "include": [...] }
├── vsnap.config.ts              game-kit's preset, imported and exported again, in three lines
├── package.json                 private, UNLICENSED, the dependencies it imports
├── .gitignore                   dist/
├── AGENTS.md                    optional: notes for agents about this game only
└── README.md                    what it is, the copyright line, the inspired-by credit
```

GitHub reads `.github/` only at a repo's own root, so the mvt-games repo ignores the
game's workflows. mvt-games' ESLint globs target `src/`, so they don't lint
them either. mvt-games' AGENTS.md applies when an agent works in
`packages/games/<id>/`, and the game's own AGENTS.md adds to it.

A game keeps its starter as `start/load.ts`, an `EntryStarter`, exactly as
an entry does. So a game's interface stays the same as every other entry's,
and a public game could become standalone, or a standalone game be listed
on a site, with a few lines.

## 8. CI

### 8.1 Reusable workflows in mvt-games

Two reusable workflows live in the mvt-games repo. A public repo's reusable workflows
can be called from a private one, so every step stays public, and a game
repo's workflow files only call them:

- `proprietary-game-ci.yml`. It checks out mvt-games at the pin, checks out
  the calling repo into `packages/games/<id>/`, runs `npm ci`, then lint,
  type-check and the unit and visual tests for that game only:
  `eslint packages/games/<id>`, `tsc -p packages/games/<id>`, and Vitest filtered
  to the game's projects. mvt-games at that commit has passed its own CI, so
  a run stays the same size however many games there are.
- `deploy-proprietary-game.yml` (section 9.2).

A game repo's `ci.yml`:

```yaml
name: CI
on:
    push:
        branches: [main]
    pull_request:
concurrency:
    group: ci-${{ github.ref }}
    cancel-in-progress: true
permissions:
    contents: read
    id-token: write
jobs:
    ci:
        uses: yortus/mvt-games/.github/workflows/proprietary-game-ci.yml@<commit>
        with:
            id: <id>
```

The run's logs stay in the game repo, so they stay private.

### 8.2 One pin

The pin is the commit in the `uses:` line. The reusable workflow checks out
mvt-games at the commit it was itself called at, so the workflow and the
mvt-games commit it builds against can never disagree. There is no second
pin to keep in step.

The workflow finds that commit in the run's identity token (its OIDC
token), whose `job_workflow_sha` claim names the reusable workflow's
commit. The `github` context has no such value: the spike found
`github.job_workflow_sha` empty, and `github.workflow_sha` is the calling
workflow's commit, in the game repo. Asking for the token needs
`id-token: write`, so a game repo's workflows grant it, for CI as well as
deploys.

Locally, every game in `packages/games/` builds against your one mvt-games
checkout, whatever its pin says. The pin is for reproducible CI and
deploys. A game that breaks locally is the early warning that it needs
updating, and you only need to clone the games you're working on.

### 8.3 Bumping the pin

While there are only one or two games, you bump each pin by hand. Once
there are several, Renovate takes over. It follows a git ref in a `uses:`
line, and opens a "bump mvt-games" pull request in each game repo. That
pull request's CI run is the check that the game still works on the newer
mvt-games commit, so it takes the place of a nightly run against
mvt-games' `vnext`. Dependabot could do the same only if mvt-games had tags
to follow, so Renovate is the choice (section 14, question 2).

### 8.4 Keeping games in step with mvt-games

mvt-games' CI can't see proprietary games, so a change there could break one
without anyone noticing. Three things help:

1. Locally it's caught for free: with games present, `npm run lint`,
   `npm test` and `npm run typecheck` in mvt-games cover them.
2. The pin bumps of section 8.3 test each game on the newer mvt-games commit.
3. A narrow contract: a proprietary game depends on the published
   libraries, `@mvtjs/pixi-3d` and `game-kit` only, never `site-kit`. Its
   declared dependencies and the lint rule enforce that.

### 8.5 Scaling to five or more games

Each game's CI checks out two repos, mvt-games and itself, never the other
games. What grows with the number of games is setup time, Actions minutes
and pin bumps. Pin bumps are section 8.3. For the rest, in steps, as each
starts to matter:

1. **Caches** for npm and Playwright, keyed on mvt-games' lockfile. Cheap,
   and probably enough for a long while.
2. **Installing less**: only `game-kit` and what it needs, with the root's
   dev dependencies (`npm ci -w @mvtjs/game-kit ...`), not VitePress,
   Wrangler and the playground. Worth a try, though npm's workspace
   filtering has rough edges.
3. **An mvt-games image**: an mvt-games workflow publishes an image for each `vnext`
   commit to GitHub's container registry, with `node_modules` and the
   browser installed, and a game's CI runs in it, with almost no setup. The
   repo is public, so the image can be.

Private repos spend the account's Actions minutes, which public repos
don't (Pro includes 3,000 a month). With five games: CI on pushes to `main`
and on pull requests only, superseded runs cancelled, and visual tests on
pull requests only if they become the slow part.

### 8.6 The trade-off

A pin fixes everything at once: `game-kit`, the lint rules, the configs and
the workflows. That's simple, and coarse: a game can't keep old `game-kit`
code while taking new lint rules. If that becomes a real need, the next
step is publishing `game-kit` and the configs as versioned packages, at the
cost of each game repo carrying its own toolchain. Not before it hurts.

## 9. Deploying

With GitHub Pro, a private repo can serve GitHub Pages. The site is public,
though the repo isn't, and it appears under the user site's custom domain,
at `yortus.com/<repo>/`. So each game deploys from its own repo, with no
Pages repo of its own, no deploy keys, and nothing shared with another
game's deploy.

Ruled out: one Pages repo that every game pushes to, as `deploy-zz9.yml`
does for the test copy. Its `force_orphan` replaces the whole branch, so
games would wipe each other, and every game repo would need that repo's
deploy key. Do not reopen unless a game can't deploy from its own repo.

### 9.1 Only the test path, until release

Until a game is ready for release, it deploys **only** to an obscure test
path below its repo's path, at `yortus.com/<repo>/<test-path>/`. Nothing is
deployed at `yortus.com/<repo>/` itself, so that address finds nothing. A
repo's Pages site is public whatever the repo's visibility, and its path is
the repo's name, which is easy to guess. The test path keeps the game out
of sight while the repo keeps its real name.

While it's on the test path, every page asks search engines to leave it
out (`noindex`), and nothing links to it: not the sites, not the docs, not
the game's README. The path is set in the game repo's `deploy.yml`. A path
meant to stay obscure is never written in mvt-games, since mvt-games is
public.

Robofleet's first path is `demo/`, at `yortus.com/<repo>/demo/` (section 14,
question 3). It's easy to guess, and that's accepted, since this page may
become the demo for general distribution (section 9.3).

Releasing is a deliberate step of its own. The game's `deploy.yml` gains
`release: true`, and its base path becomes the repo's own path. Each deploy
replaces the repo's whole Pages site, so the release deploy also takes the
test copy down.

The deploy workflow guards against a slip. Unless it's given
`release: true`, it refuses a base path that isn't below the repo's own
path, and it marks every page `noindex`. So a mistake in a game's
`deploy.yml` fails the deploy, rather than publishing the game early.

### 9.2 The deploy workflow

`deploy-proprietary-game.yml` takes the game's id, its pages, and
`release`, which is false unless given. Each page has a base path and a
storage prefix. The pages are a list from the start, written as a JSON
string, since a reusable workflow's inputs can only be strings, numbers and
booleans. The first deploy has one page, and section 9.3 adds more.

For each page, the workflow checks the base path against section 9.1's
guard. It builds the game with `GAME_BASE_URL` and `VITE_STORAGE_PREFIX`,
and runs `check:one-copy-of-utils` on its `dist/`. Unless it's a release,
it marks every page `noindex`, as the zz9 copy does, so `index.html` stays
clean for the release. Then it puts every page into one artifact, and
deploys it with `actions/upload-pages-artifact` and `actions/deploy-pages`.
A game repo's `deploy.yml` calls it at the same pin as its CI, with
`pages: write` and `id-token: write`. It's started by hand, from the
Actions tab.

**Storage.** Every page on yortus.com shares one origin, and so one browser
storage. Each page's keys start with its own prefix, so a test copy never
touches the real game's saves, or another page's, or the sites'.

### 9.3 Later: a frozen demo beside a test page

Soon, Robofleet may want two pages at once. The `demo/` page would be kept,
and frozen, for general distribution. A separate, obscure test page would
carry on with the work on the rest of the game. This isn't built in the
first cut, but the deploy workflow is shaped so it can be added without
changing how a game deploys.

Each deploy replaces the repo's whole Pages site, so every deploy has to
carry every page, the frozen one included. So each page in the list is one
of two kinds:

- **Built:** made from the game repo's commit being deployed, with its own
  base path and storage prefix, as in section 9.2.
- **Frozen:** files kept from an earlier build, and put back in place as
  they are. They're kept as an asset of a GitHub release in the game repo,
  such as `demo-1`. A frozen page is never built again, so a later change
  to the game, or to mvt-games, can't change it.

Freezing a page is a step of its own: the workflow builds the page once
more, and saves its files as the release's asset. Each page keeps its own
storage prefix, so a save from the frozen demo never reaches the newer
game, which might not be able to read it.

A page for general distribution would drop `noindex`, and might gain link
previews. Its entry in `deploy.yml` says so explicitly, so it can't happen
by mistake. The guard in section 9.1 still keeps the repo's own path for
the release.

## 10. Working locally

- **Getting a game:** `npm run proprietary -- clone <repo-url>` clones it
  into `packages/games/<id>/`. The script takes the URL, so no proprietary
  repo's name is written into mvt-games.
- **Worktrees:** a worktree of mvt-games (as under `.claude/worktrees/`) has
  none of the proprietary games, since git ignores them.
  `npm run proprietary -- worktree <id> <branch>` adds a worktree of the
  game's repo inside the mvt-games worktree, at `packages/games/<id>/`, so each
  mvt-games worktree has its own branch of the game. A junction to one shared
  clone would mix branches, so the script doesn't make one.
- **VS Code** finds the nested repo, and shows both in Source Control. The
  TypeScript server finds the game's `tsconfig.json` as it does a
  package's.
- **Agents** read mvt-games' AGENTS.md and skills when working in a game,
  and the game's own AGENTS.md if it has one.

## 11. What stays where, in short

| In the mvt-games repo, public | In a game repo, private |
| --- | --- |
| The libraries, `game-kit`, `site-kit`, the sites | The game's `src/`: data, models, views, its own editor pages |
| `defineGameConfig`, `startGamePage`, the presets, the data files plugin | Its notes, spec, notes board, design proposals, and its editor pages with their helpers |
| ESLint config and rules, Vitest config, the type-check, the checks | `index.html`, and four config files of a few lines each |
| The dev server, the root scripts, `findGameDirs()` | Two workflow files that call mvt-games' |
| The reusable CI and deploy workflows | The pin, in those workflow files |
| AGENTS.md, the skills, the docs for proprietary games | An optional AGENTS.md about this game |

## 12. Moving Robofleet

### 12.1 What is public now

As of 2026-12-06:

- Robofleet's code has never been pushed. The `robofleet` branch has 64
  commits since `vnext`, there is no `origin/robofleet`, and nothing from
  `entries/robofleet/` is on any remote branch.
- Proposal 117 (`proposal.md` and `ideas.md`, about 850 lines of design) is
  on `origin/vnext`, in an older version. It's deleted from `vnext` in a new
  commit (section 14, question 4). That leaves it in history, which is
  accepted: rewriting `vnext` would be the only way to remove it, and GitHub
  may keep cached copies even then.

Until the move is done, the `robofleet` branch must not be pushed or merged.

### 12.2 Splitting the branch

The branch mixes the game with public changes. 42 of its 64 commits touch
files outside the game's folder, and only 5 touch nothing else. The 34
files outside it include the data files plugin, `listen-to-keys`, the swipe
view, `pixi-stage`, the dev server, `audio90`'s synthesiser and
`pixi-3d`'s `ScreenAnchorView`. So the branch is split, not replayed:

1. **The public half** lands on `vnext` as ordinary commits, grouped by
   topic rather than replaying the mixed commits. Most of it is what
   `game-kit` needs anyway. `vnext` has moved on 11 commits, so this is a
   rebase of those changes, not a merge of the branch.
2. **The game's half** is carved out with `git filter-repo`, on a throwaway
   clone of the local repo: keep `packages/sites/arcade/src/entries/robofleet/`
   and `notes/proposals/117-robofleet/`, and rename them to `src/` and
   `notes/proposals/117/`. The result is pushed to the new game repo, with
   the game's history and none of mvt-games'.
3. In the game repo, the game becomes standalone:
   - `notes/` and `spec.md` move up out of `src/`, and the notes board's
     `import.meta.glob` paths and README import follow them;
   - the files only the card wall used go: `start/entry.ts`,
     `start/index.ts`, the top-level `index.ts`, `thumbnail.webp`,
     `share.png`, and `details.ts` unless a how-to-play page is wanted;
   - `index.html`, `src/main.ts`, `vite.config.ts` (with the data files and
     folders from the arcade's config), `tsconfig.json`, `package.json`,
     `README.md` (with the Paradroid credit from `entry.ts`) and the two
     workflows are added;
   - the editor pages' "Play the game" link goes to the game's base;
   - proposal 117 links to the game's folders by their new paths.
4. In the game repo, the game takes its real name, in a
   commit of its own (section 12.3).
5. On `vnext`, Robofleet leaves the arcade: its line in the catalogue
   (`IN_DEVELOPMENT` stays, empty, since a showcase test uses it), the data
   files in the arcade's Vite config, and `canvas-entries.robofleet.png`.
   Proposal 117 (`notes/proposals/117-robofleet/`) is deleted in a new
   commit, with its row in the notes index. Its newer copy lives on in the
   game repo.
6. Once both halves have landed, the local `robofleet` branch and its
   worktree are deleted, so it can't be pushed by mistake.

The game's visual tests have always run under the arcade's v-snap config.
The preset of section 4.3 is the same config, so the images should match.
`test:visual` runs straight after step 3, before the rename or anything
else changes. Saves made under the arcade (dev builds only) don't carry
over: the standalone page keeps its own key.

### 12.3 The new name

Robofleet is a working title. The game takes its real name as it moves. The
name isn't written here, since this note is public and the name is kept
quiet until the game is announced. It's recorded in the game's own notes,
which move to its private repo.

The real name brings an id, which names the game's folder
(`packages/games/<id>/`), its repo, and so its Pages path
(`yortus.com/<repo>/`). It also brings a short form, for places where the
id is too long. One is the prefix of the keys the game and its editor pages
keep in the browser, such as `robofleet:deck-editor`. Another is a name a
reader sees often, such as the editor pages' bar ("Robofleet tools"). The
game's package name is its id, without the `@mvtjs` scope, which is for
mvt-games' own packages.

The rename is a commit of its own, after the game is standalone and its
tests pass unchanged (section 12.2, step 3). So the history shows the move
and the rename apart, and any change to a reference image is plainly the
rename's. It covers:

- **The code:** 39 mentions in 17 files on 2026-12-06. That includes the
  title card's text, the editor pages' titles, the browser storage keys,
  and the names of two shader bits (`robofleetVision` and
  `robofleet-radar-field`).
- **The data files' names** in the game's `vite.config.ts`. They were
  prefixed (`robofleet-first-ship`) only because they shared the arcade's
  config, so they lose the prefix (`first-ship`).
- **The notes:** 21 Markdown files, including the notes board's cards, the
  spec and proposal 117, which is retitled with "(formerly Robofleet)". The
  working title stays only where it's history: git history, and dated
  entries in a log.
- **The title card.** The real name is longer than "ROBOFLEET", so the
  card's layout and the reference images that show it are checked.

A quick search on 2026-12-06 found no other game with the real name. The
originality rules forbid another game's title, so a fuller check is made
before release.

### 12.4 When

Robofleet is being worked on every day, on the `robofleet` branch. The move
needs a quiet point: the branch is frozen, the split is made, and work goes
on in the game repo from then. Stages 1 to 4 (section 15) don't touch the
game, and can land on `vnext` first, while work on the branch goes on.

## 13. Alternatives ruled out

Do not reopen without new information.

- **One private repo for all proprietary games.** Simpler to set up, but
  the games could only move to a newer mvt-games commit together. Each game has its own
  repo, so each evolves on its own (decided 2026-12-06).
- **Publishing `game-kit` to npm now,** with each game repo a normal
  project. Every repo would carry its own toolchain, lockfile and configs,
  and every `game-kit` change would need a release. It may make sense once
  `game-kit` settles (section 8.6).
- **mvt-games as a submodule inside each game repo.** The game repo becomes
  the workspace root, so it has to repeat mvt-games' dev dependencies and
  configs, and npm doesn't nest workspaces well.
- **Game repos as submodules inside the mvt-games repo.** That publishes their
  names and commit pointers, and breaks recursive clones and mvt-games' CI.
- **Proprietary games as npm workspaces of the mvt-games repo** (section 5.1).
- **A Pages repo shared by every game** (section 9).
- **A root `proprietary/` folder for the games.** It was the first plan.
  `packages/games/`, beside the game kit, needs no special location, and
  most of the tooling's existing `packages/` globs cover it already. It
  costs an explicit workspaces list, and the check that keeps it so
  (section 5.1). Decided 2026-12-06.

## 14. Questions, settled

The user settled each of these on 2026-12-06. Do not reopen without new
information.

1. **The first cut of `startGamePage`** (section 4.2): pause on Escape and
   mute on one key. The rest of what the sites offer follows when a game
   wants it. It first loaded the game's save at once too, and that was
   dropped the same day: the game keeps its own saves.
2. **Bumping the pin** (section 8.3): by hand while there are one or two
   games, then Renovate, which follows a git ref, so mvt-games needs no
   tags.
3. **Robofleet's first path** (section 9.1): `demo/`. Soon, the `demo/`
   page may be kept and frozen for general distribution, while a separate,
   obscure test page carries the ongoing work (section 9.3).
4. **Proposal 117's public copy** on `vnext` (section 12.1): deleted in a
   new commit. It stays in history.
5. **Robofleet's editor pages** (section 4.3): they stay with the game,
   helpers included. They aren't general yet, and may never be. Whether any
   moves to `game-kit` is weighed after the move.
6. **Highscores** (section 3.2): they stay in `site-kit`. A standalone game
   is unlikely ever to use the sites' highscore tables.

## 15. Implementation steps

The user's steps are marked **(you)**. Each stage lands on its own, and the
stages before 5 never touch the game.

**Stage 0: a spike, go or no-go.** Done 2026-12-06, and the answer is
**go**. With a stand-in game in `proprietary/`, the location then planned (a few files, never
committed):

1. ~~Check that Vite, TypeScript (with the `@mvtjs/source` condition), ESLint
   and Vitest all resolve mvt-games' packages from a folder that isn't a
   workspace, including Vite's `fs.allow`, and that nothing tries to
   install in it.~~ Done.
2. ~~**(you)** Create a throwaway private repo for the spike.~~ Done.
3. ~~Check that a private repo can call a reusable workflow from the public
   mvt-games repo at a commit, that the workflow can tell which commit, and
   that it can check out both repos.~~ Done.
4. ~~Check that a private repo on Pro deploys to `yortus.com/<repo>/<path>/`
   through `actions/deploy-pages`. **(you)** Set the throwaway repo's Pages
   source to GitHub Actions.~~ Done. **(you)** Delete the repo once the
   spike's findings are in.

What the spike found. The stand-in game, `spike-game`, used Pixi, PixiJS 3D
(in its v-snap config), `@mvtjs/pixi`, and the site kit's `random` and
`shared`, the latter through its `#pixel-glyphs` import mapping:

- **Type-check, build and dev server: they work.** `tsc -p` passes, locally
  and in CI. The build holds one copy of `@mvtjs/utils`, and no source
  maps. The dev server serves the game, and the site kit's source from
  outside the game's folder: Vite's `fs.allow` is the whole mvt-games repo.
- **Tests: they work.** The unit and visual tests pass through a config of
  the game's own, locally and in CI. A reference image made on Windows was
  identical on Ubuntu. Run from the root's config, the `unit` project
  loaded the visual test too (section 6).
- **npm: it leaves the game alone.** It isn't a workspace, and isn't in the
  lockfile, locally and in CI. `npm install` in the game's folder fails
  before it writes anything (section 5.1).
- **Vite's cache** made a `node_modules/` folder in the game's folder
  (section 4.1).
- **ESLint: only the rules for every file reach the game,** as expected:
  `no-null`, `no-em-dash` and `import/no-extraneous-dependencies`, which
  read the game's own `package.json`. With the globs widened, the rest
  reach it too (`no-wall-clock`, `no-module-state`, `no-deep-imports`), and
  the game's own files pass (section 6).
- **The reusable workflow: it works.** A private repo called it from the
  public mvt-games repo at a commit, and it checked out both repos and ran
  the checks. `github.job_workflow_sha` doesn't exist, and the identity
  token gives the commit instead (section 8.2).
- **The deploy: it works.** `yortus.com/<repo>/demo/` served the game,
  marked `noindex`, and it ran in a browser with no errors.
  `yortus.com/<repo>/` itself gave a 404. The base path guard of section
  9.1 accepted the test path.
- **Actions' Node:** `actions/checkout`, `setup-node`, `cache` and
  `upload-artifact` at v4 run on Node 20, which GitHub has deprecated, so
  stage 4 uses their current versions.

**Stage 1: split `game-kit` out of `site-kit`** (section 3). ~~Move the
folders with `git mv`, split `entry-types`, rewrite the imports, update the
dependencies and docs. Check with the type-check, lint and the full test
run. No behaviour change.~~ Done 2026-12-06, on the `game-kit` branch from
`vnext`, with three corrections to section 3.2. A script built on
TypeScript's parser rewrote the imports in 280 files, and split each
`entry-types` import by the names each kit exports. The type-check, lint,
the unit tests (the same 351 files and 3,535 tests as before), the slow
tests, the visual tests (no reference image changed), the site build and
its home page budget, and the docs build all pass. The visual test project
`visual-kit` became `visual-site-kit`, beside the new `visual-game-kit`.

Then, the same day, `game-kit` moved to `packages/games/`, where the
proprietary games go too (section 5). The root's workspaces became a list
of folders, `.gitignore` leaves out every folder in `packages/games/` but
`game-kit`, and the checks gained `tracked-workspaces.test.ts`. A probe
game with the old `packages/*/*` glob made the check fail, naming the
probe's folder, as it should. The ESLint scopes that named site folders
gained `packages/games/*`. The checks all pass again, with one more unit
test.

**Stage 2: standalone support in `game-kit`** (section 4):
~~`defineGameConfig` and the shared core, `startGamePage`, the tsconfig and
v-snap presets, and the data files plugin exported.~~ Done 2026-12-06, on
the `game-kit` branch:

- `createBaseViteConfig` holds what a site and a game both need, and
  `defineSiteConfig` and `defineGameConfig` build on it. `defineGameConfig`
  checks that `GAME_BASE_URL` starts and ends with a slash. That check
  caught Git Bash turning `/x-repo/demo/` into a Windows path, which a
  Windows shell avoids with `MSYS_NO_PATHCONV=1`. Linux CI doesn't convert
  paths.
- The data files plugin came over from the `robofleet` branch, ahead of
  stage 5, into `game-kit`, and `defineSiteConfig` gained its options too.
  Stage 5's public half has one file less.
- `startGamePage` runs the game, with a `GamePageModel` (paused, muted) and
  a `GamePageView` (the overlay, the muted note, Escape and M). Its view is
  refreshed once as it's made, which a unit test found: until the first
  frame, the overlay showed. Its CSS keeps an element hidden with the
  `hidden` attribute hidden, which a `display` of its own would override.
  Two unit tests cover pausing, with a game's own Escape left to it, and
  the remembered mute. Two visual tests pose the view. A first cut also
  saved and loaded the game, with three more tests, and was changed before
  it was committed: the game keeps its own saves (section 4.2).
- `MAX_STEP_MS` moved to `game-kit`'s runner, and the site page imports
  it.
- A stand-in game in `packages/games/spike-game/`, ignored by git, built on
  all of it: `tsc -p` with the tsconfig preset, its unit and visual tests
  with the v-snap preset (the spike's reference image matched), a build at
  `/spike-game/` and at a deploy's `/x-repo/demo/`, the dev server with
  Vite's cache in mvt-games' `node_modules/.vite/spike-game/`, and a data
  file saved. In a browser, it played, paused on Escape, and remembered
  that M turned the sound off, with no errors.

**Stage 3: mvt-games finds proprietary games** (section 6): ~~`findGameDirs()`,
the Vitest and type-check changes, the dev server, the root scripts, the
`proprietary` script (section 10), and a docs page and AGENTS.md section on
proprietary games. ESLint, the `.gitignore` lines and the workspaces list
were done in stage 1.~~ Done 2026-12-06, on the `game-kit` branch:

- `findGameDirs()` is in `game-kit`'s scripts, exported from
  `@mvtjs/game-kit/vite`. A game is a folder in `packages/games/` with a
  `vite.config.ts`, so a folder left behind by a removed worktree isn't
  one. `findGameDir(id)` serves the scripts that take an id, and names the
  games there are when the id matches none.
- The scripts behind the root's commands are in `game-kit`'s scripts too:
  `typecheck-games.ts` (`npm run typecheck` is `tsc -b`, then this, and
  `build:sites` calls it), `build-game.ts`, `serve-game.ts` and
  `proprietary.ts`. `build:game` type-checks the game and runs the copy
  check on its `dist/` as well as building it, so a deploy needs one
  command. `dev:game` takes `--https` and `--port`.
- `check:one-copy-of-utils` takes a folder, resolved from where npm was run
  (`INIT_CWD`), since npm runs the script in the checks' folder.
- The root Vitest config adds a `vsnap()` project for each game,
  `visual-<id>-*`, so the `unit` project no longer loads a game's visual
  tests, and the stand-in's own Vitest config went.
- The dev server mounts each game at `/<id>/`, beside the sites.
- `proprietary clone` checks that `.gitignore` leaves the folder out before
  it clones. `proprietary worktree` finds the main checkout through git's
  common directory, and makes the branch if neither the clone nor its
  remote has it. Deleting the mvt-games worktree leaves the game's clone
  a stale worktree entry, which `git worktree prune` clears, as the docs
  page says.
- The docs page is `working-in-this-repo/proprietary-games.md`, in the
  sidebar, and AGENTS.md has a section, its commands and a link.

All of it was checked with the stand-in game:

- `npm run typecheck` passes, and a type error in the game fails it.
- The unit tests pass: 354 files, with the game's one. So do lint, the
  docs build and every visual test, and the game's image is identical.
- `build:game` builds at the default base and at `/x-repo/demo/`, and
  names the games there are when given a bad id. The copy check works on a
  folder and on the sites' `dist/`.
- Through `npm run dev`, the game played at `/spike-game/` in a headless
  browser, and paused on Escape, with no errors. `dev:game` serves it over
  HTTP and HTTPS.
- Every `proprietary` command and refusal works, tried in a throwaway repo
  laid out as mvt-games is.
- With no game present, the type-check and the test run still work.

Two problems turned up that predate this stage. No tsconfig covers the
kits' `scripts/` folders, so the type-check never sees them, and the new
scripts were checked once, by hand. And `run-dev-server.ts` has a type
error from VitePress's older Vite types.

**Stage 4: the reusable workflows** (sections 8 and 9), ~~written from the
stage 0 spike's (on the throwaway `spike/proprietary-ci` branch until
then). The deploy workflow takes a list of pages from the start. Frozen
pages come later (section 9.3).~~ Done 2026-12-06, on the `game-kit`
branch, and run on GitHub from the game's own repo:

- `proprietary-game-ci.yml` and `deploy-proprietary-game.yml` read the pin
  from the identity token, as the spike did. They take the repo to check
  out from the token's `job_workflow_ref`, rather than naming
  `yortus/mvt-games`, so a fork's workflows check out the fork. They use
  the Actions' current majors: `checkout` and `setup-node` v7, `cache` v6,
  `upload-artifact` v7, `upload-pages-artifact` and `deploy-pages` v5.
- CI runs lint, `tsc -p` and `vitest run packages/games/<id>/`, which runs
  the game's unit, slow and visual tests. It keeps a failed visual test's
  images as an artifact. The deploy runs lint and the unit tests, since CI
  runs the visual tests.
- The pages' logic is TypeScript in `game-kit`'s scripts, not shell in the
  workflow, so it's unit-tested and runs locally: `parse-game-pages.ts`
  holds section 9.1's guard, and `build-game-pages.ts` builds each page
  with `build-game.ts`, marks it `noindex`, and lays the pages out as the
  Pages site. A page's `path` is below the repo's own (`demo/`), rather
  than a full base path, so a path can't name another repo's. `""` is the
  repo's own path, which needs `release: true`. A page below it needs a
  storage prefix of its own, and two pages can't share one. Only a
  released game's own page is left without `noindex`.
- The caller sets the deploy's concurrency, since a group named in both
  workflows would wait on itself.
- The docs page gained "Checking and Deploying a Game", with both caller
  files, and AGENTS.md a line.

Checked: the guard's unit test (5 tests), `build-game-pages.ts` on a probe
game (two test pages, each with its own base and prefix, both `noindex`; a
release with the repo's own page listed and a test page not; the
refusals), and the CI's commands on the probe game. Both files parse as
YAML. actionlint wasn't available.

Then they ran for real. The user created the game's private repo, with its
Pages source set to GitHub Actions, and pushed `game-kit` to the public
repo. A probe game, pinned to the stage 4 commit, went to the game repo's
`main`. Its Pages environment allows deploys from `main` only.

- CI passed in under 2 minutes. The token gave the pinned commit, and the
  probe's lint, type-check, unit test and visual test passed. The reference
  image made on Windows was identical on Ubuntu. Neither run had an
  annotation, so no Action is on a deprecated Node.
- The deploy, started by hand, passed. `yortus.com/<repo>/probe/` served
  the probe, marked `noindex`, and `yortus.com/<repo>/` gave a 404. In a
  headless browser it ran with no errors, and M kept the mute under the
  page's own prefix, as `<prefix><id>:muted`.

The probe stays on the game repo's `main`, and at `probe/` on its Pages,
until stage 5 replaces the one and stage 6 the other. The
`spike/proprietary-ci` branch was deleted, locally and on the public repo.

**Stage 5: move Robofleet** (section 12):

1. ~~Land the branch's public half on `vnext`.~~ Made 2026-12-06, on a
   branch off `vnext`, for the user to commit by topic. One temporary commit
   held the public files' changes on top of the branch's base, and a
   cherry-pick of it carried the edits to files that stage 1 moved into
   `game-kit` along with them. Robofleet's own lines stayed out: its
   catalogue line, its data files in the arcade's config, its reference
   image, and the arcade's `@mvtjs/html` dependency, which only its editor
   pages used. `IN_DEVELOPMENT` landed, empty. The data files plugin had
   come over in stage 2 already. Two READMEs that named Robofleet as an
   example name a generic one now.
2. ~~**(you)** Pick a quiet point, and stop committing to `robofleet`.~~
   Frozen 2026-12-06.
3. ~~**(you)** Create the private repo, named for the game's real id, empty: no
   README, licence or gitignore.~~ Created 2026-12-06, before stage 4's
   test, which left a probe commit on its `main`.
4. ~~Carve out the game's history with `git filter-repo`, and push it. The
   push replaces the probe's commit, with `--force`.~~ Done 2026-12-06: 62
   commits, from 117's first draft, whose trees match the branch's exactly.
   `git filter-repo` came from pip.
5. ~~Make it standalone in its repo (section 12.2, step 3), and check that
   lint, the type-check, the unit tests and `test:visual` pass in mvt-games.~~
   Done 2026-12-06, in a clone at `packages/games/<id>/`, and committed by
   the user. Beyond section 12.2's list:
   - Its imports of `site-kit` became `game-kit`'s, since everything it
     used had moved there.
   - The long text in `details.ts`, its description and how to play,
     moved into its README, rather than being lost.
   - Its session keeps the game's save itself, with `createLocalStore`,
     since a standalone page never calls `saveGame` or `loadGame`
     (section 4.2). It loads the save as it starts, which takes the place
     of the arcade's offer to resume.
   - The editor pages' addresses in the notes became the game's own.
   - Its workflows pin the public half's commit, once `vnext` had it.
   - Six of its notes linked to 117 by climbing out of the game's folder.
     In an mvt-games checkout, the climb could land on an old copy of 117,
     so the links looked fine. They point at the game's own copy now.

   Checked: `tsc -p`, lint, and all 54 test files, whose 13 reference
   images were identical under the game kit's preset. The build has one
   copy of `@mvtjs/utils`. In a headless browser, the game played, paused
   on Escape, and its notes board loaded, with no errors. An editor page's
   save went through the dev server. With the game cloned in, mvt-games'
   type-check, lint and unit tests pass, and cover it.
6. ~~Give it its real name, in a commit of its own (section 12.3), and
   check the title card and any reference image that changes.~~ Done
   2026-12-06, by the game's notes card 156. The short form names the
   browser storage keys and the editor pages' bar, and the full name the
   titles, the title card and the prose. The data files lost their prefix.
   The notes kept the working title only in dated entries. No reference
   image changed, since none shows the title card. In a browser, the longer
   title fits the card. The game's lint, type-check and tests pass.
7. ~~Remove Robofleet from the arcade on `vnext`, and delete proposal 117
   there in a new commit.~~ Made 2026-12-06, with step 1's changes, for
   the user to commit on its own. Robofleet was never in `vnext`'s arcade,
   since its listing stayed out of the public half, so this is 117's folder
   and its row in the notes index. 118 no longer links to it.
8. ~~**(you)** Clone the game into `packages/games/<id>/` in your main
   checkout, and work there from now on.~~ Done 2026-12-06.
9. ~~Delete the local `robofleet` branch and its worktree.~~ Done
   2026-12-06, with the `game-kit` branch and its worktree.

**Stage 6: deploy the game to `demo/`** (section 9.1). Releasing it at
its repo's own path is a later step, once it's ready:

1. ~~**(you)** In the game repo's settings, set Pages' source to GitHub
   Actions.~~ Done 2026-12-06.
2. ~~**(you)** Run the deploy workflow from the Actions tab, then play the
   game at `yortus.com/<repo>/demo/`. Check that `yortus.com/<repo>/`
   itself finds nothing.~~ Done 2026-12-06: the game deployed and plays.

Stages 7 and 8 moved to
[task 119](../tasks/backlog/119-proprietary-games-follow-ons.md) as 118 was
archived.

**Stage 7, when wanted:** a frozen `demo/` beside an obscure test page
(section 9.3). Frozen pages in the deploy workflow, a way to freeze one,
and the test page's path, set in the game repo.

**Stage 8, when needed:** pin bumps by Renovate, once there are several
games (**(you)** install the Renovate app on the game repos), and the CI
scaling steps of section 8.5.
