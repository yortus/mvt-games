# Proprietary Games

> Some games built on this repo's libraries aren't open source. Each one
> keeps its code in a private repo of its own, with no licence, and you
> clone it into `packages/games/<id>/`. There, this repo's tools find it
> as they find a site: the type-check, the tests, lint and the dev server
> all work on it, and its own repo holds only the game.

**Related:** [Project Structure](project-structure.md) ·
[The Game Kit](https://github.com/yortus/mvt-games/blob/main/packages/games/game-kit/README.md) ·
[Code Style](code-style.md)

---

## Why a Game Lives in Two Repos

Everything in this repo is open, under the MIT licence: the libraries, the
sites and their entries, the tools. That suits a game made to teach MVT,
but not one you mean to keep for yourself, or sell. Its source, its notes
and its history should stay private, and nobody should be licensed to
reuse it.

So a proprietary game has a private repo of its own, with no LICENSE file.
Its `package.json` says `"private": true` and `"license": "UNLICENSED"`,
and its README holds the copyright line. Everything a game shares with the
others stays here, in the open: the game kit, the lint rules, the test
setup, the scripts and the build config. That keeps the game's repo small.
It holds the game's code, its notes, and a few config files of a few lines
each, which
[the game kit's README](https://github.com/yortus/mvt-games/blob/main/packages/games/game-kit/README.md#a-standalone-game)
shows.

Each game has a repo of its own, rather than all of them sharing one, so
each can move at its own pace. One game can stay on an older commit of
this repo while you change the game kit for another.

The deployed game is still JavaScript that anyone can download, though
minified, and with no source maps. What stays private is the source.

## Where a Game Lives

You clone a game into `packages/games/<id>/`, beside the game kit, where
`<id>` is the game's id and its repo's name. This repo's `.gitignore`
leaves out every folder in `packages/games/` but the game kit's, so git
never sees the game, and you can't commit it here by mistake. The game's
folder is a repo of its own, which VS Code shows beside this one in
Source Control.

A game isn't an npm workspace. When its code imports `@mvtjs/game-kit` or
`pixi.js`, Node, Vite and TypeScript find the package by walking up to this
repo's `node_modules`. So nothing needs installing in the game's folder,
and this repo's lockfile never names the game. The game's `package.json`
lists what it imports, so lint can check its imports, but npm never
installs from it.

That has one cost. A game can only use packages that this repo installs.
A game that needs a new library adds it to the game kit, or to this
repo's root `package.json`. The names of the packages a game uses aren't
secret, so that's fine.

## Getting a Game

`npm run proprietary -- clone <repo-url>` clones the game's repo into
`packages/games/<id>/`, naming the folder for the repo. It checks first
that this repo's `.gitignore` leaves the folder out.

A worktree of this repo, such as an agent's in `.claude/worktrees/`, has
none of the games, since git ignores them. From inside the worktree,
`npm run proprietary -- worktree <id> <branch>` adds a worktree of the
game's repo there, from its clone in your main checkout. So each worktree
of this repo has a branch of the game of its own. The branch is an
existing one, or a new one from the clone's current commit. When you
delete this repo's worktree, run `git worktree prune` in the game's main
clone, so it forgets the worktree it had there.

## Working on a Game

The commands you use for the sites work on the games too, from the repo's
root:

| Command | What it does with the games |
| --- | --- |
| `npm run dev` | Serves each game at `/<id>/` beside the sites, with its editor pages, if it has any, at `/<id>/src/tools/<tool>/`. No site links to a game |
| `npm run dev:game -- <id>` | Serves one game on its own Vite dev server. `--https` serves it over HTTPS, so a phone on the network gets sound |
| `npm run typecheck` | Type-checks this repo (`tsc -b`), then each game with its own `tsconfig.json`. `npm run build` runs it |
| `npm run test:unit` | Runs the games' unit tests with everything else's |
| `npm run test:visual` | Runs each game's visual tests, in a project of its own, `visual-<id>-canvas` or `visual-<id>-html` |
| `npm run lint` | Lints the games with the same rules as the sites |
| `npm run build:game -- <id>` | Type-checks the game, builds it into its own `dist/`, and checks that the build holds one copy of `@mvtjs/utils` |

A game is built for `/<id>/`, the path the dev server serves it at. A
deploy sets `GAME_BASE_URL` to build it for the path it will be served at,
such as `/<repo>/demo/`.

This repo's own CI never sees a proprietary game, since it never clones
one. So a change to the game kit can break a game without this repo's
checks noticing. Before you push a change to the game kit, run the checks
with your games cloned.

## Checking and Deploying a Game

A game's repo runs its checks and its deploys with two reusable workflows
from this repo, so every step is here, in public, and the game's repo
holds two short files that call them. Each run belongs to the game's repo,
so its logs stay private.

Its CI workflow calls `proprietary-game-ci.yml`. That checks out this repo,
then the game inside it at `packages/games/<id>/`, and runs lint, the
type-check, and the game's tests, its visual tests included:

```yaml
# .github/workflows/ci.yml, in the game's repo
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

The commit in the `uses:` line is the game's one pin. The workflow checks
out this repo at the commit it was called at, so the game builds against
the same commit as the workflow that checks it. It finds that commit in
the run's identity token, which is why the game's workflows grant
`id-token: write`. You change the commit to move the game onto a newer
version of this repo. Locally, a game always builds against your own
checkout.

Its deploy workflow calls `deploy-proprietary-game.yml`, at the same
commit, and you start it by hand, from the game repo's Actions tab. It
deploys to the game repo's own GitHub Pages site, at
`yortus.com/<repo>/`, so the repo's Pages source must be GitHub Actions
(in its settings, under Pages):

```yaml
# .github/workflows/deploy.yml, in the game's repo
name: Deploy
on:
    workflow_dispatch:
concurrency:
    group: pages
    cancel-in-progress: false
permissions:
    contents: read
    pages: write
    id-token: write
jobs:
    deploy:
        uses: yortus/mvt-games/.github/workflows/deploy-proprietary-game.yml@<commit>
        with:
            id: <id>
            pages: '[{ "path": "demo/", "storagePrefix": "<id>-demo:" }]'
```

`pages` lists the pages to build, as JSON. Each one has a path below the
repo's own, ending in a slash, and a storage prefix. Every page on
yortus.com shares the visitor's browser storage, so each page's keys start
with its own prefix. That way a test page never touches another page's
saves, or the released game's.

Anyone can guess `yortus.com/<repo>/` from the repo's name. So until a
game is released, it deploys only below that path, and nothing is served
at the path itself. Every page asks search engines to leave it out
(`noindex`), and nothing links to it. The deploy refuses a page at the
repo's own path unless the caller passes `release: true`. It also refuses a
page below it without a storage prefix of its own. So a slip in the
game's `deploy.yml` fails the deploy, rather than publishing the game
early. Each deploy replaces the whole Pages site, so a release takes the
test pages down, unless it lists them too.

Locally, `build-game-pages.ts` in the game kit's scripts builds the same
pages that a deploy does, into a folder, with the same checks. The
comment at its top shows how to run it.

## Keeping a Game Private

A game's own repo keeps its code private, but its name and its plans can
still leak through this repo, which is public. Until a game is announced,
don't write its name in anything you commit here: code, notes, docs or
commit messages. That's why the `proprietary` script takes a URL, rather
than reading a list of games kept in this repo.

The rules in this repo's [AGENTS.md](https://github.com/yortus/mvt-games/blob/main/AGENTS.md) and its
skills apply to a game too, and an agent working in a game's folder reads
them. A game may add an AGENTS.md of its own, about that game alone.
