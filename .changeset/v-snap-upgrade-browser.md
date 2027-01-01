---
"v-snap": minor
---

**Your project now names the browser that draws its images, and it changes only when you decide to.** Before, each version of v-snap needed one exact version of Playwright, which chose the browser. So an upgrade could fail your visual tests, though your code hadn't changed.

- **`vsnap-browser.json` names the browser.** In a new project, the run that writes the first reference image writes it, and you commit it. If your project already has references, its images stay the same: v-snap keeps drawing with Chrome 158, as 0.9 and 0.10 did.
- **`npx v-snap upgrade-browser` moves your project to a newer browser,** which is Chrome 161 in this version. First it checks that every image matches its reference in your current browser. Then it draws them all again in the new one, so you know that the browser made any change, and not your code. It updates the references that changed, and shows them before and after.
- **It also helps after a merge.** If a test fails because its reference came from a branch that used an older browser, the command works out whether the browser or your code changed the image. It updates the reference if it was the browser.
- **v-snap works with any version of Playwright from 1.65, below 2.** You can use the version that your other tests need. If your `package.json` lists `playwright` at an exact version for v-snap's sake, you can change it.
- **v-snap installs the browser itself,** the first time that a machine needs it. If your CI keeps Playwright's browser in a cache, change the cache's key to use `vsnap-browser.json`, and remove the step that installs the browser. [In CI](https://github.com/yortus/mvt-games/blob/main/packages/libraries/v-snap/docs/running-tests.md#in-ci) has an example.

See [Upgrading the Browser](https://github.com/yortus/mvt-games/blob/main/packages/libraries/v-snap/docs/upgrading-the-browser.md).
