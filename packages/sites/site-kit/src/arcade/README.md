# The Arcade

> The page each site runs (the Arcade, the Demos and the Puzzles): every
> entry the site lists as a card, to search and to play in the page. A site
> starts it with `startSitePage`, with its own name and entries. It is an
> MVT application rather than a game, written in HTML JSX, and it shows parts
> of MVT the games never needed: a model whose only clock is a transition,
> async loading, view models with tests of their own, and a page that hosts
> entries on any renderer in one loop. This README is a guided path through
> those lessons, each pointing at the code that shows it.

**Related:** [Adding an Entry](../../../arcade/src/entries/README.md) ·
[Architecture Rules](../../../docs/appendices/a-mvt-on-one-page.md) ·
[Presentation State](../../../docs/chapters/11-presentation-state.md)

---

## The Pieces

| Where | What |
| --- | --- |
| [`start-site-page.ts`](./start-site-page.ts) | The page: makes the model, the views and the entry host, and runs the one loop |
| [`models/arcade-model.ts`](./models/arcade-model.ts) | `ArcadeModel`: the search, the tags chosen, the phase, the entry launched |
| [`models/arcade-query.ts`](./models/arcade-query.ts) | The search as a URL query, and back |
| [`models/highscores-model.ts`](./models/highscores-model.ts) | `HighscoresModel`: every game's highscore table, and a score that places in one, from asking for initials to showing the table |
| [`models/sound-settings.ts`](./models/sound-settings.ts) | The visitor's sound settings, their defaults, and how they are saved and read back |
| [`sounds/sounds.ts`](./sounds/sounds.ts) | The Arcade's own sound effects, and the pause menu's two previews. They have a folder of their own, apart from `data/`, because the page's first load imports `data/`. Each sound is made as its module loads, so the bundler can't leave out one that isn't used. A sound in `data/` would bring the notation's parser into the first load. The sounds load with the audio views, on the visitor's first press |
| [`data/way-in.ts`](./data/way-in.ts) | How long each part of the way into an entry takes, which the model and the transition share |
| [`views/arcade-view.tsx`](./views/arcade-view.tsx) | The top-level view: takes the model, wires the rest |
| [`views/card-wall-view.tsx`](./views/card-wall-view.tsx), [`card-view.tsx`](./views/card-view.tsx) | The card wall, and one card |
| [`views/card-wall-layout.ts`](./views/card-wall-layout.ts) | View model: where each card goes, in columns, and how it moves there |
| [`views/entry-transition-view-model.ts`](./views/entry-transition-view-model.ts), [`entry-transition-view.tsx`](./views/entry-transition-view.tsx) | View model and view: the way into an entry and back out |
| [`views/search-bar-view.tsx`](./views/search-bar-view.tsx), [`search-suggestions.ts`](./views/search-suggestions.ts) | The search box, its tag tokens and suggestions |
| [`views/runner-view.tsx`](./views/runner-view.tsx), [`pause-menu-view.tsx`](./views/pause-menu-view.tsx) | The bar over a running entry, and the pause menu |
| [`views/placing-view.tsx`](./views/placing-view.tsx), [`highscore-table-view.tsx`](./views/highscore-table-view.tsx) | The prompt for a player's initials when their score places, and a game's highscore table, in the pixel font |
| [`views/resume-offer-view.tsx`](./views/resume-offer-view.tsx) | The offer to resume a game the visitor left part way through, or to restart it |
| [`views/entry-notice-view.tsx`](./views/entry-notice-view.tsx) | An entry's notice: what the visitor should know before they play it, with a box to not show it again |
| [The game kit's `storage/`](../../../../games/game-kit/src/storage/) | `LocalStore`: what the page keeps in the browser between visits, read and written without ever throwing |
| [`views/*-audio-view.ts`](./views/) | The views that play the Arcade's own sounds and the pause menu's previews of the volumes. They load on the visitor's first press |
| [The game kit's `runner/`](../../../../games/game-kit/src/runner/) | The entry host, which runs one entry of any renderer |

The rest are smaller views (the marquee, the info panel, the About note) and
their helpers.

## 1. A Model Whose Only Clock Is the Way In

Almost everything the Arcade's model owns changes only when the visitor
does something: the search text, the tags chosen, which entry is chosen,
whether it is paused. A menu, a form or a search is as much a model as a
maze chase. MVT does not need every model to be a simulation. It needs
every model to change only through its own methods, so that views can read
it every frame without asking what changed.

One thing in it does move with time: the way into an entry.
[`createArcadeModel`](./models/arcade-model.ts)'s `update(deltaMs)` times
it, and nothing else. Section 5 explains why that clock belongs to the
model, not to the views that draw it.

## 2. Domain State and Presentation State

Which state belongs to the model, and which to the views?

- **In the model:** the search text, the tags chosen (in the order chosen),
  the phase (`'browsing' | 'launching' | 'revealing' | 'playing'`) and how
  long it has lasted, the entry launched, whether it is paused, and which info panel is open (an entry's,
  or the Arcade's own; one at a time). These are what the visitor asked for.
  The URL is a projection of them: `start-site-page.ts` writes the query and the path
  from the model (`writeUrl`), and reads them back on load. An entry's path
  is the Arcade's with the entry's id added (`arcade/crumb-chase/`). Going
  into an entry adds a history step, so Back returns to the card wall, and so does
  opening an info panel on the card wall (`writePanelStep`), so Back closes it, as
  a phone's back button is expected to. An entry's info panel opened over
  the entry, from the runner's (i), adds none: Back from an entry leaves it. The model also holds the visitor's sound
  settings. These are a volume for the music and one for the effects, the
  level each had when it was turned off, and whether all sound is muted. It
  holds the visitor's favourites too, which the card wall shows first, the
  entries whose notices they asked not to see again, and whether a saved
  game is offered for resuming. The page saves the settings, the favourites
  and the hidden notices in `localStorage`, through a `LocalStore`
  (the game kit's [`storage/`](../../../../games/game-kit/src/storage/)), whenever they change, and reads them back
  on load. A started entry stands still while it is revealed. An entry with
  a notice (`ArcadeEntry.notice`) also stands still while the notice shows
  (`isNoticeShown`), until the visitor goes on or leaves. It runs once both
  are over.
- **In the views:** which card is selected (`selected` in
  [`card-wall-view.tsx`](./views/card-wall-view.tsx)), where each card is
  and where it is sliding to (the layout), and every frame of the way in and
  out (the transition). None of it changes what the Arcade *does*; it
  changes how it looks while doing it.

The selection is the one to argue about. Selecting a card launches nothing,
and losing it on a reload loses nothing, so it is presentation. If the
selection drove something else, say a preview playing in the card, it would
move to the model.

## 3. Async Loading, Made Safe

Launching an entry loads its code, which takes time, and the visitor can
leave before it arrives. `launch` in
[`arcade-model.ts`](./models/arcade-model.ts) counts launches:

```ts
const launch = ++launchCount;
loadEntry(entry).then((loaded) => {
    if (launch !== launchCount || phase !== 'launching') return;
    starter = loaded;
});
```

`exit` increments the count too, so a load that finishes after the visitor
has left, or after a newer launch, is ignored. The promise is the only
wall-clock thing in the model. All it may do is hand over the entry it
loaded, if nothing has happened since. The phase moves on in `update`, at
the next tick, as section 5 shows.

## 4. View Models, Tested on Their Own

Six parts of the views are complex enough to test without a browser, so
each is a view model or a pure helper, with its own tests:

| View model | Test | What it decides |
| --- | --- | --- |
| [`card-wall-layout.ts`](./views/card-wall-layout.ts) | [`card-wall-layout.test.ts`](./views/card-wall-layout.test.ts) | Columns from the card wall's width; each card in the shortest column; where cards slide as the search changes |
| [`entry-transition-view-model.ts`](./views/entry-transition-view-model.ts) | [`entry-transition-view-model.test.ts`](./views/entry-transition-view-model.test.ts) | The way in (the card wall burns, the picture floats to the play area, the screen powers on) and out, and the quiet fade for reduced motion |
| [`search-suggestions.ts`](./views/search-suggestions.ts) | [`search-suggestions.test.ts`](./views/search-suggestions.test.ts) | Which tags match what was typed, and which one the arrow keys move to |
| [`card-wall-keys.ts`](./views/card-wall-keys.ts) | [`card-wall-keys.test.ts`](./views/card-wall-keys.test.ts) | Which card the arrow keys move to, across columns |
| [`attract-view-model.ts`](./views/attract-view-model.ts) | [`attract-view-model.test.ts`](./views/attract-view-model.test.ts) | Attract mode: which card plays its entry live, once it has stayed selected a second |
| [`initials-view-model.ts`](./views/initials-view-model.ts) | [`initials-view-model.test.ts`](./views/initials-view-model.test.ts) | The initials prompt: the three letters, the blinking cursor, and what each action does to them |

The transition is the clearest example. It is a few hundred lines of
phases, read by the transition view each frame. On the way in, it draws
whatever part the model's phase and time say it has reached. On the way
out, it keeps its own clock. Its tests set the model's phase and time to
each moment of a launch, reduced motion included, and never draw anything.

## 5. A Transition That Decides When Play Starts

The way into an entry decides when the entry starts and when it runs. The
entry mustn't start while the picture is still floating to the play area,
or it would show behind the picture. And it mustn't run before the visitor
can see it, or a game would have moved on before they could take it in.
That timing changes what happens in the Arcade, so the model owns it, and
the views follow, as they would any phase. Its phases are an open-ended
one and a timed one:

```ts
update(deltaMs) {
    elapsedMs += deltaMs;
    if (phase === 'launching' && starter !== undefined && elapsedMs >= launchMs) startEntry();
    else if (phase === 'revealing' && elapsedMs >= REVEAL_MS) enter('playing');
},
```

- **`'launching'` is open-ended.** It lasts until the entry has loaded,
  and for at least `LAUNCH_MS`, the time the card wall takes to burn away. So
  an entry that loads at once can't cut the burn short. A visitor who came
  by a link to the entry doesn't have a card wall to leave, so `launch(id, { isDirect:
  true })` waits for the load alone.
- **`'revealing'` is timed.** The entry starts as it begins, and stands
  still (`isEntryFrozen`) for `REVEAL_MS`. Over that time the picture
  recedes, the entry's screen powers on, and its first frame shows still.
- **`'playing'`:** the entry runs.

The durations are in [`data/way-in.ts`](./data/way-in.ts), and the
transition view model fits its drawing to them. It reads the model's phase
and `elapsedMs` through bindings, and works out which part to draw:

```ts
const transition = createEntryTransitionViewModel({
    arcadePhase: () => model.phase,
    arcadeElapsedMs: () => model.elapsedMs,
    // ...
});
```

(`arcade-view.tsx`.) Nothing in the views calls the model to move it on.
So the model's tests step it through a whole launch with `advanceTime`, and
no views at all. A visitor who asked for less motion gets fades over the
same parts of the model's time, so the entry runs at the same moment for
everyone.

The way out is different. Leaving changes nothing the model waits for: the
model goes back to `'browsing'` at once, and the transition plays the
entry's last frame powering off by its own clock.

## 6. One Loop, Any Renderer

[`start-site-page.ts`](./start-site-page.ts) runs the page's one loop, in the MVT order:

```ts
model.update(deltaMs);                // the Arcade's model
followModel();                        // start or stop the entry's session as the model starts or leaves it
host.tick(timeMs, deltaMs);           // the entry: its models, its views, its renderers
updateView(document.body, deltaMs);   // the Arcade's views, its tools in the site's nav among them
refreshView(document.body);
```

The entry host (the game kit's [`runner/entry-host.ts`](../../../../games/game-kit/src/runner/entry-host.ts)) runs
an entry of either kind. A Pixi entry draws on a stage the host owns, whose
ticker the loop steps; an `element` entry (three.js, Pixi and HTML, or any
mix) gives the host the roots of its views, and the host updates and
refreshes exactly those, then asks the entry to render. The view tick API is
the same set of functions for every renderer, so one loop drives them all.
The entry's element sits out the page's own `updateView` and `refreshView`
(its steps return `SKIP_DESCENDANTS`), so nothing is ticked twice.

`followModel` uses `watch` to see the model start the entry
(`isEntryStarted`) or leave it, and starts or ends the entry's session then:
the page, not the model, owns sessions, since they hold renderers. The
session starts in the same tick as the model's `'revealing'`, before the
Arcade's views draw, so its first frame is ready behind the receding
picture.

The page runs a second entry host too, for attract mode: a card that stays
selected for a second plays its entry live over its photo. The card wall's
attract view model says which card, and a reaction in the card wall's refresh
step plays it on a `LivePreview`, as an audio view plays a sound. The page
loads the entry and plays it in a host that takes no input (`playLive` in
`start-site-page.ts`), ticked in the same loop, and the card shows it,
scaled and cropped as its photo. The model never knows: which card plays is
presentation.

The page's sound loads late too. Browsers play no sound before the
visitor's first press, so none of it is in the page's first load. On that
press, the page loads the chips (`PageSound.prepare`) and the views that play
the Arcade's own sounds (`loadArcadeAudioViews`). Until the chips load, they
drop every write. The audio views reach `ArcadeView` through a binding,
`audioViews`, which is undefined until they load. A `<Switch>` adds them to
the view tree once the binding is defined. An entry that is launched waits
for the chips to load.

## 7. Measurements as Input

Where a card goes depends on how tall it is, which only the browser knows
once it has laid the card out. The card wall measures with a `ResizeObserver`
([`card-wall-view.tsx`](./views/card-wall-view.tsx)) and reports what it
sees to the layout view model as input:

```ts
if (index === undefined) layout.setWidth(record.contentRect.width);
else layout.setCardHeightAt(index, record.borderBoxSize[0]?.blockSize ?? record.contentRect.height);
```

The layout decides positions from those numbers, and the cards' refresh
steps write them. Until a card has been measured, the layout uses an
estimate (`estimatedHeightAt`). The measuring happens in the observer's
callback, between frames, never in a refresh: a refresh that read layout
after writing it would make the browser lay out the page there and then.

## 8. Highscores: A Model Whose Answers Arrive Late

Each game with a score has a highscore table, kept by a server on
Cloudflare that everyone's browser reaches
([`highscores-worker/`](../../highscores-worker/README.md)).
[`createHighscoresModel`](./models/highscores-model.ts) holds the tables,
and a score that places in one. The Arcade's model makes it, and holds it
as `model.highscores`.

Nothing in it moves with time. Its answers
come from the server whenever they arrive, so it guards them as `launch`
does (section 3). Each request is counted, and an answer is taken only if
nothing has happened since it was asked for. A table asked for before a
score was entered is not taken after it. Otherwise it could put back the
table without the visitor's new row.

A game does not know about tables. Its session reports its score, and
whether its run is over, as two query bindings (`scoring`). The page watches
`isOver` turn true, and tells the model the score. If the score would place,
the model asks for initials, and the game stands still behind the prompt.
The Arcade's model says so with `isEntryFrozen`, which the page passes to
the entry host. A frozen game also gets no keys. So the Enter that closes
the prompt cannot restart the game behind it.

The visitor can work the prompt with a gamepad too, since they may have
just played the game on one. It and the table after it are the only parts of
the page that a gamepad works so far.

The prompt itself is presentation. Its letters, its blinking cursor and
what each action does are a view model
([`initials-view-model.ts`](./views/initials-view-model.ts)). The keys and
the gamepad buttons for each are one table, in the view. The letters
become the visitor's initials only when they are sent. The page remembers
the last initials in `localStorage`, so the next time the prompt opens on
them.

## 9. Saved Games: The Page Saves, the Model Offers

A game can be saved as the visitor leaves it, and resumed next time. A
session that supports it has two methods: `saveGame()` returns the game as
a value JSON can hold, or undefined when there is nothing worth resuming,
and `loadGame(saved)` restores one, returning whether it could. Most of the
games have them. The [entries' guide](../../../arcade/src/entries/README.md#saving-a-game)
says what each kind of game saves.

The page saves the game at three moments. It saves every five seconds of
play (`SAVE_EVERY_MS`), counting only time the entry is not frozen. It saves
as the visitor leaves the game. And it saves as the page is hidden or
closed, since a phone may close it without warning. A browser that crashes
gives no warning at all, which is why the page saves as the game plays. A
save is a small JSON string, so saving that often costs little. A save that
returns undefined, from a run that is over, removes the save instead.
Only the page's own host saves:
attract mode and thumbnails run in hosts of their own, so they never save
or load.

The model never sees a saved game. It is asked one question,
`hasSavedGame(id)`, as an entry starts. If the answer is yes, it offers to
resume (`isResumeOffered`), and the entry stands still until the visitor
chooses. The page loads the saved game into the new session at once, so it
shows behind the offer. Resume closes the offer. Restart is a restart, and
the page removes the save. A save the session cannot load, from an older
version of the game say, is removed, and the offer closes. An entry with a
notice shows it first, and the offer waits behind it.

## 10. Themes: A Setting the Stylesheet Follows

The page has three looks: `arcade` (loud and dark, the arcade's own),
`light` (warm paper and ink, the puzzles' own) and `dark` (calm and modern,
the demos' own). The picker lists them in the nav's order of their sites,
named for the look they give the card wall: **Neon**, **Paper** and
**Night**. The visitor picks one from the nav's Browse menu, or the
default, where each site wears its own. For a site with a showcase, the
same menu offers it too, as the other way to browse (see the next section).

The choice is a setting, like the sound, so it is the model's:
`themeChoice` (`'default'` or a theme), and `theme`, the one the page
wears, worked out from the choice and the site's own theme
([`site-config.ts`](./site-config.ts), `SITE_THEMES`). The page saves the
choice (`mvt-arcade:theme`), and every site reads it, since they share one
origin. A choice made in another tab arrives as a `storage` event, which
the page hands to the model.

How a theme looks is almost all CSS. Every colour, font, corner and shadow
in [`arcade.css`](./arcade.css) and [`nav.css`](./nav.css) reads a custom
property, `--theme-*`. The Arcade's values, the default, are in
[`themes.css`](./themes.css); [`theme-dark.css`](./theme-dark.css) and
[`theme-light.css`](./theme-light.css) give their own, under
`:root[data-theme="..."]`, with the few rules that make each its own, such
as the cards' names in type rather than pixels. The site's name is the
Arcade's pixel marquee in every theme. The nav is the same in every theme
too, as it is on the playground and in the docs, since it ties the sites
together: its colours, its corners and its pixel font are its own
(`--site-nav-*`, in `nav.css`), and the runner's bar and the Perfmon take
them. `ArcadeView` marks `<html>` with the
theme as the model's changes (`drawTheme`), and the stylesheet follows. The
views barely know: each card's plain-text name sits beside its pixel one,
and each theme shows one.

Three things are not CSS, and are in [`views/themes.ts`](./views/themes.ts).
A quiet theme (`isQuiet`) takes the quiet way into an entry, as a visitor
who asks for less motion does: the card wall fades rather than burns. A theme
says how its cards show their photos (`cardPhoto`): in a polaroid, tilted
and taped, as the Arcade's do, or full width, in a square across each
card's foot, edge to edge, with nothing tilted and nothing growing as the
card is selected. A square photo crops a picture of another shape closer,
keeping the entry's focus (`thumbnailFocus`) at its centre as nearly as it
can. The card fits its photo either way, so it needs to know which; the way
into an entry starts from the photo as the card shows it, and the part of
the picture it shows. And the page's first frame comes before its script: a few lines in
each page's `<head>`, which the site kit writes there
(`scripts/first-paint-theme.ts`), read the choice and mark `<html>`, so a
light theme never flashes dark. A test keeps their backgrounds in step with
the CSS, and another checks every theme's text against what it lies on, for
WCAG AA's contrast (`themes.test.ts`).

## 11. The Showcase: The Other Way to Browse

A site browses its entries one of two ways: on the **card wall**, or in
its **showcase**, if it has one. A showcase is a 3D scene that holds the
site's entries, for the visitor to walk round and play. It isn't in the
catalogue. The site's config names it (`SiteConfig.showcase`), and the
model holds it as `showcase`, apart from `entries`. It's described as an
entry is, with an `ArcadeEntry`, so its info panel is an entry's. While
the showcase shows, the nav's (i) opens that panel instead of the site's
note, and the showcase stands still behind it.

Which one the visitor browses is a setting, like the theme. The model
keeps it as `isShowcaseMode`, and doesn't need anything else. The page
saves it between visits, for all three sites (`mvt-arcade:showcase`), and
the visitor chooses it in the nav's Browse menu. While it's on, the phase
is still `'browsing'`. An entry the showcase launches
(`launch(id, { isFromShowcase: true })`) is launched as from a card, but
without waiting for a way in. Leaving it goes back to `'browsing'`, which
is the showcase again. While `isFromShowcase` is true, the views don't draw
a way in or out. The page starts the entry on a clear canvas, so the
showcase shows round it.

The page runs the showcase in an entry host of its own. Its element sits
over the card wall, under the site's nav and under the entry host. The
page loads the showcase as the visitor chooses it, starts it between
frames, and stops it as they choose a card wall. It doesn't start the
showcase under an entry the visitor came straight to. But once started,
the showcase stays under every entry it launches, standing still
(`isBehind`). A showcase that fails to load turns the setting off
(`showcaseFailed`), so the card wall shows, with the reason in the toast.

`ArcadeView` shows the showcase once it has started, fading it up over the
card wall, which dims while it loads. A page opened on the showcase hides
the card wall from its first paint (`is-showcase-starting`), so the card
wall doesn't show first. While the visitor browses the showcase, the nav's
magnifier hides, since there isn't a card wall to search, and a
full-screen button shows instead. The page stays at the site's address
while the showcase shows. The showcase's own address turns it on, and is
rewritten to the site's. So a link to the showcase opens the site on it,
and keeps its own link preview.

A showcase fills the area under the nav, as the card wall does, so it lays
itself out (`fitTo`). On a touch screen, the host then draws its arcade
controls over its bottom corners, rather than in room kept beside it.

## Where It Bends the Rules

Four places do something the rules would usually rule out. Each is
deliberate:

- **Reading a drawn pose back from the page.** When the way in starts, it
  needs the exact pose of the card's polaroid, which may be part way through
  a CSS transition as the card is selected. `photoPoseOf`
  ([`card-view.tsx`](./views/card-view.tsx)) reads it from the page
  (`getComputedStyle`, `getBoundingClientRect`), once, as the transition
  starts. Presentation output becomes input, but only at that one moment,
  and only to start presentation state.
- **Views with their own `window` listeners.** The page's keys (`/` for the
  search, Escape to close a panel, pause or leave, the pause menu's arrows,
  R and X) are not events on any one element, and the JSX runtime has no
  attribute for `window`. The views that need them add a listener and remove
  it in `onDestroyed` (`arcade-view.tsx`, `about-view.tsx`,
  `pause-menu-view.tsx`, and `card-wall-effect-view.ts` for `resize`). An
  entry's keys (`listenToKeys`) are heard first, in the capture phase. So
  an entry that takes Escape, as a game may in a menu of its own, keeps the
  page from pausing, since `stepBack` leaves a key the entry has handled.
- **The transition writes to the runner's stage.** The screen powering on
  squashes the entry's own picture, which is in the stage element the entry
  host owns. `drawStage` ([`entry-transition-view.tsx`](./views/entry-transition-view.tsx))
  sets that element's `transform` while it plays, and clears it after.
- **Turning the runner with CSS.** On a phone held upright, an entry wider
  than tall plays turned a quarter turn, for the phone turned on its side.
  The page decides (`isRunnerTurned` in `start-site-page.ts`), and `ArcadeView` marks
  the page with a class, which turns each of the runner's layers in the
  stylesheet. The entry never knows. Pixi finds the pointer from the
  canvas's box in the page, which a turn breaks, so the entry host maps the
  pointer through the turn itself
  (the game kit's [`runner/pixi-stage.ts`](../../../../games/game-kit/src/runner/pixi-stage.ts)). That is why only
  entries at a fixed size on the host's Pixi stage are turned. An entry that
  lays itself out says so in its listing (`laysItselfOut`), so the page knows
  before its code loads. The way in floats the polaroid to the play area
  turning as it goes.

## In the Guide

The guide answers, in general, the questions that building the Arcade
raised, with the Arcade's code as its example:

- [Reading Layout Back](../../../docs/chapters/21-reading-layout-back.md):
  measurements as input (section 7), and reading a pose once (`photoPoseOf`,
  above).
- [Open-Ended Phases, "When a Transition Decides When Play Starts"](../../../docs/chapters/06-time-and-phases.md#when-a-transition-decides-when-play-starts):
  why the model times the way into an entry (section 5), and the views
  follow.
- [Reduced Motion](../../../docs/chapters/22-reduced-motion.md):
  why `isMotionReduced` is a binding that only the views see, and why the
  quiet way in follows the model's time.
- [Presentation State, "Controls that are both output and input"](../../../docs/chapters/11-presentation-state.md#controls-that-are-both-output-and-input):
  why `onHistoryStep`, in `start-site-page.ts`, skips the history steps the page takes
  itself.
