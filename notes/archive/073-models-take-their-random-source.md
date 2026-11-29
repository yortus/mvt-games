# Models Take Their Random Source

| Field    | Value      |
| -------- | ---------- |
| Priority | medium     |
| Created  | 2026-10-15 |
| Updated  | 2026-11-29 |

## Description

A model must not reach for the global random source: it takes one as an
option, or a seed to make one, as the falling sand demo and Neon Monsoon
already do. This is the Dependency Inversion principle applied to random
numbers ([070](./070-principles-docs.md)'s DIP page,
"Time is a dependency too"). With a seeded source, recorded input and the
same time steps, a game replays exactly, and a test can fix the dice.

Found while drafting the DIP page. Model files that still call
`Math.random()`, as of 2026-11-29 (no model reads a clock):

- In `packages/sites/arcade/src/entries/`:
  - `astrovoid/models/debris-model.ts` (10 calls)
  - `astrovoid/models/game-model.ts` (6)
  - `burrow-bust/models/enemy-model.ts` (1, the patrol switch timer)
  - `deep-dive/models/game-model.ts` (2)
  - `dojo-duel/models/ai-model.ts` (7)
  - `galaxy-raiders/models/game-model.ts` (2)
  - `galaxy-raiders/models/enemy-model.ts` (1)
  - `garden-snake/models/game-model.ts` (2)
- In `packages/sites/demos/src/entries/`:
  - `double-pendulum/models/demo-model.ts` (2)
  - `fireworks/models/demo-model.ts` (7)
- In the playground, `examples/score-counter/models/frenzy-model.ts` (4).
  The book's `seeded-boards` example uses `Math.random` on purpose, to
  show a board that isn't seeded.

Three more fall back to it:
- `kwazy-cactii/models/board-model.ts` takes an optional `random` but
  defaults to `Math.random`, and its game model passes none.
- The demos' `boids/models/flock-model.ts` and
  `penrose-tiling/models/tiling-model.ts` take an optional `seed`, but
  default to a random one.

Since this task was written, Coral and Fractal Forest moved to the shared
source, and so did Chicane, Fenceline, Neon Monsoon, the falling sand, the
fruit machine and every puzzle. A `start/load.ts` may still pick a seed
with `Math.random`, as Coral's does, because the entry's start is where a
fresh game is meant to differ. That isn't a model reaching for it.

For each game, the top-level game model takes an optional `seed` (as Neon
Monsoon's does), or a seeded source made in `start/load.ts` (as Coral's
does), and passes one seeded source to the child models that need it. Child models take `random: () => number` as a required option,
with no `Math.random` default. The seeded source to use is `createRandom`,
from `@mvtjs/site-kit/random` (xorshift32, with `next`, `between`,
`nextIndex` and a `state` that can be saved), which replaced the entries'
seven copies on 2026-11-13. Boids and the Penrose tiling still keep their own
Mulberry32 inline; moving them changes their layouts and thumbnails.

Find them again by searching model files for `Math.random`. A lint rule
could keep them out: `@mvtjs/no-wall-clock` already reports timers and clock
reads (`Date.now()`, `performance.now()`) in model files, which is why none
are left; `Math.random()` could join it, or get a sibling rule.

## Acceptance Criteria

- [x] No model calls `Math.random()`
- [x] Each game's top-level model takes an optional seed or a seeded source, and passes one seeded source to its children
- [x] Child models take `random` as a required option, with no default
- [x] Where a shared seeded random source lives is decided
- [x] A lint rule keeps `Math.random()` out of models, or the reason not to is recorded
- [x] `npm run lint`, `npm run build` and `npm test` pass

## Progress Log

- 2026-10-15: Created while drafting the DIP principle page, in place of a
  note on the page that some games don't yet comply.
- 2026-10-21: Renumbered 073 (was 071) on reaching `vnext`, where 069 was
  taken.
- 2026-11-13: The shared source lives in the site kit, as
  `@mvtjs/site-kit/random`. Fenceline, Neon Monsoon, the falling sand, the
  fruit machine, Minotaur, Rosette and Sudoku's generator now import it.
- 2026-11-29: Counted again in a clean-up of the notes. Coral and Fractal
  Forest are done, and Chicane takes the shared source too. The list now
  gives the demos' new paths, adds the Penrose tiling's seed fallback and
  the playground's score counter example, and leaves out the `start/load.ts`
  files that only pick a seed.
- 2026-11-29: Done.
  - **Top-level models.** Astrovoid, Burrow Bust, Deep Dive, Dojo Duel,
    Galaxy Raiders, Garden Snake and Kwazy Cactii's game models, and the
    double pendulum's and the fireworks' demo models, each take an optional
    `random: Random`. Absent, it's `createRandom({ seed: 1 })`, so a test
    repeats without passing one. Each `start/load.ts` passes a source with
    a new seed each visit, as Coral's does.
  - **Child models** take `random: Random` as a required option: Astrovoid's
    debris, Burrow Bust's and Galaxy Raiders' enemies, Dojo Duel's AI, and
    Kwazy Cactii's board, which no longer falls back to `Math.random`.
    They take a `Random`, not the `() => number` this task first asked
    for, since every model that moved to `createRandom` takes one.
  - **Boids and the Penrose tiling** keep their own Mulberry32, so a given
    seed lays out as it did. Their `seed` now defaults to 1, and their
    starts pick a new one with `Math.random()`, which keeps the thumbnails
    as they are.
  - **The playground's score counter** takes `random: () => number`, since
    a playground project can't import the site kit. Its `main.ts` passes
    `Math.random`, so the example plays as before.
  - **Lint.** `@mvtjs/no-global-random` reports `Math.random` in model
    files, called or passed on, in the `architecture` preset beside
    `no-wall-clock`. It's off for view models under `views/`: a view may
    choose a look at random, as the Penrose tiling's look view model does,
    and a replay needs only the models' numbers to repeat.
  - **Tests.** The model tests that stubbed `Math.random` now rely on the
    default seed, or, for Garden Snake's berries, pass a source that gives
    the numbers a test chooses first. Kwazy Cactii's board test uses
    `createRandom` in place of its own Mulberry32 copy.
  - **Images.** 18 reference images changed, since the dice are now
    `createRandom`'s rather than v-snap's seeded `Math.random`: the canvas
    entries' images of Astrovoid, Deep Dive, Garden Snake, Kwazy Cactii,
    the double pendulum and the fireworks, and those six entries' view
    tests. Each was looked at, and shows a different roll, drawn right.
    The entries' thumbnails will change the same way the next time they
    are taken.
  - **Docs.** Chapter 17 no longer says Kwazy Cactii's game model leaves
    its board's random source out, and the model skill lists the new rule.
  - `npm run lint`, `npm run build`, the unit tests, the slow tests and
    the visual tests pass.
