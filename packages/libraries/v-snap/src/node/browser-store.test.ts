import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { findExecutable } from './browser-store.ts';
import { SUPPORTED_BROWSERS } from './supported-browsers.ts';

let playwrights = '';

describe('findExecutable', () => {
    beforeEach(() => {
        playwrights = mkdtempSync(join(tmpdir(), 'vsnap-browsers-'));
        vi.stubEnv('PLAYWRIGHT_BROWSERS_PATH', playwrights);
    });
    afterEach(() => {
        vi.unstubAllEnvs();
        rmSync(playwrights, { recursive: true, force: true });
    });

    // Another Playwright than the project's may have installed it, such as one from before an upgrade.
    it.for(['', 'v-snap'])("finds every browser in Playwright's folder, or in v-snap's inside it: '%s'", (store) => {
        for (const browser of SUPPORTED_BROWSERS) {
            const folder = join(playwrights, store, `chromium_headless_shell-${browser.revision}`);
            mkdirSync(folder, { recursive: true });
            writeFileSync(join(folder, 'chrome-headless-shell'), '');
            expect(findExecutable(browser), 'before its download is complete').toBeUndefined();
            writeFileSync(join(folder, 'INSTALLATION_COMPLETE'), '');
            expect(findExecutable(browser)).toBe(join(folder, 'chrome-headless-shell'));
        }
    });
});
