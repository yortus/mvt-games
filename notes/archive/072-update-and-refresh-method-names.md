# Update and Refresh Method Names

| Field    | Value      |
| -------- | ---------- |
| Priority | low        |
| Created  | 2026-10-15 |
| Updated  | 2026-11-29 |

## Description

A view's update method should be called `update` (or `update*` where one
file needs to tell several apart), and its refresh method `refresh` (or
`refresh*`), so the tick's two verbs mean one thing everywhere. Found while
drafting the CQS principle page ([070](./070-principles-docs.md)):
the page links to the fruit machine's lever view, whose update method is
called `advance`.

Most views already comply: 24 named update methods are `update`. The rest,
as of 2026-10-19 (paths under `packages/sites/`):

- **Update methods with another verb.** Rename each to `update`:
  - `advance` in `arcade/src/entries/fruit-machine/views/three/lever-view.tsx`
  - `slide` in `arcade/src/entries/neon-monsoon/views/boss-health-view.tsx`
  - `countUp` in `arcade/src/entries/fruit-machine/views/pixi/win-banner-view.tsx`
  - `recordTrail` in `arcade/src/entries/double-pendulum/views/pendulum-view.tsx`
  - `startOnFirstTab` in `arcade/src/arcade/views/entry-info-view.tsx`
- **Refresh methods named `update*`,** which say the opposite of what they
  are. All in `arcade/src/entries/kwazy-cactii/views/board-view/`:
  `updateFirework`, `updateFlash`, `updateEffects`, `updateShake` and
  `updateBanner`. The docs copy one: `setRefresh(view, updateEffects)` in
  `docs/building-with-mvt/animating-transitions/complex-sequences.md`.
- **Optional: refresh methods with other verbs.** About 40, mostly on child
  elements in JSX views, many in the Arcade's own views and the playground:
  `draw*` and `redraw*`, `place`, `repaint`, `focus*`, `noteOpening`,
  `settle`, `showFill`, `scrollToEnd`, `keepNewestInView`, `writeTheme`,
  `uploadIfChanged`, and more. Each could take a `refresh` prefix, as
  `refreshCursor` and the other `refresh*` names already do, or be kept
  with a reason.
- ~~**The CQS page's lever example** calls a helper `advanceSwing(deltaMs)`;
  make it `updateSwing(deltaMs)`.~~ Done 2026-10-15.

Inline arrow functions passed as update or refresh methods have no name, and
are out of scope.

Find them again by searching `packages/sites` for `onUpdate={name}`,
`onRefresh={name}`, `setUpdate(x, name)` and `setRefresh(x, name)`.

## Acceptance Criteria

- [x] Every named update method is `update` or `update*`
- [x] No refresh method is named `update*`, in code or docs
- [x] Refresh methods with other verbs each renamed to `refresh*`, or kept with a reason
- [x] The CQS page's `advanceSwing` is `updateSwing`
- [x] `npm run lint`, `npm run build` and `npm test` pass

## Progress Log

- 2026-10-15: Created from a survey of update and refresh method names,
  prompted by the lever view's `advance`.
- 2026-10-15: Renamed the CQS page's `advanceSwing` to `updateSwing`.
- 2026-10-19: Moved onto `main` as 070 (was 049 on the `tick-lite-api`
  branch), and surveyed again: main's Arcade and playground add more names.
- 2026-10-21: Renumbered 072 (was 070) on reaching `vnext`, where 069 was
  taken.
- 2026-11-29: Done, after surveying again. The paths had moved: the fruit
  machine and the double pendulum are demos now, the info view is in the
  site kit, and the docs' copy of `updateEffects` went when the docs
  became a book.
  - **Update methods.** `advance`, `slide`, `countUp` and
    `startOnFirstTab` are now `update`, and `recordTrail` is
    `updateTrail`. Three more had turned up since the survey, and are
    renamed too: `turnShield` in the book's `jsx-ship-shield` example
    is `update`, and Chapter 34's `ease` and `fadeIn` are `update`
    and `updateGlow`.
  - **Refresh methods named `update*`.** Kwazy Cactii's five sequence
    trackers are now `refresh`, one to a file.
  - **Refresh methods with other verbs.** Each plain function is renamed
    to `refresh`, or `refresh` and what it refreshes: the entry
    transition's seven `draw*` steps, `drawPage`, `drawCave`,
    `drawTrail`, `drawBranches`, `drawShape`, `drawShots`,
    `redrawBrushRing`, `redrawPath`, `showFill` (three views),
    `place` (three views), `repaint`, `uploadIfChanged`,
    `scrollToEnd`, `keepNewestInView`, `keepNearbyPages`,
    `writeSizes`, `settle` (now `refreshSuggestions`), the
    playground's six `focusIfDue` (now `refreshFocus`), and the pause
    menu's `focusOnChange` (now `refreshFocus`).
  - **Kept, with the reason.** A refresh method that acts only when
    something changes keeps a reaction's name, the effect then its
    trigger, since that name says when it acts. That covers every
    `createReaction` set as a refresh method (`queueFocusWhenOpened`,
    `resetFormWhenOpened`, `writeThemeWhenThemeChanges`,
    `drawLightsWhenPhaseChanges`, `drawPipRowWhenItsCountChanges` and
    the `play*Sound*` ones), and the change-checked functions
    `redrawFaceWhenColorChanges`, `redrawOutlineWhenSeedChanges` and
    `focusWhenAsked`. To fit that rule, a few were renamed into it:
    `redrawFaceOnColorChange` is `redrawFaceWhenColorChanges`, as in
    Chapter 12, the dialog's `noteOpening` is `resetFieldWhenOpened`,
    and the `focusOnOpen` steps are `focusPlayWhenOpened`,
    `focusContinueWhenOpened`, `focusPanelWhenOpened`,
    `focusResumeWhenOpened` and `focusCancelWhenConfirming`.
  - **The convention** is in the style guide's Function Names table, with
    a paragraph on why and on the exception.
  - `npm run lint` and `npm run build` pass. So do the unit tests, the
    book examples' slow test and every visual test, with every image
    identical.
