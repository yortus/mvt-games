# Proposal: v-snap: a sheet of the images that a test run changed

> When a change alters many views at once, someone has to look at every image
> that changed before accepting it. A failed test names its three files, but
> opening them one at a time is slow. So agents write a script that lays them
> out side by side.
>
> This proposal has v-snap do it. At the end of a run in which images changed,
> it lays them out on a sheet. Each has its reference, its new image, and the
> pixels that changed. Then v-snap prints the sheet's path. `v-snap upgrade-browser` already
> makes such a sheet, so most of the code exists.

**Status:** stages 1 and 2 are done, and released in v-snap 0.12.0 on 2027-01-01.
Stage 3 waits for the next draw review, around 2027-01-07, to show whether
agents use the sheets. Section 3 describes what was built, and section 8 has
what stage 1 found.

**Written:** 2027-01-01, against `vnext` at `670ef004` and v-snap 0.11.2.

**Related:** [122](./122-v-snap-ad-hoc-pictures-and-films.md), whose sheets
this reuses. The evidence comes from the first review of how agents use its
command. [128](../archive/128-v-snap-upgrade-browser.md) made the sheet of
changes for a new browser.

| # | Recommendation | Section |
| --- | --- | --- |
| 1 | Make the sheet at the end of a test run, and don't add a command for it | 3.1 |
| 2 | Show images that failed, and images that `-u` updated | 3.2 |
| 3 | Show each image whole, and enlarge a small change | 3.3 |
| 4 | Show at most 50 images, those with the largest changes first | 3.4 |
| 5 | Do the same for new references, as a later stage | 3.5 |

## 1. The Problem

You shouldn't accept a change that you haven't looked at. After a run, these
are the ways to look:

- **Open each file.** The failure names the reference, the actual image and
  the diff. Ten changed images are thirty files.
- **Use the Vitest UI.** It shows the three side by side, with a slider. It
  suits people, but an agent can't use it easily.
- **Draw the files beside their references,** with
  `npx v-snap draw <files> --beside reference`. It draws everything a second
  time, and you have to work out which files to name. It only helps before
  `-u`. Afterwards, the reference is the new image, so the two are the same.

The first review of the transcripts covered three working sessions, over about
a day, in one of this repo's worktrees and in a standalone game:

- Agents wrote a script of their own at least 11 times, to lay out references
  beside actual images, or to show what `-u` had changed. To get the old
  references after `-u`, they took them from git.
- The view skill says not to write such a script, but they did, since it
  doesn't offer anything better for this job.

That is a small sample from a short time. But a script is the better outcome.
When looking is this slow, an agent may also accept a change without looking.

## 2. What Exists Already

`v-snap upgrade-browser` shows each image that a new browser changed, as a row
of three pictures. They are the image before, the image after, and one with
the changed pixels marked. The parts are:

| Part | Where |
| --- | --- |
| Compares the pairs, sorts them by size of change, and makes the sheets | `compare-changes.ts` |
| Lays pictures out on sheets of at most 2,000 pixels each way | `sheets.ts` |
| Draws the labels in the page, since Node can't draw text | `draw-label.ts`, and `labels` in `protocol.ts` |
| Prints a list of the changes, largest first | `describe-upgrade.ts` |

A test run doesn't have these things yet:

- **Labels.** The page draws them only for the upgrade. A run of passing tests
  shouldn't draw labels that it won't use.
- **The old reference, after `-u`.** `judge`, in `commands.ts`, has read it
  when it writes the new one, but then drops it.

## 3. The Design

### 3.1 At the End of a Run

The reporter makes the sheets once the run ends, and prints their paths after
the lists in its summary:

```
 Changed images
  src/map/visual-tests/map-view.zoomed-in.png      5 pixels, in 480,22,12,9
  src/hud/visual-tests/hud-view.a-high-score.png   214 pixels, in 116,8,16,16

 Before and after
  .vitest/vsnap/changes/visual/sheet.png
```

- **It happens without being asked for.** Agents that wrote scripts didn't
  look for an option, so a flag or a command would go unused. The path would
  also be there for people.
- **It comes last,** since agents often read only the end of the output.
- **A run without changes does nothing extra.** The labels are drawn only once
  an image is known to have changed.
- **The sheets go in `.vitest/vsnap/`,** with the actual images, in a folder
  named for the Vitest project. Projects
  already ignore that folder in git, and the CI example in the docs uploads it.
  So in CI, a reviewer gets one image that shows every change.
- **Each run replaces the sheets,** and a run without changes deletes them, so
  an old sheet can't be taken for a new one.

If a config has several `vsnap` calls, each has a reporter and a root of its
own, so each prints its own sheets.

