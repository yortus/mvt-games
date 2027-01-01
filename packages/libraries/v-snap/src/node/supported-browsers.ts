/**
 * The browsers that v-snap can draw with. Each is one exact build of
 * Playwright's headless shell. The build decides every pixel, whichever
 * version of Playwright drives it, so a project names its browser, and moves
 * to a newer one when it chooses to (see project-browser.ts).
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PACKAGE_DIR } from './paths.ts';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** One browser that v-snap can draw with. */
export interface SupportedBrowser {
    /** Chrome's version, such as `158.0.8127.18`. */
    readonly version: string;
    /** The version of Playwright that comes with this browser, and so can install it. */
    readonly playwright: string;
    /** Playwright's own number for the browser, which names the folder that it's installed in. */
    readonly revision: string;
    /**
     * The folder, in `src/browser/calibration-images/`, of the calibration
     * references that this browser must match. It's named for the first Chrome
     * that drew them. Browsers that draw them alike share a folder.
     */
    readonly calibration: string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** The browsers that v-snap can draw with, oldest first. The list is a data file, so that scripts and workflows can read it too. */
export const SUPPORTED_BROWSERS: readonly SupportedBrowser[] = JSON.parse(readFileSync(join(PACKAGE_DIR, 'supported-browsers.json'), 'utf8')) as SupportedBrowser[];

/** The newest browser that v-snap can draw with, which a new project gets. */
export const NEWEST_BROWSER: SupportedBrowser = SUPPORTED_BROWSERS[SUPPORTED_BROWSERS.length - 1];

/**
 * The version of the browser that drew a reference that doesn't record one.
 * Projects from before v-snap recorded browsers have such references. It
 * stays the same as browsers are added and dropped.
 */
export const DEFAULT_BROWSER_VERSION = '158.0.8127.18';

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/** Returns the supported browser with a version, or undefined if v-snap doesn't support it. */
export function findSupportedBrowser(version: string): SupportedBrowser | undefined {
    return SUPPORTED_BROWSERS.find((browser) => browser.version === version);
}
