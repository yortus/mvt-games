import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { PACKAGE_DIR } from './paths.ts';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** The Playwright that a run uses. */
export interface InstalledPlaywright {
    readonly version: string;
    /** The folder of its `playwright` package. */
    readonly dir: string;
    /** The folder of its `playwright-core` package, which lists its browsers. */
    readonly coreDir: string;
}

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Returns the Playwright that this run uses, which is the one that Vitest's
 * Playwright provider imports. A project can have other copies of it.
 */
export function findPlaywright(): InstalledPlaywright {
    const fromProvider = createRequire(createRequire(join(PACKAGE_DIR, 'package.json')).resolve('@vitest/browser-playwright'));
    const manifest = fromProvider.resolve('playwright/package.json');
    const { version } = JSON.parse(readFileSync(manifest, 'utf8')) as { version: string };
    return { version, dir: dirname(manifest), coreDir: dirname(createRequire(manifest).resolve('playwright-core/package.json')) };
}
