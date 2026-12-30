# Proprietary Games: Follow-Ons

| Field    | Value      |
| -------- | ---------- |
| Priority | low        |
| Created  | 2026-12-06 |
| Updated  | 2026-12-11 |

## Description

Proposal [118](../../archive/118-proprietary-games.md) moved proprietary
games into private repos of their own, cloned into `packages/games/<id>/`
beside the game kit. It was archived on 2026-12-06, with its first six
stages done and the first game deployed to its test path, `demo/`. This
task holds its last two stages, which wait until they're needed, and two
loose ends found along the way. Each item can be done on its own.

### Stage 7: a frozen demo beside a test page

118 section 9.3 has the design. The `demo/` page is kept, frozen, for
general distribution, and a separate, obscure test page carries on with
the rest of the game. Each deploy replaces the game repo's whole Pages
site, so every deploy carries every page. A built page comes from the
commit being deployed. A frozen page is files kept from an earlier build,
as an asset of a GitHub release in the game repo, such as `demo-1`, and
each deploy puts them back as they are.

- Frozen pages in `deploy-proprietary-game.yml`, beside the built ones.
- A way to freeze a page: the workflow builds it once more and saves its
  files as the release's asset.
- The test page's path, set in the game repo, so it never appears here.
- Each page keeps its own storage prefix, so a save from the frozen demo
  never reaches the newer game.
- A page for general distribution drops `noindex`, and may gain link
  previews, only when its entry in the game's `deploy.yml` says so.

Start it when the game's owner wants a demo that stops changing.

### Stage 8: more games

118 sections 8.3 and 8.5. Worth doing once there are several games:

- Pin bumps by Renovate, in place of bumping each game's pin by hand. The
  owner installs the Renovate app on the game repos.
- The CI scaling steps, in order, as each starts to matter: caches for npm
  and Playwright keyed on mvt-games' lockfile, then installing only the
  game kit and what it needs, then an mvt-games image with `node_modules`
  and the browser installed.
- With five games, CI on pushes to `main` and on pull requests only, with
  superseded runs cancelled, to save the private repos' Actions minutes.

### Loose ends

- No `tsconfig.json` covers the kits' `scripts/` folders. The game kit's
  and the site kit's include only `src` and `vsnap.config.ts`, so
  `npm run typecheck` never checks `defineGameConfig`, `defineSiteConfig`,
  the dev server or the texture scripts' runner.
- `run-dev-server.ts` had a type error when checked by hand, from
  VitePress's older copy of Vite. It shows up once the item above is done.
- Each game's visual tests need to move to v-snap 0.9's API
  ([121](../../archive/121-v-snap-canvas-only.md)), which is now on `main`.
  Until they do, a game that follows `@main` fails its CI. In each game,
  `canvasTest` becomes `pixiTest`, from `v-snap/pixi`, or `threeTest`, from
  `v-snap/three`, without its `kind` option. Its HTML tests, if it has any,
  go. Its `vsnap.config.ts` can stay as it is if all it does is export the
  game kit's. Its reference images shouldn't change.

## Acceptance Criteria

- [ ] A frozen page deploys beside a built one, and a later deploy leaves
      it unchanged
- [ ] Renovate opens a pull request that bumps a game's pin
- [ ] `npm run typecheck` covers the kits' `scripts/`, and passes
- [ ] Each game's visual tests use `pixiTest` and `threeTest`, and pass

## Progress Log

### 2026-12-06

- Created from 118's stages 7 and 8 as 118 was archived, with the two
  loose ends its last session noted.

### 2026-12-08

- Done: the loose end from the first game's playtest, that a standalone
  game couldn't bring its own pause menu and sound controls. The first cut
  kept pausing and the sound's settings in the kit's page, with the game
  passing only a view. The user asked for the opposite shape, so the kit
  decides as little as it can: `startGamePage` now only runs the game (the
  entry host, the page's sound and the loop), and returns a `GamePage`
  that the game's `main.ts` builds the rest of its page on. The game's
  starter is unchanged, so it still runs as an entry on a site.
- The kit's plain settings and pause menu are a part that a game may use,
  in `src/game-page/plain/`, with an import path of their own, so a game
  that builds its own doesn't load them. They gained a pause button, for
  touch screens, and a volume each for the music and the sound effects.
- The sites' floating Perfmon panel moved from the site kit into the game
  kit (`src/perfmon/`), with the layout it needs in a stylesheet of its
  own. A game adds it to its own page, and the page measures its frames
  while `isMeasured` is on.
- `listenToKeys` no longer starts a hold from the repeats of a key that
  was pressed while a dialog was open. A key that closed a pause menu, and
  was still down a moment later, reached the game as a new press.
