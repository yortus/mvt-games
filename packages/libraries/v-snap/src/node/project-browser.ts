/**
 * Finds the browser that a project draws with. The project names it in
 * `vsnap-browser.json`, which is committed, so that every machine and CI
 * draw with the same one, and an upgrade of v-snap or Playwright doesn't
 * change any images.
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { toDisplayPath } from './paths.ts';
import { readPngBrowser } from './png.ts';
import { DEFAULT_BROWSER_VERSION, findSupportedBrowser, NEWEST_BROWSER, SUPPORTED_BROWSERS, type SupportedBrowser } from './supported-browsers.ts';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** The browser that a project draws with, and how it was chosen. */
export interface ProjectBrowser {
    readonly browser: SupportedBrowser;
    /**
     * How the browser was chosen.
     *
     * - `file`: `vsnap-browser.json` names it.
     * - `default`: the project has references but no file, so it uses the
     *   browser that v-snap drew with before the file existed.
     * - `newest`: the project has no references yet, so it gets the newest
     *   browser. The run that writes its first reference writes the file.
     * - `override`: the environment variable `VSNAP_BROWSER` names it, which
     *   v-snap's own tests and scripts set.
     */
    readonly source: 'file' | 'default' | 'newest' | 'override';
    /** The path of the project's `vsnap-browser.json`, or of the one that it would get. */
    readonly file: string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** The name of the file that names a project's browser. */
export const BROWSER_FILE_NAME = 'vsnap-browser.json';

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Returns the browser that a project draws with. It throws if the file names
 * a browser that v-snap doesn't support, or if the file is missing and
 * another browser than the default drew the references.
 */
export function findProjectBrowser(options: {
    /** The root of the project's visual tests. */
    readonly root: string;
    /** Returns the project's reference images, as absolute paths. It's called only if the project doesn't have the file. */
    readonly listReferences: () => readonly string[];
}): ProjectBrowser {
    const { root } = options;
    const newFile = join(root, BROWSER_FILE_NAME);
    const override = process.env.VSNAP_BROWSER;
    if (override !== undefined && override !== '') return { browser: requireSupported(override, 'VSNAP_BROWSER names'), source: 'override', file: newFile };
    const file = findBrowserFile(root);
    if (file !== undefined) return { browser: requireSupported(readBrowserFile(file), `${toDisplayPath(file)} names`), source: 'file', file };
    const references = options.listReferences();
    if (references.length === 0) return { browser: NEWEST_BROWSER, source: 'newest', file: newFile };
    checkDrawnByDefault(references, newFile);
    return { browser: requireSupported(DEFAULT_BROWSER_VERSION, 'drew the reference images'), source: 'default', file: newFile };
}

/**
 * Returns the path of the nearest `vsnap-browser.json`, from a folder
 * upwards, so that the packages of a monorepo can share one. The search
 * stops at the top of the git repository.
 */
export function findBrowserFile(root: string): string | undefined {
    for (let dir = resolve(root); ; dir = dirname(dir)) {
        const file = join(dir, BROWSER_FILE_NAME);
        if (existsSync(file)) return file;
        // In a worktree, .git is a file.
        if (existsSync(join(dir, '.git')) || dirname(dir) === dir) return undefined;
    }
}

/** Writes a `vsnap-browser.json`, which names a project's browser. */
export function writeBrowserFile(file: string, browser: SupportedBrowser): void {
    writeFileSync(file, formatBrowserFile(browser.version));
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Returns the version that a `vsnap-browser.json` names. */
function readBrowserFile(file: string): string {
    let version: unknown;
    try {
        version = (JSON.parse(readFileSync(file, 'utf8')) as { chromium?: unknown } | undefined)?.chromium;
    }
    catch {
        // It isn't JSON, so it doesn't name a version.
    }
    if (typeof version === 'string') return version;
    throw new Error(`v-snap couldn't read the browser's version from ${toDisplayPath(file)}. It should look like this: ${formatBrowserFile(NEWEST_BROWSER.version).trim()}`);
}

function formatBrowserFile(version: string): string {
    return `{ "chromium": ${JSON.stringify(version)} }\n`;
}

/** Returns the supported browser with a version. It throws if there isn't one, and says why the project needs it, such as `vsnap-browser.json names`. */
function requireSupported(version: string, why: string): SupportedBrowser {
    const browser = findSupportedBrowser(version);
    if (browser !== undefined) return browser;
    throw new Error(`This version of v-snap can't draw with Chrome ${version}, which ${why}. It can draw with ${SUPPORTED_BROWSERS.map((b) => `Chrome ${b.version}`).join(' and ')}. `
        + 'If another branch or machine uses a newer browser, install the version of v-snap that it uses.');
}

/**
 * Throws if any of the references was drawn by another browser than the
 * default. The project then had a `vsnap-browser.json`, which was probably
 * never committed. Without it, tests could fail for no clear reason.
 */
function checkDrawnByDefault(references: readonly string[], newFile: string): void {
    for (const reference of references) {
        const version = readPngBrowser(reference) ?? DEFAULT_BROWSER_VERSION;
        if (version === DEFAULT_BROWSER_VERSION) continue;
        throw new Error(`${BROWSER_FILE_NAME} is missing. It names the browser that the visual tests draw with, and Chrome ${version} drew some of the reference images, such as ${toDisplayPath(reference)}. `
            + `If another machine has the file, commit it there. Otherwise, write ${toDisplayPath(newFile)} with this in it, and commit it: ${formatBrowserFile(version).trim()}`);
    }
}
