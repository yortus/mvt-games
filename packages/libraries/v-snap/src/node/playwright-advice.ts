import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { PACKAGE_DIR, toDisplayPath } from './paths.ts';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** The Playwright that v-snap supports, and the one that this run uses. */
export interface PlaywrightFacts {
    readonly vsnapVersion: string;
    /**
     * The one version of Playwright that v-snap supports, such as `1.64.1`,
     * from its peer dependencies. It is exact because even a patch release
     * can bring a new build of Chromium.
     */
    readonly supported: string;
    /** The version of the Playwright that this run uses, if it could be found. */
    readonly version?: string;
    /** The folder of the Playwright that this run uses, if it could be found. */
    readonly dir?: string;
}

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Returns the Playwright that v-snap supports, from its `package.json`, and
 * the one that this run uses, which is the one that Vitest's Playwright
 * provider imports.
 */
export function findPlaywright(): PlaywrightFacts {
    const manifest = JSON.parse(readFileSync(join(PACKAGE_DIR, 'package.json'), 'utf8')) as { version: string; peerDependencies?: Record<string, string> };
    const facts = { vsnapVersion: manifest.version, supported: manifest.peerDependencies?.playwright ?? 'unknown' };
    try {
        const fromProvider = createRequire(createRequire(join(PACKAGE_DIR, 'package.json')).resolve('@vitest/browser-playwright'));
        const file = fromProvider.resolve('playwright/package.json');
        const { version } = JSON.parse(readFileSync(file, 'utf8')) as { version: string };
        return { ...facts, version, dir: dirname(file) };
    }
    catch {
        return facts;
    }
}

/**
 * Returns what to do about a browser that isn't the reference environment's:
 * which Playwright v-snap supports, which one this run uses and where it is,
 * and how to fix it. Playwright's version decides the build of Chromium, so
 * another version is the usual cause.
 */
export function advisePlaywright(facts: PlaywrightFacts): string {
    const { vsnapVersion, supported, version, dir } = facts;
    const install = `Install the version that v-snap supports, as with npm install --save-dev --save-exact playwright@${supported}`;
    if (version === undefined || dir === undefined) {
        return `v-snap ${vsnapVersion} supports Playwright ${supported}, and couldn't find the Playwright that this run uses. ${install}.`;
    }
    const uses = `this run uses Playwright ${version}, from ${toDisplayPath(dir)}`;
    if (version !== supported) {
        return `v-snap ${vsnapVersion} supports Playwright ${supported}, but ${uses}. ${install}, and check that the project has only one copy of it (npm ls playwright).`;
    }
    return `v-snap ${vsnapVersion} supports Playwright ${supported}, and ${uses}, so the browser comes from somewhere else. `
        + 'Check that the project has only one copy of Playwright (npm ls playwright), and that PLAYWRIGHT_BROWSERS_PATH, if it is set, holds this Playwright\'s browsers.';
}
