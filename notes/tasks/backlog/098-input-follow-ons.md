# Input follow-ons

| Field    | Value      |
| -------- | ---------- |
| Priority | medium     |
| Created  | 2026-11-13 |
| Updated  | 2026-12-23 |

## Description

What [095](../../archive/095-input-across-the-sites.md) left open, now that
its steps are done. Its section 10 has the reasoning for each. The gap in
Pixi 8's handling of a cancelled pointer was the first item, and it's
fixed (see the progress log).

### Playtests

On a phone, over `npm run dev:https`, and on a desktop:

- The touch controls: two buttons held at once, a joystick thumb slid off
  its area, the buttons' new held look, and a finger lifted while paused.
- Burrow Bust and Fenceline: the axis pressed last wins, and letting go
  falls back to the other.
- Astrovoid's thrust from Up and Shift together, and Deep Dive's rise.
- Every button that now fires on a tap: the arcade's Restart overlay,
  Boids' checkbox, and Double Pendulum's and Sudoku Digger's buttons.
- Falling Sand's pour and brush ring, Coral's double tap after a drag,
  Boids' slider dragged off its strip.
- Turning the Fruit Machine's cabinet, and dragging the Perfmon's panel.
- Sudoku's keypad with two fingers.
- Panning, pinching, twisting and double tapping in Penrose Tiling and
  Fractalscope.

### Questions still open

- **Event timestamps for taps.** `listenToElementPanZoom` times taps and
  double taps with `event.timeStamp`. A replay driven by ticks alone could not
  reproduce them. Decide, and say so in Appendix A, or move tap timing into
  game time, as `createPressGesturesViewModel` does.
- **Controls held through a restart.** A new session's game view reports
  nothing as it is made. So a player holding Right through a restart must
  press it again. The arcade controls could report the axes and holds
  already held, from a microtask, once the new view listens. Presses must
  not be reported, or a held Space would fire a shot.
- **A check for relays during a frame.** A development-only check could
  warn when a model action is called inside the page's frame. It would need
  a way to tell actions from queries. Task 093 proposes a lint rule for the
  same mistake ("No relay or model action from a view's steps"), which sees
  one file at a time. Decide whether the lint rule is enough, or whether a
  check at run time is worth adding to 093 too.
- **`shared/`'s name**, now that input has left it. It holds only the
  overlay and the pixel text view.
- **Keys and buttons the visitor chooses.** They would change the arcade
  controls' table (`ARCADE_CONTROL_TABLE`).

## Acceptance Criteria

- [x] The Pixi cancel gap is fixed. Not through Pixi's event boundary, which
      has no mapping for `pointercancel` at all, so the test dispatches the
      DOM's own events on the window (see the progress log).
- [ ] Each playtest above is done, and anything it finds is fixed or
      logged.
- [ ] Each open question is decided, or moved to its own task.

## Progress Log

- 2026-11-13: created from 095's open questions and its playtests.
- 2026-11-13: the cancel gap fixed, by neither of the two ways above.
  Passing the cancel on to Pixi as a `pointerupoutside` would make it a
  release, so a cancelled drag would act (Rosette's would swap), and Pixi's
  `EventBoundary` has no mapping for `pointercancel` to pass it on as one.
  Instead, `listenToPointerLoss` (site kit, `input/pixi/`) listens on the
  window for the DOM's `pointercancel`, for the pointer a helper follows,
  and for `blur` while one is down, which 095's rule asked of every helper
  ("handles a cancel and a lost focus") and neither Pixi helper did.
  `listenToPointer` reports a loss as a cancel, and `listenToPress` drops
  the press without firing. The touch controls, `DragInputView` and
  `SwipeInputView` are built on `listenToPointer`, so they have it too. Both
  helpers keep Rosette's backstop for any release still missing: a press by
  the primary pointer of the kind followed ends the one followed. The
  helpers' own Pixi `pointercancel` listeners, which could never fire, are
  gone, and so are the tests that emitted one. Pixi's own tracking of a
  cancelled pointer isn't cleared: a later press overwrites it, so nothing
  visible goes wrong. `@mvtjs/pixi`'s JSX still offers `onPointerCancel`,
  which Pixi 8 never fires.
- 2026-11-29: In a clean-up of the notes, took out the description of the
  cancel gap, since it's fixed, and pointed the question about relays during
  a frame at task 093's lint rule. Checked that the rest is still open:
  `listenToElementPanZoom` still times taps with `event.timeStamp`, and the
  site kit's `shared/` still holds only the overlay and the pixel text view.
- 2026-11-29: Moved back to the backlog. Only the cancel gap was worked
  on, and what's left waits on the owner: the playtests and the open
  questions.
- 2026-12-11: The game kit reads gamepads now (`createGamepads`), and the
  arcade controls are held from one. So that question is down to the keys
  and buttons the visitor chooses. Playing the sites' own pages on a
  gamepad is task 120.
- 2026-12-23: Reporting the cancel gap to Pixi, and what to change here
  once Pixi fixes it, is item 2 of task
  [123](../active/123-pixi-bugs-to-report.md).
