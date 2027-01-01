import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { planUpgrade, selectCalls } from './plan-upgrade.ts';
import { encodePng } from './png.ts';
import { BROWSER_FILE_NAME } from './project-browser.ts';
import { DEFAULT_BROWSER_VERSION } from './supported-browsers.ts';

let repo = '';

/** Creates a project that has a visual test with a reference, and returns its call. */
function createProject(path: string): { root: string } {
    const dir = join(repo, path, 'visual-tests');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'hud.test.ts'), '');
    writeFileSync(join(dir, 'hud.score.png'), encodePng({ width: 1, height: 1, pixels: new Uint8Array(4) }));
    return { root: join(repo, path) };
}

function writeBrowserFile(path: string): string {
    const file = join(repo, path, BROWSER_FILE_NAME);
    writeFileSync(file, JSON.stringify({ chromium: DEFAULT_BROWSER_VERSION }));
    return file;
}

/** Returns the `vsnap-browser.json` that each project of a plan ends up with, by the project's root. */
function planFiles(calls: readonly { root: string }[], folder: string): Record<string, string> {
    return Object.fromEntries(planUpgrade(selectCalls(calls, folder), folder).map((job) => [job.call.root, job.browserFile]));
}

describe('the plan of an upgrade', () => {
    beforeEach(() => {
        repo = mkdtempSync(join(tmpdir(), 'vsnap-plan-'));
        mkdirSync(join(repo, '.git'));
    });
    afterEach(() => rmSync(repo, { recursive: true, force: true }));

    it('covers the projects in the folder, or else the one that holds it, but none in another repository', () => {
        const [a, b, other] = ['packages/a', 'packages/b', 'games/other'].map(createProject);
        mkdirSync(join(other.root, '.git'));
        const calls = [a, b, other];
        expect(selectCalls(calls, repo)).toEqual([a, b]);
        expect(selectCalls(calls, a.root)).toEqual([a]);
        expect(selectCalls(calls, join(b.root, 'visual-tests'))).toEqual([b]);
        expect(selectCalls(calls, other.root)).toEqual([other]);
        expect(selectCalls([a], b.root)).toEqual([]);
    });

    it('covers every project that shares a browser file', () => {
        const [a, b, c] = ['packages/a', 'packages/b', 'packages/c'].map(createProject);
        const shared = writeBrowserFile('.');
        writeBrowserFile('packages/c');
        expect(planFiles([a, b, c], a.root)).toEqual({ [a.root]: shared, [b.root]: shared });
    });

    it('puts a new browser file in the root of one project, or in the folder that holds several', () => {
        const [a, b, c] = ['packages/a', 'packages/b', 'packages/c'].map(createProject);
        const own = writeBrowserFile('packages/c');
        expect(planFiles([a, b, c], a.root)).toEqual({ [a.root]: join(a.root, BROWSER_FILE_NAME) });
        const packages = join(repo, 'packages');
        expect(planFiles([a, b, c], packages)).toEqual({
            [a.root]: join(packages, BROWSER_FILE_NAME),
            [b.root]: join(packages, BROWSER_FILE_NAME),
            [c.root]: own,
        });
    });
});
