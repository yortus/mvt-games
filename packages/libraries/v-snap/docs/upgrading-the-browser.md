# Upgrading the Browser

Your project's browser changes only when you decide to change it. This page
shows how to move to a newer one, and be sure that the browser made every
change in your images, and not your code.

- [Why It's a Step of Its Own](#why-its-a-step-of-its-own)
- [Running the Command](#running-the-command)
- [Reviewing the Changes](#reviewing-the-changes)
- [If the Command Stops](#if-the-command-stops)
- [After Merging an Older Branch](#after-merging-an-older-branch)
- [In a Monorepo](#in-a-monorepo)
- [Upgrading Your Renderer](#upgrading-your-renderer)

## Why It's a Step of Its Own

The browser draws every image, and a new build can draw the same view a
little differently. If a new browser arrived with some other upgrade, some
of your tests could fail though your code hadn't changed. You'd then have to
work out whether each failure mattered.

So `vsnap-browser.json` names your project's browser, and you commit it.
Upgrading v-snap or Playwright leaves the browser as it is. When your v-snap
can draw with a newer one, the summary of a run outside CI says so. You can
move to it whenever it suits you.

## Running the Command

The command needs your project to be in a git repository. It changes reference
images, so it runs only where git can bring them back. Commit your references
first, then run this in your project's folder:

```sh
npx v-snap upgrade-browser
```

The command moves your visual tests to the newest browser that your version
of v-snap can draw with. It works in four steps:

1. **It draws every image in your current browser,** and compares each one
   with its reference. They must all match. Then you know that your code
   hasn't changed any image.
2. **It draws every image again in the new browser,** on the same machine and
   from the same code. So only the browser can make an image differ from the
   one in step 1.
3. **It updates the references that changed,** and `vsnap-browser.json`. The
   other references stay as they are.
4. **It prints a report,** which lists the changes and shows them before and
   after.

It doesn't write to your project's files before step 3. So if it stops
earlier, your project is as it was. It runs every visual test twice, so it
takes about twice as long as running them all once. The new browser is
downloaded first, if your machine doesn't have it.

If your team has different kinds of machine, run the command on the same kind
as your CI uses. SwiftShader, which draws the WebGL, has
[two shader compilers](how-it-works.md#two-shader-compilers), and a new
browser could change what only one of them draws.

## Reviewing the Changes

Here's a report from a project with 120 images:

```
Chrome 158.0.8127.18 -> 161.0.8219.4

All 120 images match their references in Chrome 158.0.8127.18, so any change below comes from the browser, and not from your code.

  118 identical
  2 changed

The changes, largest first:
  src/map/visual-tests/map-view.zoomed-in.png: 5 pixels, by up to 24 of 255, in the 480x103 pixels at (0, 22)
  src/map/visual-tests/map-view.at-the-start.png: 1 pixel, by up to 6 of 255, in the 1x1 pixels at (479, 56)

Before and after:
  .vsnap/upgrade/sheet.png

Look at the changed images, then commit them with vsnap-browser.json, in a commit of their own.
```

Open the sheet, which shows each changed image before and after. A browser
often changes only a few pixels, so the sheet shows the part that changed,
enlarged. If the pixels are far apart, it shows the part around the one that
changed the most.

Most changes are too small to see, even enlarged. So a third picture shows you
where to look. It's dimmed, and marks each pixel that changed. A red one
changed by enough to fail a test, and a dark yellow one didn't.

If a change matters, alter the view so that it draws well in the new browser. Or stay on the current browser
for now, by restoring the files with git.

The command updates a reference even for a change so small that its test would
still pass. Otherwise, small changes from several upgrades could add up, until
a test failed and you couldn't tell why.

Commit the references and `vsnap-browser.json` together, in a commit of their own.
Then your project's history shows which changes came from the browser. Anyone
can check the commit, too. If they run the command on the commit before it,
they should get the same images.

A skipped test isn't drawn, so its reference stays as it is. The report lists
these tests. If one fails when you bring it back, run the command again, as
[After Merging an Older Branch](#after-merging-an-older-branch) describes.

## If the Command Stops

- **"The command changes reference images, so commit them first."** Some of
  your references, or `vsnap-browser.json`, have changes that aren't
  committed. If the command changed them too, git couldn't bring your version
  back. Commit them, then run it again.
- **"The project has to pass its visual tests in its current browser."** Some
  tests fail already, so you couldn't tell what the new browser changed. The
  command lists them. Fix them, or update their references if you meant the
  change. Commit that, then run it again.
- **"... but these fail in the new one."** Some tests throw an error only in
  the new browser. That's rare, and it usually means that a view relies on
  something that the browser changed. Your project still uses its current
  browser, so you can fix the view when it suits you.

## After Merging an Older Branch

Suppose that a branch adds some tests, whose references Chrome 158 drew.
Meanwhile, your main branch moves to Chrome 161. After you merge the two, a
few of the branch's tests may fail, because Chrome 161 draws their images
differently.

Each reference records the browser that drew it. So the failure's message
names both browsers, and suggests the command. Commit the merge, then run it:

```sh
npx v-snap upgrade-browser
```

It draws each failed image in the browser that drew its reference:

- **If the image matches there,** the browser caused the change, so the
  command updates the reference.
- **If it doesn't,** your code changed the image. The command leaves the
  reference alone, and the test still fails. You then review it as you would
  [any failed image](running-tests.md#reviewing-a-failed-image).

If both branches changed the same reference, git reports a conflict. Keep the
older branch's version, commit the merge, and run the command.

An image that an upgrade didn't change keeps its reference file, which still
names the older browser. But the upgrade checked it, so a failure's message
doesn't mention browsers if you change that view later. v-snap asks git which
references the upgrade checked: those that are the same now as in the commit
that changed `vsnap-browser.json`.

Sometimes git can't say. CI often fetches only the latest commit, for example.
Or a `vsnap-browser.json` may be shared by packages whose configs are separate,
so an upgrade of one didn't check the others. The message then says that your
code probably changed the image, and names the command in case it didn't.

## In a Monorepo

v-snap looks for `vsnap-browser.json` in the root of each package's visual
tests, then in each folder above it, up to the top of the git repository. So
your packages can share one file, or a package can have its own.

The command moves the packages in the folder where you run it, and any others
that share a `vsnap-browser.json` with them. It finds them through your Vitest
config, or the one that you name with `--config`:

- **If one config lists every package,** run the command once, in the config's
  folder.
- **If each package has a config of its own,** run it in each package. If they
  share a `vsnap-browser.json`, the first run changes the file for them all,
  and each later run updates its own package's references, where a test fails.

If your packages don't have a `vsnap-browser.json` yet, the command writes one
in the folder where you run it, for all the packages that it moved. If it moved
only one, the file goes in that package's root.

## Upgrading Your Renderer

A new version of Pixi, three.js or another renderer can change images too.
v-snap can't draw with both versions, so the command doesn't help there. But
you can use the same approach:

1. Check that every visual test passes.
2. Upgrade the renderer, and leave everything else as it is.
3. Run the tests. Any failure now comes from the renderer.
4. Look at the changes, update the references with `-u`, and commit them with
   the upgrade.

An upgrade of v-snap itself could also change some images, if it fixes how
v-snap lays out text, for example. That's rare, and the
[changelog](../CHANGELOG.md) says so when it happens.
