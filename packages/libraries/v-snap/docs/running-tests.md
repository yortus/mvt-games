# Running the Tests

You run visual tests with Vitest's own commands. This page lists them,
explains what every run checks, and covers changed images, CI and watch
mode.

- [Commands](#commands)
- [Checks of the Reference Images](#checks-of-the-reference-images)
- [The Summary](#the-summary)
- [Sheets of the Changed Images](#sheets-of-the-changed-images)
- [Reviewing a Failed Image](#reviewing-a-failed-image)
- [In CI](#in-ci)
- [Watch Mode](#watch-mode)

## Commands

You can run every test, or only the unit tests or the visual tests.
Vitest's `-p` (`--project`) filter picks the unit tests. To pick the
visual tests, give Vitest part of their paths. In the commands below,
`<path>` is a part of the paths that all your visual test files share.
With v-snap's default `include`, which finds them in `visual-tests`
folders, that's `visual-tests/`.
[Configuration](configuration.md#v-snaps-project) explains how filtering
by path works. A browser starts only when v-snap's project runs.

| Command | What it does |
| --- | --- |
| `vitest run` | Runs every test, unit and visual. Each actual image is compared with its reference image. Outside CI, a new image is written as its reference, and a reference that no test uses any more is deleted, if git tracks it |
| `vitest run -p unit` | Runs the unit tests alone, and no browser starts. The `vsnap()` plugin names a flat config's tests `unit`. In a config that lists its projects, use your unit project's own name |
| `vitest run <path>` | Runs the visual tests alone |
| `vitest run -u` | Also writes each new or changed actual image as its reference image, as `-u` does for snapshots. It repairs references too. It renames a reference whose name differs from its test's only in case, and rewrites one whose pixels don't match its hash. It keeps a reference drawn with the other shader compiler if the actual image passes it, so references don't flip back and forth between machines. See [What `-u` Does](how-it-works.md#what--u-does) |
| `vitest run <file> -t "^<test's name>$" -u` | Updates one test's reference image. A failure message gives you this command |
| `vitest run <file> -u` | Updates the reference images of one test file |
| `vitest <path>` | Watches the visual tests, and reruns a test file when it or its view changes. See [Watch Mode](#watch-mode) |
| `vitest run <path> --sequence.shuffle` | Runs the visual tests in a random order. This finds any test that depends on the ones before it. Vitest prints the order's seed, and adding `--sequence.seed=<seed>` repeats that order |

To look at a view without comparing it with its reference image, use
`npx v-snap draw <file>`. [Looking at Views](looking-at-views.md) describes
it. To move your tests to a newer browser, use `npx v-snap upgrade-browser`, as
[Upgrading the Browser](upgrading-the-browser.md) describes.

If you list v-snap's project yourself, with `vsnapProjects()`, you can
also pick it by name, as `vitest run -p visual` does. With the `vsnap()`
plugin, you can't. The plugin adds v-snap's project from inside your
config's own projects, so a filter that leaves those out leaves out
v-snap's project too, and the run stops.
[Configuration](configuration.md#v-snaps-project) explains why.

## Checks of the Reference Images

Every run of the visual tests also checks your reference images. Most of
the checks fail a test, so you see them wherever you see a failed test:
in Vitest's summary, the Vitest UI, your editor and every reporter.

- **Each reference's pixels match the hash that it carries.** To save
  time, v-snap compares the actual image's hash with the reference's hash
  before it looks at any pixels. So if someone edited a reference's
  pixels, or a tool such as an image optimiser stripped its hash, a
  mismatch could slip through. Instead, its test fails. If the run writes
  references, and the pixels match the test's image exactly, the run adds
  the hash back, and the test passes. A reference is checked again only
  after it changes.
- **No two tests of a file share a reference.** Test names that differ
  only in punctuation or case give the same image name. So the second
  test fails.

One check is about the whole run, not a single test:

- **Every reference is used by a test.** When you rename or delete a
  test, its reference stays behind. Outside CI, and with `-u`, the run
  deletes such references as it writes new ones, so a renamed test leaves
  nothing behind. In CI, the run lists them and fails. A test that didn't
  run still uses its reference, such as one that `.skip`, `.only`,
  `.todo` or `-t` left out. The run also fails if tests in two files
  share a reference. That can only happen with a reference path that
  doesn't name the test file.

A run deletes only what git can bring back. So it deletes only the unused
references that git tracks, including those staged but not yet committed.
It keeps the others, and its summary lists them as unused references,
with the reason:

- **A reference that git doesn't track,** such as a new one that you
  never added, is kept, since deleting it couldn't be undone. Delete it by
  hand, or add it to git, and the next run deletes it.
- **Every unused reference is kept if git can't say** which files it
  tracks, such as outside a git repository.
- **A rerun in watch mode keeps them all.** A rerun follows each save,
  and you might comment a test out for only a moment. The first run in
  watch mode deletes them, and so does a rerun that updates references,
  as when you press `u`.
- **A run with unhandled errors keeps them all.** Those are errors outside
  your tests, such as a promise that rejected after its test ended. The run
  may have missed some tests, so it can't be sure which references are
  unused. The next run without errors deletes them.

A test file might also not finish. It might fail to load, such as when an
import is wrong. Or the page might not start, or might crash while a test
runs. The run then can't tell which references the file uses, so it keeps
them all, and doesn't look for unused ones among them. The same goes for
the files that were still to run when the page was lost. The summary says
so.

A run that finishes every visual test file covers every reference,
including those of deleted test files. A run of only some of them, such as
a shard (`--shard`), a run of one file, or a rerun in watch mode, covers
only the references of the files that ran. Its summary says so.

When a check of the whole run fails, v-snap does three things:

- It prints what it found under a heading of its own, after the summary.
- It makes the run exit with code 1.
- In GitHub Actions, it adds an error annotation.

Such a check isn't a test. So Vitest's own summary, the Vitest UI and
Vitest's other reporters, such as its JUnit reporter, don't show it. In
the same way, they don't show a coverage threshold that failed. A local
run deletes unused references, so you'll mostly see this in CI, when
someone pushed a change without running the visual tests.

A sharded run never runs every visual test file, so it never finds the
references of deleted test files. The visual tests are quick, so you can
run them unsharded in a CI job of their own, by a part of their paths as
in [Commands](#commands), and shard only the unit tests, as
`vitest run -p unit --shard=1/4` does.

## The Summary

After Vitest's own summary, v-snap prints its own. It helps you notice a
slow test or a large reference when it's added. A table counts the images by
outcome, and gives the tests' median and 95th percentile times. It also
shows how many references there are, how much space they take, which browser
drew the images, and which `vsnap.config.ts` the run used, if you have one. Then come any references
that the run added, deleted or kept as unused, the slowest tests, and the
largest references. Next come any references that were drawn smaller to fit
the size budget (`maxPixels`, in [Configuration](configuration.md#options)).
If images changed, the summary ends with a list of them, and the sheets that
show them ([Sheets of the Changed Images](#sheets-of-the-changed-images)).

A run of only some test files, such as a rerun in watch mode, gets a
shorter summary. It leaves out the references' count, the slowest tests
and the largest references, since it hasn't seen them all. In GitHub
Actions, the summary also goes to the job's summary page.

## Sheets of the Changed Images

One change to your code can alter many images, and you should look at each
of them before you accept it. So when a run finds changed images, v-snap lays
them out side by side on one image, called a sheet. The end of the run's
output lists the changes, and says where the sheet is:

```
 Changed images
   1248 pixels   in 340,268,88,24   src/farm/visual-tests/farm-fenced-view.with-the-pie-on-its-way.png
   2576 pixels   in 121,25,86,54    src/farm/visual-tests/meadow-view.on-farm-1-breezy-acres.png

 Before and after
 Look at every change before you accept it. They are in the same order as above.
   .vitest/vsnap/changes/visual/sheet.png
```

Here is that sheet. Someone working on a farm game painted the truck blue, and
made the pond lighter:

![A sheet with two rows. The first shows the truck, enlarged, in red before and in blue after. The second shows the whole meadow, with a darker pond before and a lighter one after. Each row ends with a dimmed picture that marks the changed pixels in red.](images/example-sheet.png)

Each row shows the reference, the actual image, and a dimmed picture that
marks the pixels that changed, in the colours of a
[failed image's diff](#reviewing-a-failed-image). A few things help you read it:

- **A small change is enlarged.** If the change fits in less than a tenth of
  the image, all three pictures show only that part of it, as with the truck
  above. Otherwise, they show the whole image. The list says where each change
  is, as `x,y,width,height`.
- **The largest changes come first.** That depends on how much each pixel
  changed, as well as how many did. So the truck comes before the pond, though
  fewer of its pixels changed.
- **An image whose size changed has two pictures,** before and after, since its
  pixels can't be compared.
- **Many changes take several sheets.** The sheets show the 50 largest changes,
  and the output says so if there are more.

You get sheets after a run with `-u` too. Their "before" pictures are the
references that the run replaced, so you can still check what you accepted.
If you run `-u` twice, the second run's sheets show only what changed since
the first.

Each run replaces the sheets of the run before, and a run without changes
deletes them. So they only ever show the last run's changes, even if it ran
only some of your tests. If a test fails at first and then passes on a retry, its
image isn't shown.

## Reviewing a Failed Image

When a test's image changed, the test fails with a message that names its
files. They are the reference, the actual image in `.vitest/vsnap/`, and
a diff, if the image kept its size. The diff shows the reference dimmed.
Pixels that changed by more than is allowed are red, and those that
changed within the tolerance are dark yellow. When the
reference was drawn with the other shader compiler, the message names
both shader compilers. Pixels that changed only as much as one sample
crossing an edge could change them are orange
([Two Shader Compilers](how-it-works.md#two-shader-compilers) explains).
When another browser drew the reference, and your last browser upgrade may not
have checked it, the message names both browsers
([After Merging an Older
Branch](upgrading-the-browser.md#after-merging-an-older-branch) says what to
do).

The message ends with a command that accepts this one image, in case you
meant the change. It's `vitest run <file> -t "^<test's name>$" -u`, which
picks the test by its full name. A shell would change some characters
inside double quotes, such as `$` and `"`. So if the test's name has one
of those, the message gives `vitest run <file> -u` instead, which accepts
every changed image in the file. Once a test passes again, v-snap deletes
its files in `.vitest/vsnap/`.

The Vitest UI shows the three images side by side, which makes a change
easy to judge. Install `@vitest/ui`, at the same version as Vitest, run
`vitest --ui`, and open the failed test. Its Visual Regression panel shows
the diff, the reference and the actual image, with a slider between the
reference and the actual image. Look at each change there before you
accept it.

v-snap fills the panel in the same way as Vitest's own
`toMatchScreenshot`. Vitest's documentation doesn't promise that this way
will keep working, so a later version of Vitest may show it differently.
Your tests' results don't depend on it.

The visual tests run only in a headless browser, which is one with no
window. A headed browser, as with `--browser.headless=false`, draws
differently, so v-snap stops such a run before any test. To look at a
view, open its actual image in `.vitest/vsnap/`, or open the failed test
in the Vitest UI.

## In CI

In CI, Vitest writes no new snapshots. So a test whose image is new
fails, just as one whose image changed does. That way, CI catches a
reference that you forgot to commit. Run the visual tests as you would
any other Vitest run. Keep the browser in a cache between runs, so that it
isn't downloaded each time. In GitHub Actions:

```yaml
- uses: actions/checkout@v4
- uses: actions/setup-node@v4
  with:
      node-version: 22
      cache: npm
- name: Where the browser is kept
  shell: bash
  run: |
      echo "PLAYWRIGHT_BROWSERS_PATH=$RUNNER_TEMP/ms-playwright" \
          >> "$GITHUB_ENV"
- uses: actions/cache@v4
  with:
      path: ${{ runner.temp }}/ms-playwright
      key: vsnap-${{ runner.os }}-${{ runner.arch }}-${{ hashFiles('**/vsnap-browser.json') }}
- run: npm ci
- run: npx vitest run
- uses: actions/upload-artifact@v4
  if: failure()
  with:
      name: vsnap-images
      path: .vitest/vsnap/
      if-no-files-found: ignore
```

The step that sets the browser's folder uses `shell: bash`, so it works
on Windows runners too. The cache's key changes with `vsnap-browser.json`,
which names the browser. If the browser isn't in the cache, v-snap downloads
it as the tests start, so you don't need a step that installs it. The cache
step comes before `npm ci`, so that `hashFiles` doesn't have to search
`node_modules`.

If your other tests use Playwright's own browsers, install those as you do
now, with a cache of their own. GitHub's runners already have the libraries
that the browser needs. On a bare Linux image, also run
`npx playwright install-deps chromium`.

Run the job with each shader compiler that your team writes references
with. On x64 machines, SwiftShader uses Subzero, and on Linux and macOS
on arm64, it uses LLVM. A machine with the reference's own shader
compiler compares exactly, so it catches changes as small as one pixel
([Two Shader Compilers](how-it-works.md#two-shader-compilers) explains).
If anyone on your team uses a Mac with Apple silicon, run on both kinds
of runner:

```yaml
strategy:
    matrix:
        os: [ubuntu-latest, macos-latest]
runs-on: ${{ matrix.os }}
```

When a test fails, the last step uploads `.vitest/vsnap/`, which holds the
actual and diff images, and the
[sheets of the changed images](#sheets-of-the-changed-images). So a reviewer can
download them, and see every change on the sheets. The end of the run's output
says where the sheets are in that folder. If your repository
keeps its references in Git LFS (Large File Storage), check them out with
`lfs: true` in `actions/checkout`. Without it, each reference is a small
pointer file instead of an image, and each test fails and says so.

## Watch Mode

In watch mode, Vitest reruns a test file when the file changes, or when a
module that it imports changes, such as its view. A change to
`vsnap.config.ts` reruns the tests with the new config. A rerun deletes
no unused references unless it updates references, as
[Checks of the Reference Images](#checks-of-the-reference-images)
explains.

Adding or deleting a test file restarts Vitest, because v-snap finds the
test files as the config loads. The browser starts again, which takes a few
seconds.

An editor's test explorer, such as the one that the Vitest extension adds
to VS Code, reads the projects' test files when it starts. It won't see a
new visual test file until it reads them again, so press its refresh
button.
