# Proposal: v-snap: upgrade the browser only when you choose to

> A new build of Chromium can change a few pixels of a project's images. Today,
> upgrading v-snap also changes the browser. So visual tests can fail even
> though the project's code is the same, and the failures look just like bugs.
>
> This proposal separates the two. A small committed file names the browser
> that draws a project's images, and upgrading v-snap or Playwright doesn't
> change it. To move to a newer browser, you run `npx v-snap upgrade-browser`.
> It first checks that your code still matches every reference in the old
> browser. Then it draws everything again in the new one. So every difference
> is known to come from the browser. It updates the images that changed, and
> shows them to you, before and after.

**Status:** done. All five stages of section 11 are built, and v-snap 0.11.0
was released on 2027-01-01. This repo and the standalone game now draw in
Chrome 161. The fixes that stage 5 led to are built, and still to be released,
as v-snap 0.11.1. The main assumption, that one version of Playwright can drive
another version's browser, held on Windows, Linux and macOS, on x64 and arm64
(section 2).

**Written:** 2026-12-31, against `vnext` at `fd97c90a` and v-snap 0.10.0.

**Related:** [126](../tasks/backlog/126-v-snap-0.9-follow-ons.md), whose list
of accepted Playwright versions this would replace (section 4.4),
[113](../archive/113-v-snap-on-machines-that-draw-differently.md), on the two
shader compilers, [122](./122-v-snap-ad-hoc-pictures-and-films.md), whose
sheets this reuses, and
[v-snap's CONTRIBUTING](../../packages/libraries/v-snap/CONTRIBUTING.md), on
upgrading Playwright today.

| # | Recommendation | Section |
| --- | --- | --- |
| 1 | Name the project's browser in a committed file, `vsnap-browser.json` | 4.1 |
| 2 | Support several browsers in each v-snap release, each for about a year | 4.2 |
| 3 | Record in each reference the browser that drew it | 4.3 |
| 4 | Accept a wide range of Playwright versions | 4.4 |
| 5 | Add `v-snap upgrade-browser`, which proves the cause of each change before it writes anything | 5 |
| 6 | Use the same command for references that arrive from an old branch | 6 |

## 1. The Problem

Each release of v-snap supports one exact version of Playwright, and that
version names one build of Chromium. So a project that upgrades v-snap, for a
bug fix or a new feature, also changes its browser. If the new browser draws
some views a little differently, their tests fail.

This is confusing for three reasons:

- **The failures look like bugs.** A test that fails because of the browser
  has the same message as one that fails because of your code.
- **The obvious fix can hide a bug.** `-u` makes every test pass. But if a real
  bug is among the changes, `-u` accepts it too.
- **There may be too many images to check.** People can't look properly at
  hundreds of changes that they can barely see.

A project could protect itself by staying on an old v-snap, but then it
misses the fixes too.

## 2. What the Trials Found

The first trials ran on 2026-12-31, on one Windows x64 machine, in a throwaway
clone. They compared 510 images with their references. 489 came from the sites,
the game kit and a standalone game, and 21 from v-snap's own tests.

**Most new browsers draw the same images.** Each version of Playwright drove its own
browser. The references match Playwright 1.65.0.

| Playwright | Chrome | Result |
| --- | --- | --- |
| 1.62.1, 1.63.0, 1.64.1, 1.65.0 | 151, 153, 156, 158 | All 510 identical |
| 1.65.2, 1.66.0, 1.66.1 | 159, 160, 161 | 498 identical, 3 within the tolerance, 9 failed |

So one of the six changes of browser altered any images. The 9 failures are
all of the Penrose tiling. They differ by 1 to 5 pixels each, and by at most 24
levels of 255. The three newer browsers draw those 9 alike.

**The calibration images didn't notice.** They were identical in every
browser. So they can't tell a project whether a new browser will change its
images. Only drawing the project's own images can.

**The browser alone decides the image.** Each version of Playwright was then
made to drive another version's browser, through the `executablePath` launch
option:

| Playwright | Browser | Images | Result |
| --- | --- | --- | --- |
| 1.66.1 | Chrome 158, older than its own | 510 | All identical |
| 1.65.0 | Chrome 161, newer than its own | 510 | The same 9 failures, with the same pixels |
| 1.66.1 | Chrome 151 | 21 | All identical |
| 1.62.1 | Chrome 161 | 21 | All identical |

So v-snap can choose the browser separately from Playwright.

**The same is true on every system.** Stage 1 repeated the second trial in CI,
in a stricter form. Each pairing drew every image from scratch, and the script
compared the exact pixels, so the tolerance couldn't hide a difference. The
standalone game's images were left out. These are the images that differed:

| System | Chrome 158, by Playwright 1.65.0 and 1.66.1 | Chrome 161, by the same two | Chrome 158 against 161 |
| --- | --- | --- | --- |
| Windows x64 | 0 of 413 | 0 of 413 | 12 |
| Linux x64 | 0 of 413 | 0 of 413 | 12 |
| Linux arm64 | 0 of 413 | 0 of 413 | 12 |
| macOS x64 | 0 of 413 | 0 of 413 | 12 |
| macOS arm64 | 0 of 413 | 0 of 413 | 12 |

The last column shows that the script can find a difference. The same 12 images
changed on every system. Playwright 1.62.1 with Chrome 161, and 1.66.1 with
Chrome 151, also drew all 24 of v-snap's own images as they should, on every
system.

**It's fast enough to draw everything twice.** The 489 images took about 40 s
in each browser.

## 3. The Main Idea

If the same code matches its references in the old browser, then any
difference in the new browser comes from the browser.

That turns a guess into a proof, but it needs both browsers at the time of the
upgrade. Today, a project never has both, since v-snap replaces one with the
other. If v-snap supports several browsers at once, the upgrade can check the
old one first.

It also means that an upgrade of v-snap doesn't have to change the browser at
all. The project can stay on its old browser until someone has time to move
it.

## 4. The Project's Browser

### 4.1 The File That Names It

`vsnap-browser.json` holds the exact build:

```json
{ "chromium": "158.0.8127.18" }
```

It's committed, so every machine and CI draw with the same browser. v-snap
looks for it in the visual project's root, then in each folder above, up to
the top of the git repository. So the packages of a monorepo can share one,
and a package that needs its own can have it.

- **A new project** gets the newest browser. The run that writes its first
  reference also writes the file.
- **A project that already has references, but no file,** uses Chrome 158, the
  browser of v-snap 0.9 and 0.10. So upgrading to the first release with this
  feature doesn't change any images. A project that comes from an older v-snap
  should also be safe, since every image in the trials was identical from
  Chrome 151 to 158.
- **If the file is missing, but the references were drawn by another
  browser,** the run stops, and says to commit the file. Section 4.3 explains
  how it can tell.

When a newer browser is available, the summary of a local run mentions it in
one line. CI doesn't mention it. The line says that the move belongs in a
commit of its own, so that an agent doesn't do it in the middle of other work.

### 4.2 Several Browsers in Each Release

v-snap ships a list of the browsers that it supports. Each has its fingerprint,
its calibration references, and where to download it from. Browsers that draw
the calibration images alike share one set of references.

- **v-snap downloads the project's browser** if it's missing, as it does now.
  If the installed Playwright has the same browser, they share it. Otherwise,
  v-snap keeps its own in a separate folder. Playwright deletes a browser from
  its cache once the versions installed on the machine have stopped using it.
  v-snap's folder is called `v-snap`, and it's inside Playwright's, which
  Playwright's clean-up leaves alone. So a CI cache of Playwright's folder, and
  `PLAYWRIGHT_BROWSERS_PATH`, cover both.
- **It installs a browser with that browser's own Playwright,** by running
  `npx playwright-core@1.65.0 install chromium-headless-shell`, for example.
  Stage 1 did this on all five systems, and it took 3 to 20 s in CI. It also
  uses the project's mirror setting (`PLAYWRIGHT_DOWNLOAD_HOST`).
- **It has to search for the browser's file.** Playwright 1.62.1 uses another
  folder and file name on Linux on arm64 than later versions do.
- **Each browser stays for about a year.** Dropping one is a breaking change,
  announced in the changelog. A project that still uses it gets a message that
  names the last v-snap release with both browsers, so that it can upgrade the
  browser there first.
- **Not every new browser has to be added.** Playwright brings a new one every
  few weeks, and most draw the same images. v-snap could add one every few
  months.

### 4.3 The Browser in Each Reference

Each reference already records the shader compiler that drew it, in a text
chunk of its PNG file. It would record its browser in the same way. A
reference without a record counts as drawn by Chrome 158.

The record doesn't decide which browser runs. It only explains a failure. If a
test fails, and another browser drew its reference, the message says so, and
names the command to run (section 6).

An image that's identical in the new browser keeps its file, and so its old
record. Otherwise, each upgrade would rewrite every image in the repository.

### 4.4 A Wide Range of Playwright Versions

Since Playwright wouldn't decide the images any more, v-snap can accept a range, such
as `>=1.65.0 <2`. A project could then use the version that its other tests
need. Today, npm refuses to install v-snap beside any version but one.

An open range is what broke new installs of v-snap 0.8.1. That can't happen in
the same way here, since a new Playwright doesn't bring a new browser to the
project. A future Playwright could still fail to drive an older browser. That
would stop the run with an error, rather than change any images. The weekly
`playwright-releases` workflow would try each new Playwright with every
supported browser, so that we find out early.

This would replace the list of versions in 126.

## 5. The Command

`npx v-snap upgrade-browser` moves the project to the newest browser that v-snap
supports.

1. **It checks that git can bring back what it will change.** If any reference
   image has uncommitted changes, it stops.
2. **It draws every image in the old browser,** and compares each with its
   reference. If any test fails, it stops, and lists the failures. They come
   from the project's code, so they have to be fixed first.
3. **It draws every image again in the new browser,** and compares each with
   the one from step 2. If a test throws an error there, it stops.
4. **It writes the images that changed,** and the new browser's name in
   `vsnap-browser.json`. It doesn't write to the project before this step, so
   stopping early leaves the project as it was.
5. **It reports what it did,** with a sheet of the changed images, before and
   after, largest change first:

```
Chrome 158 -> 161

All 489 images match their references in Chrome 158, so any change below comes
from the browser, and not from your code.

  477 identical
   12 changed, by at most 5 pixels each

Before and after: .vsnap/upgrade/sheet.png
Look at the changed images, then commit them with vsnap-browser.json.
```

Some details matter here:

- **Small changes are written too.** A normal run passes an image within the
  tolerance. If an upgrade left its reference alone, small changes from
  several upgrades could add up until a test failed.
- **Skipped tests are listed.** Their references can't be checked, so they
  stay as they are. Section 6 covers them once they run again.
- **Anyone can repeat it.** On the commit before the upgrade, the same command
  should write the same images. So a reviewer doesn't have to trust the person
  who ran it. On a Mac, some three.js images may differ by 1 level of 255 from
  those of other systems, which is within the tolerance
  ([114](../tasks/backlog/114-v-snap-shader-compiler-loose-ends.md)).
- **It's quick on most machines.** For the 489 images here, it should take about
  90 s. The slowest machine in stage 1, an Intel Mac in CI, took 3 to 5 minutes
  for each browser.

### 5.1 Machines With the Other Shader Compiler

SwiftShader compiles shaders with Subzero on x64 and with LLVM on arm64, and
the two can draw slightly different images. The command compares the old and
new browser's images from the same machine, so the shader compiler is the same
on both sides. An image that didn't change keeps its reference, whichever
shader compiler drew it.

One case is left. A new browser could change what only one of the shader
compilers draws. That didn't happen between Chrome 158 and 161, but it could
with another browser. An upgrade on a Mac with Apple silicon would then miss a
change that shows on x64. CI would find it. The docs should advise running the
command on the same kind of machine as CI, if there's a choice.

## 6. References From an Old Branch

Suppose that a branch adds or changes some references, drawn by Chrome 158.
Meanwhile, `main` moves to Chrome 161. After the merge, a few of the branch's
images may fail.

Each failure's message says that Chrome 158 drew the reference, and that the
project now uses Chrome 161. It suggests running `npx v-snap upgrade-browser`
again. The project is on the newest browser already, so the command looks only
at the failed tests whose references came from another browser. It draws each
one in that browser:

- **If it matches,** the browser caused the change. The command updates the
  reference.
- **If it doesn't,** the code caused a change. The command leaves the
  reference alone, and the test still fails.

A reference that both branches changed is a merge conflict. Keep the branch's
version, then run the command.

## 7. What This Doesn't Solve

- **Whether a change looks right.** The command proves that the browser caused
  a change. If the change is large, someone still has to look at it, and
  decide if the view needs work. That's why the sheet puts the largest first.
- **Upgrades of Pixi and three.js.** These can change images as well. The old
  version isn't installed any more, so v-snap can't draw with both. The advice is
  to start from a passing run, and upgrade the library in a commit of its own.
  Then the library is the only possible cause.
- **Changes to v-snap's own drawing,** such as a fix to how it lays out text.
  Such a release changes images in every browser. It should stay rare, and the
  changelog has to say which images change. The same advice applies.

## 8. Costs and Risks

- **More to test.** Each v-snap release has to pass its own tests in every
  browser that it supports. They take about 4 s for each browser on Windows.
  The sites' tests need only the browser that this repo uses.
- **Playwright doesn't promise that this works.** It supports only the browser
  that it comes with. The trials cover versions about five months apart. If a
  pairing breaks, the way out is to raise the oldest Playwright that v-snap
  accepts, or drop the old browser early.
- **Old browsers stop running eventually,** such as on a new version of macOS.
  That's a reason to keep each for a limited time.
- **A second browser to download,** if the project's Playwright has a
  different one. The headless shell takes about 290 MB on disk on Windows.
- **Projects may put the move off.** That's fine for up to a year. The line in
  the summary reminds them.

## 9. Options Considered

- **Only explain the failures.** Each reference records its
  browser, and a failure's message says when the browser has changed. The docs
  describe a safe upgrade. This is much smaller, and sections 4.3 and 6 include
  it. On its own, tests still fail after an upgrade, and the message can only
  suggest a cause.
- **Check each failure in the old browser, during a normal run.** v-snap would
  draw a failed image again in the browser that drew its reference, and say
  which of the two was the cause. The proof is as strong as the command's. But
  upgrading still interrupts whoever does it, and a normal run would sometimes
  need two browsers, in CI too. Section 6 uses the same check, only when you
  run the command.
- **Widen the accepted versions of Playwright when the images don't change.**
  This is 126's list. It makes fewer upgrades matter, but doesn't help with one
  that does change images.
- **Raise the tolerance.** This would weaken every run, to avoid a rare event.
- **Name the browser only in the references.** An upgrade would then have to
  rewrite every image, to update its record. CI also needs one place to read
  the browser from, for its cache.
- **Name the browser in the Vitest config.** The command would have to edit the
  project's code, which is hard to do reliably.

## 10. Open Questions

1. ~~**How should v-snap download a browser that the installed Playwright doesn't
   have?**~~ With that browser's own Playwright, through `npx` (section 4.2).
   This needs access to npm the first time that a machine draws with the browser.
2. ~~**Can two visual projects in one Vitest run use different browsers?**~~ Yes.
   One run drew with Chrome 158 in two projects and 161 in a third. So this
   repo's root run can include a standalone game that names another browser.
   v-snap already checks the calibration images once for each `vsnap()` call.
   Only the step that installs the browser has to change, since it runs once for
   the whole run.
3. **Is a year the right time to keep a browser?** It depends on how well older
   ones keep working with new versions of Playwright.
4. **Should CI be able to check an upgrade?** A job could repeat the command on
   the commit before, and compare the images. A reviewer can do that by hand,
   so wait until someone asks for it.

## 11. Implementation Steps

Stop for review after each stage.

1. ~~**Test the assumption on the other systems.** Run section 2's second trial in
   CI, on macOS, Linux and arm64. Answer the first two open questions. If the
   trial fails on a system, stop, and look again at section 9.~~ Done on
   2026-12-31. It held on every system.
2. ~~**The project's browser.** Add `vsnap-browser.json`, the list of supported
   browsers, their downloads and calibration references, the record in each
   reference, and the wide range of Playwright versions. Support Chrome 158, and
   the newest one at the time. Test that a project without the file still draws
   with Chrome 158.~~ Done on 2026-12-31, with Chrome 158 and 161. The list is
   `supported-browsers.json`, a data file, so that workflows can read it too.
   The weekly `playwright-releases` workflow and CONTRIBUTING are already
   updated.
3. ~~**The command.** Add `upgrade-browser`, with its report and sheet, and
   section 6's use of it. Test it on a small project with one image that the new
   browser changes, such as a straight-edged shape that crosses the canvas's
   edge. Test that a code change stops it at step 2, and that stopping early
   leaves the project unchanged. Add a calibration image for the same shape.
   Name the command in the messages that stage 2 added: a failure in another
   browser than the reference's, and the summary's line about a newer browser.~~
   Done on 2026-12-31. Tried on this repo, it drew all 389 images twice in 75 s,
   and changed the 12 that stage 1 found. Every image then passed in Chrome 161.
   Some details that the sections above don't settle:
   - It works on the visual tests in the folder that it runs in, and on any
     others that share their `vsnap-browser.json`. It leaves out projects in
     other git repositories.
   - A project without the file gets one in its root. If the command moves
     several such projects, they share one in the folder that it ran in.
   - Section 6's check can find failures of both kinds. The command updates the
     references that the browser explains, lists the rest, and stops there,
     even if a newer browser is available.
   - The sheet shows the part of each image that changed, enlarged, since a whole
     image with 5 changed pixels looks the same before and after.
4. **Docs and release.** ~~Rewrite Getting Started's "Playwright Versions", and
   the README's lines about one exact version. Change the browser cache's key in
   the docs' CI example, and in this repo's workflows, from Playwright's version
   to `vsnap-browser.json`. This repo's key also needs v-snap's
   `supported-browsers.json`, since v-snap's own tests draw with every browser.
   Until then, CI downloads Chrome 161 on each run. Write the changeset, which
   stages 2 and 3 left for this one. Then release.~~ Released as v-snap 0.11.0
   on 2027-01-01. The command has a docs page of its own,
   `upgrading-the-browser.md`. The packed package was tried on a project made
   with v-snap 0.10. It kept Chrome 158 after moving to Playwright 1.66.1, then
   moved to Chrome 161 with the command. v-snap now looks for its browser both in
   Playwright's folder and in its own. Otherwise, an upgrade of Playwright would
   have made CI miss the browser in its cache.
5. **Use it here.** ~~Move this repo to the newest browser with the command, and
   note what was awkward. Then do the same for the standalone game.~~
   This repo moved to Chrome 161 on 2027-01-01. The command took 67 s, and
   changed the same 12 of 389 images as the trial in stage 3. Two things were
   awkward:
   - **The sheets didn't show which pixels changed.** They enlarged the right part
     of each image, but the largest change here was 5 pixels, by up to 24 of 255.
     The before and after look the same, so you couldn't check a change by eye, only
     trust the report. So each row now has a third picture, with the image dimmed
     and the changed pixels marked, as in a failed test's diff. Outlining them on
     the before and after was tried too. It was harder to see on a busy image, and
     it covered the pixels around them.
   - **v-snap's own tests picked up the repo's new file.** They then drew in
     Chrome 161 twice, and never in Chrome 158, and still passed. So v-snap now
     has a `vsnap-browser.json` of its own, which names the oldest browser, and
     its `browsers` tests draw with every other one.

   The standalone game moved on the same day, in 23 s. None of its 100 images
   changed, so its commit is the `vsnap-browser.json` alone.

   **Failures that mentioned the old browser.** An image that an upgrade didn't
   change keeps its reference file, which names the browser that drew it. So if
   the code changed such an image later, the failure also named two browsers, and
   suggested `upgrade-browser`, though the browser wasn't the cause. That was true
   of 377 of this repo's 389 references, and all 100 of the game's.

   Yet the upgrade had shown that both browsers draw those images alike. v-snap
   just didn't keep the answer. Five ways to deal with it:
   - **Reword the message,** so that it puts the code first. It's cheap, but it
     still mentions the browser when that can't be the cause.
   - **Record the new browser in every reference at each upgrade.** But then each
     upgrade changes every file. The few real changes would be lost among them in
     a review, and every branch that updates a reference would conflict.
   - **List the checked references in a file.** That's a long list of hashes to
     commit, for a rare need.
   - **Draw a failed image again in the old browser.** That gives the real answer,
     but it slows nearly every failure, and may need a download of 140 MB.
   - **Ask git.** An upgrade checks every reference, and then
     `vsnap-browser.json` is committed. So a reference that is the same now as in
     that commit was checked.

   The last one was chosen, with a reworded message for when git can't say:
   - **If the upgrade checked the reference,** the message doesn't mention browsers.
   - **If it didn't,** the message names both browsers and the command.
   - **If git can't say,** it says that the code is the likely cause, and names the
     command in case of a merge or an upgrade. That happens in a clone without the
     history, as in CI, and until the upgrade is committed. It also happens if
     `vsnap-browser.json` is above the config's folder, since an upgrade with
     another config may have changed it.
   - **Without a git repository,** it names both browsers, but not the command,
     which needs git.

   It can still be wrong for a test that the upgrade skipped, which the command's
   report lists, or if someone changes the file by hand. So the command itself
   goes by each reference's record, and finds the real cause even then.

   Only git is supported, not other version control. That adds little, since
   `upgrade-browser` already needs git to bring back the references that it
   changes. A flag to run without that check can wait until someone asks for it.
