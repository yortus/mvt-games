# Sound: Follow-Ons

| Field    | Value      |
| -------- | ---------- |
| Priority | low        |
| Created  | 2026-10-17 |
| Updated  | 2026-11-27 |

## Description

This task holds what the two sound chips left open. Proposal 045 built the
Audio80, and 051 built the Audio90. Both chips now live in the standalone
`audio90` package (`packages/libraries/audio90/`), and the sites play them
through the site kit. The Audio80's own loose ends were task
[048](../../archive/048-sound-follow-ons.md), whose open items moved here
on 2026-11-27. The sound works without any of it. Only the first
item is needed before the Audio90 counts as tested. You can do each other
item on its own, or drop it.

### Test on Safari and iOS

Every browser but Safari has played the Audio90: Chrome and Firefox on the
desktop, and Chrome on Android. Playwright's WebKit on Windows has no Web
Audio, so Safari has to be tested on Apple hardware, against the deployed
site. Play the Tune Tracker and Neon Monsoon in Safari, on the desktop and
on iOS. Fix whatever goes wrong.

### Long Exposure drops out

The owner hears Long Exposure go silent for a moment, here and there, in the
Tune Tracker, and it seems heavy on the CPU. It's the heaviest tune: ten
channels, detuned analog pads, and the reverb, the echo and the chorus all
at once. Rendered offline, it takes two to four times as long as the other
tunes. The chip's worklet has about 2.7 ms to render each 128-sample block,
and a block that takes longer leaves a gap in the sound. So the likely cause
is the busiest blocks, not the average.

- Measure the slowest blocks, not the mean. The `audio90` benchmark has a
  busy-song case, but it reports the average. Add a measure of the slowest
  blocks, or a case that plays Long Exposure itself.
- Find what makes those blocks slow. Candidates are the analog pads' unison
  copies, within `AUDIO90_OSCILLATOR_BUDGET`, and the three effects running
  together. Numbers too small for floats to hold exactly (subnormals) slow
  some CPUs a great deal. But both synthesisers already clear them
  (`clearTinyValues`), so look elsewhere first.
- Then make the chip faster there, or the tune lighter, or both. Play it
  again on a slower machine, such as a phone.

The offline render can't drop out, because it waits for every block, and
the chip reads no clock. So the audio tests can't catch this. A fix has to
keep each tune's hash, or update it after listening.

### A slide over several rows

In the tracker notation, a slide (`u` or `d`) lasts one row. To slide over
several rows, you repeat its token on each row, as the guide's "Glides and
Slides" says (`packages/libraries/audio90/docs/writing-tracker-music.md`).
A way to write it once may read better. From 048, and 045 section 16.3.

### iOS's silent switch

On iOS, the silent switch mutes Web Audio unless the page asks for media
playback, with `navigator.audioSession`. Nothing in the repo asks yet.
Should the site's page sound ask? From 048, and 045 section 14.

### "Amiga module" as a style's name

Copper Sky's style is "Amiga module", and its comments say the same, in
`packages/sites/demos/src/tunes/copper-sky.ts`, `samples.ts` and
`sample-instruments.ts`. The Tune Tracker's `start/details.ts` mentions it
too. 051 section 9 asks that no console, sound chip or synthesiser be named
as the source of a sound. "Module" music is a genre, but "Amiga" names a
computer. Decide whether to keep it, or to say "tracker module" or "16-bit
module" instead.

### A search link that only a description matches

The cards' long text loads just after the first paint (051 step 17). So a
link such as `?q=reynolds` shows an empty card wall until the text arrives,
which took under a second and a half in a headless test.
`site-kit/src/arcade/start-site-page.ts` accepts the delay in a comment.
The page could load the text at once when the address has a search, or the
card wall could say it's still looking.

### `games-and-demos`, measured again

The suite's saved results date from 2026-10-02
(`packages/internal/benchmarks/results/games-and-demos.md`). 051 asked for
a before and after, but the chips have since moved onto the audio thread
and into their own package, so that comparison no longer applies. Run the
suite again on a quiet machine and save it, or drop the item.

### Settled (don't reopen without new information)

- **Effects borrowing music voices** (045 and 051). On one chip, a sound
  effect may already take a song's voice (`chooseSoundVoice`, in the
  package's `sound-plays.ts`). The package's guides tell a game to make two
  chips, one for music and one for effects, and the site passes every
  entry one of each, so the music never loses a part. A `yieldsToEffects`
  option isn't needed.
- **More than one chip kind for an entry.** Not until an entry needs it.
  Proposal 080 would make it moot.
- **The chip in the info panel.** Dropped. The owner hasn't asked for the
  credit.
- **The pause menu's music preview.** It keeps the Audio80 phrase, as 051
  recommended.
- **The Tune Tracker's bar and the sound.** Moot. Since the music sequencer
  moved onto the audio thread, the music chip's `row` is the row being
  heard, and the Tune Tracker reads it.

## Acceptance Criteria

- [ ] The Tune Tracker and Neon Monsoon play in Safari, on the desktop and
      on iOS, and any problems are fixed.
- [ ] Long Exposure plays without dropping out, on the desktop and on a
      phone.
- [ ] Each other item is done, or dropped with the reason.

## Progress Log

- **2026-10-17.** Created from 051's loose ends as it was archived, as
  057, and renumbered 065 when `vnext` had used 057 to 064. As the branch
  took in `vnext`, 048's two items that 051 finished were ticked, and the
  archived 052's link to 051 was pointed at the archive.
- **2026-10-18.** Added Long Exposure's drop-outs, which the owner heard,
  and marked the line endings item fixed.
- **2026-10-18.** "Bounce" left the glossary, with 048's docs revision.
- **2026-11-27.** Cut to what's still open, and renamed from "Audio90:
  Follow-Ons". Took in 048's two open items, a slide over several rows and
  iOS's silent switch, as 048 was archived. Settled the design questions
  that later work answered (above). Dropped the finished items' text (the
  line endings fix and the glossary), and the pointer to task 054, which
  stands on its own.
