/**
 * Finds v-snap's browsers on this machine, and installs them. Playwright
 * keeps its browsers in one folder for the whole machine. If the project's
 * Playwright comes with the browser that v-snap needs, they share it.
 * Otherwise, v-snap keeps its own copy, in a `v-snap` folder inside
 * Playwright's. Playwright deletes the browsers in its own folder that no
 * installed version of it uses, but leaves that one alone. A browser counts as
 * installed in either place, whichever Playwright the project has now. So an
 * upgrade of Playwright doesn't download it again, even in CI, which keeps the
 * folder in a cache.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { findPlaywright } from './find-playwright.ts';
import type { SupportedBrowser } from './supported-browsers.ts';

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Returns the path of a browser's executable, or undefined if the browser
 * isn't installed. Playwright marks a browser's folder once its download is
 * complete, so half a download doesn't count.
 */
export function findExecutable(browser: SupportedBrowser): string | undefined {
    const playwrights = findPlaywrightFolder(findPlaywright().coreDir);
    for (const store of [playwrights, join(playwrights, OWN_FOLDER)]) {
        const folder = join(store, `chromium_headless_shell-${browser.revision}`);
        if (!existsSync(join(folder, 'INSTALLATION_COMPLETE'))) continue;
        // Playwright has changed the names inside the folder before, so the file is searched for.
        const path = readdirSync(folder, { recursive: true, encoding: 'utf8' }).find((name) => EXECUTABLE.test(name));
        if (path !== undefined) return join(folder, path);
    }
    return undefined;
}

/**
 * Installs a browser. It uses the Playwright that comes with that browser:
 * the project's own, or else one that npx downloads for the purpose. It
 * throws if the browser can't be installed.
 */
export function installBrowser(browser: SupportedBrowser): void {
    const { folder, cli } = findStore(browser);
    // The installer reports its download on standard error, so that it can't
    // corrupt a reporter's output on standard output.
    const stdio: ('ignore' | number)[] = ['ignore', 2, 2];
    const npxCommand = `npx --yes playwright-core@${browser.playwright} install chromium-headless-shell`;
    const result = cli !== undefined
        ? spawnSync(process.execPath, [cli, 'install', 'chromium-headless-shell'], { stdio })
        // npx is a script on Windows, which only a shell can run. Nothing in
        // the command comes from outside v-snap. Playwright would delete the
        // browsers here that npx's copies of it no longer use.
        : spawnSync(npxCommand, { shell: true, stdio, env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: folder, PLAYWRIGHT_SKIP_BROWSER_GC: '1' } });
    if (result.status === 0 && findExecutable(browser) !== undefined) return;
    const how = cli !== undefined ? `Playwright ${browser.playwright}` : `"${npxCommand}"`;
    const why = result.error?.message ?? (result.status === 0 ? `it didn't put the browser in ${folder}` : `exit code ${result.status}`);
    const needs = cli !== undefined ? 'It needs access to Playwright\'s downloads' : 'It needs access to npm\'s registry and to Playwright\'s downloads';
    throw new Error(`v-snap couldn't install the browser that it draws with, Chrome ${browser.version}, using ${how} (${why}). ${needs}, the first time that this machine draws with this browser.`);
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The folder of v-snap's own browsers, inside Playwright's. */
const OWN_FOLDER = 'v-snap';

/** Matches the headless shell's executable, by its path. Playwright's older builds for Linux on arm64 use the second name. */
const EXECUTABLE = /(^|[\\/])(chrome-headless-shell|headless_shell)(\.exe)?$/;

/** Returns the folder to install a browser in, and the command of the project's own Playwright, if that comes with the browser. */
function findStore(browser: SupportedBrowser): { readonly folder: string; readonly cli: string | undefined } {
    const { dir, coreDir } = findPlaywright();
    const playwrights = findPlaywrightFolder(coreDir);
    const { browsers } = JSON.parse(readFileSync(join(coreDir, 'browsers.json'), 'utf8')) as { browsers: { name: string; browserVersion?: string }[] };
    const isShared = browsers.some((b) => b.name === 'chromium-headless-shell' && b.browserVersion === browser.version);
    return isShared ? { folder: playwrights, cli: join(dir, 'cli.js') } : { folder: join(playwrights, OWN_FOLDER), cli: undefined };
}

/** Returns the folder where Playwright keeps its browsers, as its documentation says it chooses it. */
function findPlaywrightFolder(coreDir: string): string {
    const set = process.env.PLAYWRIGHT_BROWSERS_PATH;
    if (set === '0') return join(coreDir, '.local-browsers');
    if (set !== undefined && set !== '') return resolve(set);
    if (process.platform === 'win32') return join(process.env.LOCALAPPDATA ?? join(homedir(), 'AppData', 'Local'), 'ms-playwright');
    if (process.platform === 'darwin') return join(homedir(), 'Library', 'Caches', 'ms-playwright');
    return join(process.env.XDG_CACHE_HOME ?? join(homedir(), '.cache'), 'ms-playwright');
}
