import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findBrowserLauncher, writeBrowserLauncher } from './browser-launcher.ts';

describe('findBrowserLauncher', () => {
    it('names a launcher on macOS alone, so the browser starts as before on Windows and Linux', () => {
        expect(findBrowserLauncher('darwin')).toMatch(/launch-headless-shell\.sh$/);
        expect(findBrowserLauncher('win32')).toBeUndefined();
        expect(findBrowserLauncher('linux')).toBeUndefined();
    });
});

// Windows can't run a shell script as a program, and never gets a launcher.
describe.skipIf(process.platform === 'win32')('writeBrowserLauncher', () => {
    it("writes a script that starts the browser with its own arguments, then the scroll bar style's", () => {
        // A space and a quote in the path are the characters that a shell script could get wrong.
        const dir = mkdtempSync(join(tmpdir(), "vsnap launcher's test-"));
        try {
            // A stand-in for the browser, which prints each of its arguments on a line of its own.
            const browser = join(dir, 'browser');
            writeFileSync(browser, '#!/bin/sh\nprintf \'%s\n\' "$@"\n');
            chmodSync(browser, 0o755);
            const file = join(dir, 'cache', 'launcher.sh');
            writeBrowserLauncher({ file, browser });
            const run = spawnSync(file, ['--headless', '--user-data-dir=/tmp/two words'], { encoding: 'utf8' });
            expect(run.stdout.split('\n')).toEqual(['--headless', '--user-data-dir=/tmp/two words', '-AppleShowScrollBars', 'Always', '']);

            // The same script again leaves the file alone, and a new script replaces it.
            const written = statSync(file).mtimeMs;
            writeBrowserLauncher({ file, browser });
            expect(statSync(file).mtimeMs).toBe(written);
            writeBrowserLauncher({ file, browser, showScrollBars: 'WhenScrolling' });
            expect(spawnSync(file, [], { encoding: 'utf8' }).stdout.split('\n')).toEqual(['-AppleShowScrollBars', 'WhenScrolling', '']);
        }
        finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });
});
