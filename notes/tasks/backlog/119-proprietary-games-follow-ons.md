# Proprietary Games: Follow-Ons

| Field    | Value      |
| -------- | ---------- |
| Priority | low        |
| Created  | 2026-12-06 |
| Updated  | 2026-12-06 |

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

- A standalone game can't bring its own pause menu and sound controls.
  `startGamePage` always draws its own overlay on Escape, and its own mute
  on M, which may not suit a game's look. It needs an option to leave
  pausing and the sound's controls to the game, with a way for the game to
  pause the host and set the volumes. Found in the first game's playtest,
  2026-12-06.

- No `tsconfig.json` covers the kits' `scripts/` folders. The game kit's
  and the site kit's include only `src` and `vsnap.config.ts`, so
  `npm run typecheck` never checks `defineGameConfig`, `defineSiteConfig`,
  the dev server or the texture scripts' runner.
- `run-dev-server.ts` had a type error when checked by hand, from
  VitePress's older copy of Vite. It shows up once the item above is done.

## Acceptance Criteria

- [ ] A frozen page deploys beside a built one, and a later deploy leaves
      it unchanged
- [ ] Renovate opens a pull request that bumps a game's pin
- [ ] `npm run typecheck` covers the kits' `scripts/`, and passes

## Progress Log

### 2026-12-06

- Created from 118's stages 7 and 8 as 118 was archived, with the two
  loose ends its last session noted.
