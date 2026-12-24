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
each can move at its own pace. A game can even stay on an older commit of
this repo while you change the game kit for another, as
[Pinning a Game](#pinning-a-game) explains.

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

You can also work from the game's own folder, as you would in any package.
A game's `package.json` holds scripts for that, which
[the game kit's README](https://github.com/yortus/mvt-games/blob/main/packages/games/game-kit/README.md#a-standalone-game)
lists. Each one runs this repo's own tool on that game alone, so you still
don't install anything in the game's folder.

| Command, in the game's folder | What it does |
| --- | --- |
| `npm run dev` | Serves the game alone, as `npm run dev:game -- <id>` does |
| `npm run build` | Type-checks the game and builds it, as `npm run build:game -- <id>` does |
| `npm run typecheck`, `npm run lint`, `npm run lint:fix` | Type-checks the game, or lints it |
| `npm test`, `npm run test:unit`, `npm run test:visual`, `npm run test:visual:update` | Runs the game's tests: all of them, the unit tests alone, or the visual tests alone. After `--`, name test files as paths from the game's folder to run those alone |
| `npm run check` | Runs what the game's CI runs: lint, the type-check and all the tests. Run it before you push |
| `npm run deploy` | Starts the game's deploy on GitHub, and follows it to its end |

This repo's own CI never sees a proprietary game, since it never clones
one. So a change to the game kit can break a game without this repo's
checks noticing. Before you push a change to the game kit, run the checks
with your games cloned.

## Instructions for Agents, and a Playbook

A game can hold instructions for coding agents, in an `AGENTS.md` of its own.
Claude Code reads a file named `CLAUDE.md`, so put one beside it that holds
the single line `@AGENTS.md`. An agent working from this repo's root loads
them once it reads or edits one of the game's files. Searching the game's
folder isn't enough, which is why this repo's own `AGENTS.md` says to read
the game's first.

A game can also keep a *playbook*, in `playbook/`. It's a page for each kind
of work, such as levels or sounds, with what the game's playtests have taught
about it, and what to check before the work is done. Start with a
`playbook/README.md` that lists the pages, and link each one from the game's
`AGENTS.md`.

The `/retro` skill keeps the playbook up to date. It reads what you've typed
to Claude Code about the game since the last retro, and proposes changes for
you to approve. It finds your messages in the transcripts that Claude Code
saves on your computer, so it covers sessions you've archived too. Claude Code
deletes a transcript after 30 days, unless you set `cleanupPeriodDays` in your
own `~/.claude/settings.json` to keep them for longer.

You don't have to remember to run it. A hook in `.claude/settings.json` counts
your messages about each game that has a playbook. Once there are 50 since its
last retro, Claude ends a reply with a reminder, at most once a day. When each
game was last covered is kept in `~/.claude/retros.json`, on each computer,
since each has transcripts of its own.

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
        uses: yortus/mvt-games/.github/workflows/proprietary-game-ci.yml@main
        with:
            id: <id>
```

The `@main` at the end of the `uses:` line says which version of this repo
the game builds against. The workflow checks out this repo at the commit it
was called at, so the game builds against the same commit as the workflow
that checks it. It finds that commit in the run's identity token, which is
why the game's workflows grant `id-token: write`. With `@main`, that's
whatever `main` holds when the run starts.

Locally, a game builds against your own checkout instead, so the two can
differ. Say you add something to the game kit and use it in the game. The
game passes on your machine. But if you push the game before you push the
kit's change to `main`, CI fails, since `main` doesn't have that change
yet. So push this repo first. The game's `typecheck`, `build`, `test` and
`check` scripts end with a warning when your checkout has commits that
`main` on GitHub lacks, in what a game builds on. Commits that change only
the sites or the notes don't count.

Its deploy workflow calls `deploy-proprietary-game.yml` the same way, so it
builds against the same version of this repo. You start it by hand, either with `npm run deploy` in the game's
folder, or from the game repo's Actions tab. A deploy builds the game
repo's default branch as GitHub has it. So `npm run deploy` first checks
that GitHub has the commit you have, and stops if it doesn't. It needs
GitHub's CLI, `gh`. The workflow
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
        uses: yortus/mvt-games/.github/workflows/deploy-proprietary-game.yml@main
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

## Pinning a Game

Following `main` means that a change you push here reaches the game's next
CI run and its next deploy, whether you've tried it with the game or not.
With one game, that's what you want, since you'd see the change anyway.
Once it starts to matter, pin the game instead. That might be once the
game is released, or once there are several games and you change the kit
for one of them. A pin is a commit, in place of `main`, in both `uses:`
lines. The game builds against that commit until you move it, so a change
here reaches the game only when you choose.

To pin the game to your checkout's commit, run
`node ../game-kit/scripts/game.ts pin` in the game's folder. You can add it
to the game's `package.json` as `"pin"`, and run it again to move the pin.
It refuses a commit that isn't on GitHub yet, since the game's workflows
couldn't find it there. So push this repo first, then pin the game, then
commit and push the game. With a pin, the scripts' warning counts the
commits your checkout has that the pin lacks. A run that fails in CI also
says how many commits the pin is behind this repo's `main`. To follow
`main` again, write `main` back in place of the commit.

## Keeping a Game Private

A game's own repo keeps its code private, but its name and its plans can
still leak through this repo, which is public. Until a game is announced,
don't write its name in anything you commit here: code, notes, docs or
commit messages. That's why the `proprietary` script takes a URL, rather
than reading a list of games kept in this repo.

The rules in this repo's [AGENTS.md](https://github.com/yortus/mvt-games/blob/main/AGENTS.md) and its
skills apply to a game too, and an agent working in a game's folder reads
them. A game may add an AGENTS.md of its own, about that game alone.
