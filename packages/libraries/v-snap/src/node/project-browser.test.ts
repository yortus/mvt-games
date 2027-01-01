import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { encodePng } from './png.ts';
import { BROWSER_FILE_NAME, findProjectBrowser, writeBrowserFile } from './project-browser.ts';
import { DEFAULT_BROWSER_VERSION, NEWEST_BROWSER, SUPPORTED_BROWSERS } from './supported-browsers.ts';

const OLDEST = SUPPORTED_BROWSERS[0];
/** A folder outside a repository, which holds the repository. */
let outside = '';
let repo = '';
/** The root of a project's visual tests, in a package of the repository. */
let root = '';

beforeEach(() => {
    vi.stubEnv('VSNAP_BROWSER', undefined);
    outside = mkdtempSync(join(tmpdir(), 'vsnap-browser-'));
    repo = join(outside, 'repo');
    root = join(repo, 'packages', 'game');
    mkdirSync(root, { recursive: true });
    mkdirSync(join(repo, '.git'));
});
afterEach(() => {
    vi.unstubAllEnvs();
    rmSync(outside, { recursive: true, force: true });
});

function nameBrowser(folder: string, version: string): void {
    writeFileSync(join(folder, BROWSER_FILE_NAME), JSON.stringify({ chromium: version }));
}

/** Writes a reference that a browser drew, or one from before references recorded their browser. */
function writeReference(name: string, browser?: string): string {
    const file = join(root, `${name}.png`);
    const image = { width: 1, height: 1, pixels: Uint8Array.of(1, 2, 3, 255) };
    writeFileSync(file, encodePng(image, browser === undefined ? {} : { drawnBy: { shaderCompiler: 'subzero', browser } }));
    return file;
}

function find(...references: readonly string[]) {
    return findProjectBrowser({ root, listReferences: () => references });
}

describe('findProjectBrowser', () => {
    it('uses the nearest file, from the root up to the top of the repository, and never one outside it', () => {
        nameBrowser(outside, OLDEST.version);
        expect(find()).toEqual({ browser: NEWEST_BROWSER, source: 'newest', file: join(root, BROWSER_FILE_NAME) });
        nameBrowser(repo, OLDEST.version);
        expect(find()).toEqual({ browser: OLDEST, source: 'file', file: join(repo, BROWSER_FILE_NAME) });
        nameBrowser(root, NEWEST_BROWSER.version);
        expect(find()).toEqual({ browser: NEWEST_BROWSER, source: 'file', file: join(root, BROWSER_FILE_NAME) });
    });

    it('uses the default browser for a project that has references but no file', () => {
        const chosen = find(writeReference('old'), writeReference('new', DEFAULT_BROWSER_VERSION));
        expect({ version: chosen.browser.version, source: chosen.source }).toEqual({ version: DEFAULT_BROWSER_VERSION, source: 'default' });
    });

    it('stops if the file is missing and another browser drew a reference, and says what the file should hold', () => {
        const references = [writeReference('old'), writeReference('new', NEWEST_BROWSER.version)];
        expect(() => find(...references)).toThrow(`{ "chromium": "${NEWEST_BROWSER.version}" }`);
    });

    it('reads back the file that it writes', () => {
        writeBrowserFile(find().file, find().browser);
        expect(find()).toMatchObject({ browser: NEWEST_BROWSER, source: 'file' });
    });

    it('stops at a browser that this version of v-snap lacks, and at a file that it can\'t read', () => {
        nameBrowser(root, '999.0.1.2');
        expect(() => find()).toThrow("can't draw with Chrome 999.0.1.2");
        for (const text of ['158', 'null', '{ "chromium": 158 }', '{']) {
            writeFileSync(join(root, BROWSER_FILE_NAME), text);
            expect(() => find(), text).toThrow('It should look like this: { "chromium": ');
        }
    });
});
