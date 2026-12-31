/**
 * Rewrites the calibration references, after a change to the calibration
 * set, or for a new browser that draws it differently. Browsers that draw
 * the set alike share a folder of references, and the oldest of them draws
 * it. This package's own tests then check the rest against it
 * (`fixtures/browsers.test.ts`). Review the changes before committing them.
 *
 *   npm run test:visual:calibration -w v-snap
 */

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

/** This package's folder. */
const PACKAGE_DIR = join(import.meta.dirname, '..');

const require = createRequire(import.meta.url);
const vitest = join(dirname(require.resolve('vitest/package.json')), 'vitest.mjs');
const browsers = JSON.parse(readFileSync(join(PACKAGE_DIR, 'supported-browsers.json'), 'utf8')) as { version: string; calibration: string }[];
const written = new Set<string>();
for (const browser of browsers) {
    if (written.has(browser.calibration)) continue;
    written.add(browser.calibration);
    const run = spawnSync(process.execPath, [vitest, 'run', '-p', `visual-${browser.version.split('.')[0]}`], {
        cwd: PACKAGE_DIR,
        stdio: 'inherit',
        env: { ...process.env, VSNAP_MODE: 'calibration', VSNAP_BROWSER: browser.version },
    });
    if (run.status !== 0) process.exit(run.status ?? 1);
}