### 3.2 Which Images

- **Images that failed,** because their pixels or their size changed.
- **Images that `-u` updated.** Their "before" is the reference that the run
  replaced. After two runs with `-u`, the second sheet shows only what changed
  between them. To see the whole change since the last commit, compare with
  git (section 4).

An image within the tolerance passes, and isn't shown.

### 3.3 How Each One Is Shown

A new browser changes a few pixels, so the upgrade's sheets show only the part
that changed, enlarged. A change to your code is different. You want to know
whether the view still looks right, and that needs the whole image.

So each row has the whole reference, the whole new image, and the changed
pixels marked. The order depends on how many pixels changed, and by how much. If the change fits in less than a tenth of the image's area, all
three pictures show that part, enlarged. The part is at least 100 pixels each
way, so that you can tell where in the view it is. Each change's rectangle is
in the printed list, in the form that `v-snap draw --crop` takes. An image
whose size changed has only its before and after.

Three large images don't fit in a row, since a sheet is at most 2,000 pixels
wide. `sheets.ts` then puts them one under another, which still works.

### 3.4 How Many

A change to a shared colour can alter hundreds of images. The sheets show at
most 50, which is the upgrade's limit, with the largest changes first. The
printed list has at most 20 changes and 10 sheets, and says how many it left
out.

### 3.5 New References

The summary lists new references, and says to look at each before you commit
it. Agents open them one at a time. A sheet of the new references would suit
this too. It needs only one picture for each, so it's a simpler sheet. I
suggest it as a later stage, once the first has been used.

## 4. Alternatives

| Alternative | Why not |
| --- | --- |
| A command, such as `v-snap review`, that compares the references in the working tree with those in the last commit | It would work at any time, and after any number of runs with `-u`. But you have to know that it exists, and it needs git. It could come later, and share the same code |
| An option, such as `--sheet` | You would have to know about it before the run |
| Only document `v-snap draw <files> --beside reference` | It draws everything again, needs the names of the files, and can't help after `-u`. The command now takes several files, so it's a fair stopgap, and the view skill mentions it |
| An HTML report | The Vitest UI is one already, and agents can't look at it easily |

## 5. Costs and Risks

- **Time.** Each changed image needs three labels, and its pictures go through
  `encodePng` once more. The upgrade does the same work, but it hasn't been
  timed for many images. Stage 1 should time a run with 50 changes.
- **Memory.** The run has to hold the old and new pixels of what it updated
  until it ends. At the default size limit of 500,000 pixels, 200 images are
  about 800 MB as raw pixels. So it should hold PNG files instead, or only the
  50 largest changes.
- **More output.** A few lines, and only when something changed.

## 6. Questions That Stage 1 Answered

1. **Should a run of one failing test make a sheet?** Yes. One image to open is
   better than three, and it takes 16 ms.
2. **Is a tenth of the area the right limit for a small change?** Yes, in a
   trial on six real views. But the enlarged part showed too little around the
   change at first, so it's now at least 100 pixels each way.
3. **Should a rerun in watch mode make sheets?** Yes, since it's quick.

## 7. Implementation Steps

Each stage stops for review.

1. **The sheet of changes** (done). Keep the old pixels in `judge`, ask the page for
   labels once an image has changed, make the sheets in the reporter, and print
   the list. Add tests of a failing run, a run with `-u`, and a run without
   changes that deletes the old sheet. Time a run with 50 changes, and check
   that a run without any takes no longer than before.
2. **The docs** (done). Update "Reviewing a Failed Image" and "In CI", in v-snap's
   Running the Tests, then the view skill.
3. **A sheet of new references** (section 3.5), if stage 1 proves useful.

After stage 2, the next draw review can count the scripts that agents still
write, which shows whether this worked.

## 8. What Stage 1 Found

The trial changed six things in this repo for a moment, such as the overlay
that the games share, and ran every visual test. 132 images failed, and the
sheets showed what had changed. A failing run and a run with `-u` made the same
sheets, and a clean run deleted them.

| Changed images | Time to make the sheets |
| --- | --- |
| 1 | 16 ms |
| 10 | 0.3 s |
| 50 | 1.6 s |
| 130 | 4.0 s |

- **The sheets took 8.2 s for 50 images at first.** Most of it went on looking
  for the smallest PNG file. Sheets are now saved with a quicker method, which
  makes larger files. Reference images are still saved as small as before.
- **A run without changes takes no longer, as far as I can measure.** Five runs
  of 64 tests with the old code, taken in turn with five with the new, had
  medians of 10.4 s and 10.8 s. Single runs varied from 8.8 s to 15.5 s.
- **A test that passes on a retry isn't shown,** since it didn't fail.
