# A Preview Page for Views, With Knobs to Tune Them

| Field    | Value      |
| -------- | ---------- |
| Priority | low        |
| Created  | 2026-12-31 |
| Updated  | 2026-12-31 |

**Status:** abandoned on 2026-12-31, after a spike that ran from 2026-11-26 to
2026-11-27. The code was never merged. It was on the `view-preview` branch,
whose last commit was `2b1bb078`.

## The Question

Would it help to have a page that shows each view by itself, as Storybook does
for web components, with controls to change its values while you watch?

## The Answer

**Not as a page of its own.** The spike worked, but it wasn't used once it was
built. Two other kinds of tool do its job better. To look at views, there's
`v-snap draw` ([122](../proposals/122-v-snap-ad-hoc-pictures-and-films.md)). To
tune values, there are editors that are each built for one job.

One idea is worth another try, much smaller, and in the running game. See
[What to Try Instead](#what-to-try-instead).

## What Was Built

- **A preview page.** It listed a site's visual tests, and ran the one you
  picked. Play moved time on from where the pose left the view.
- **Knobs.** Each number, boolean, string or colour written in a pose got a
  control. Changing it ran the pose again.
- **A VS Code extension.** It put a Preview link above each visual test, and
  showed the page beside the code.
- **Snapshot.** It added a copy of the test to the file, with the knobs as you
  had set them, and wrote its reference image.
- **Tuning objects.** In Galaxy Raiders, each component's tuned values moved
  into one object in its own file, such as `SHIP_TUNING`. The page found them
  by name, and gave each field a control that also worked while the view played.
- **A check of which knobs matter.** It ran the pose with each knob at half and
  at one and a half times its value, compared the pictures, and folded away the
  knobs that didn't change the picture.
- **A file of choices** beside each test, for pinning, hiding and renaming
  knobs. This last part was never committed.

A last step was planned but not built. An MCP server and a button would have
let an agent choose the knobs.

## Why It Stopped

- **It wasn't used.** In the five weeks after the spike, it didn't come up in
  any session. A person playtests the whole game instead, and an agent uses
  `v-snap draw`.
- **It showed too many knobs.** With tuning objects, a pose could have 27, and
  you couldn't tell from the names which were worth moving. The check cut one
  pose from 27 to 7. But the check, the file of choices and the agent's button
  were all there to fix a problem that the page had made.
- **It relied on a convention that didn't spread.** Games written since keep
  their tuned values as plain constants and data files, so the page wouldn't
  have found any tuning objects in them.
- **The tuning tools that people like are built for one job.** A sound editor
  shows a sound's picture and plays it. A list of sliders found by reading the
  code can't do that.
- **v-snap moved on.** It has a test function for each renderer now, and doesn't
  test HTML views ([121](./121-v-snap-canvas-only.md)), so the page would have
  needed reworking.

## What We Learned

- **Choosing the knobs is the hard part, not drawing them.** Whoever has just
  made a change already knows the few values worth tuning. Asking them is
  cheaper than working it out from the code or from pictures.
- **A comparison of pictures does find the values that matter.** It took 0.4 to
  2.4 seconds a pose. It needs a pose that draws the same picture every time,
  and it misses a value whose effect starts beyond the two that it tries.
- **A value read where it's used can change while the game runs.** One that's
  copied, or worked out as a module loads, can't.
- **A slider's range is always a guess.** Growing the range while you hold the
  thumb against its end worked well, and is worth reusing.
- **An MCP server can't start a conversation with an agent.** It only answers
  one. A button in a page would have to run an agent itself, such as
  `claude -p`.

## What to Try Instead

Editing a constant reloads the page, so you lose the moment you were judging.
A small panel in the running game could fix that:

- It's there only on the dev server.
- Its address names the constants to show. An agent that hands over a change
  picks three to six, and puts them in a link.
- Each gets a slider, which changes the value as you play.
- Save writes the values back to the file.

This hasn't been tried. The likely trouble is a constant that other values are
worked out from as the game loads, since those wouldn't change with it.

Build it only when a playtest next turns on a few numbers. If it doesn't help
there, drop it.
