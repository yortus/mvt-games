// The browser's launcher, on a real Mac. The test starts Playwright's
// headless shell through two launchers, one for each scroll bar style, and
// measures a `<select>` in each browser. The Mac's own setting is the same
// for both. So if the two browsers measure different widths, the launcher's
// arguments set the style, and one of them overrode the Mac's setting. The
// test doesn't change any of the Mac's settings.
//
// If the widths are ever the same, one of two things has changed. Chromium
// may have stopped sizing the control by the scroll bar style, and then
// v-snap can drop its launcher. Or the browser may have stopped reading the
// arguments, and then v-snap's images depend on the Mac's setting again.
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { chromium } from 'playwright';
import { describe, expect, it } from 'vitest';
import { findHeadlessShell, type ShowScrollBars, writeBrowserLauncher } from './browser-launcher.ts';
import installBrowser from './install-browser.ts';

/** A control whose width depends on the scroll bar style, since its arrow is as wide as a scroll bar's. */
const MARKUP = '<select><option>Option</option></select>';

/** Starts the headless shell through a launcher for one scroll bar style, and returns the control's width. */
async function measureSelect(options: { readonly dir: string; readonly browser: string; readonly showScrollBars: ShowScrollBars }): Promise<number | undefined> {
    const file = join(options.dir, `${options.showScrollBars}.sh`);
    writeBrowserLauncher({ file, browser: options.browser, showScrollBars: options.showScrollBars });
    const launched = await chromium.launch({ executablePath: file, args: ['--hide-scrollbars'] });
    try {
        const page = await launched.newPage();
        await page.setContent(MARKUP);
        return await page.evaluate(() => document.querySelector('select')?.offsetWidth);
    }
    finally {
        await launched.close();
    }
}

describe.runIf(process.platform === 'darwin')("the browser's launcher on macOS", { timeout: 60_000 }, () => {
    it("sets the scroll bar style that sizes a select, whatever the Mac's own setting says", async () => {
        installBrowser();
        const browser = findHeadlessShell(dirname(createRequire(import.meta.url).resolve('playwright/package.json')));
        const dir = mkdtempSync(join(tmpdir(), 'vsnap-launcher-'));
        try {
            const classic = await measureSelect({ dir, browser, showScrollBars: 'Always' });
            const overlay = await measureSelect({ dir, browser, showScrollBars: 'WhenScrolling' });
            expect(classic).toBeGreaterThan(0);
            expect(overlay).toBeGreaterThan(0);
            expect(classic).not.toBe(overlay);
        }
        finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });
});
