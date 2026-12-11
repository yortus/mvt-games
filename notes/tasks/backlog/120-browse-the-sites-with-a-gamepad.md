# Browse the Sites With a Gamepad

| Field    | Value      |
| -------- | ---------- |
| Priority | medium     |
| Created  | 2026-12-11 |
| Updated  | 2026-12-11 |

## Description

The entries that use the arcade controls play on a gamepad, but the page
round them doesn't. You still need a mouse or a keyboard to choose an
entry, to pause it and to leave it. A visitor with a gamepad should be able
to do all of that with the gamepad alone.

The page already has what it needs to start. Its loop polls one
`Gamepads`, from `createGamepads`, and any view can call its `listen` with
`isActive`, `pressed` and `repeating`. So each part of the page listens
only while it has the visitor's attention. The highscore prompt, and the
table it shows, already do (`PlacingView`).

### What to cover

- **The card wall.** The d-pad or the stick moves from card to card, A
  starts one, and the page scrolls to keep the chosen card in view.
- **The search and the tags.** Decide how far to go. The tags are easy to
  reach with a gamepad, and typing isn't.
- **The showcase.** Walk with the left stick, look with the right stick,
  and play with A. Walking and looking need how far each stick is pushed,
  which `Gamepads` doesn't report yet, apart from `onXAmountChanged` for
  the left stick's x. This is where a y amount and the right stick join it.
- **While an entry runs.** Start pauses and opens the menu, and the menu
  and the Restart overlay work with the d-pad, A and B.
- **Leaving an entry.** One button, or the pause menu's own line, goes back
  to where the visitor was.
- **Entries that don't use the arcade controls**, such as most puzzles.
  They're played with a pointer. Show that on the card, or leave them.

### Questions to settle

- What shows which card is chosen. The keyboard's focus ring may do, if
  the gamepad moves the focus. Then both ways of choosing stay in step.
- Whether the prompts name the gamepad's buttons once the visitor has used
  one. `describeControl` can already name them.

## Acceptance Criteria

- [ ] With a gamepad alone, a visitor can choose an entry on the card wall,
      play it, pause it, restart it and leave it, on each site.
- [ ] The same in each showcase.
- [ ] The keyboard and the mouse work as they did.

## Progress Log

- 2026-12-11: the highscore prompt works with a gamepad. It stopped a visitor
  who was playing on one from carrying on.
- 2026-12-11: created, after a playtest of the first gamepad support.
