// Which browser a project draws with, end to end. Each test runs Vitest, on
// a small project or on v-snap's own visual tests. A run checks that the
// browser it started is the one that it chose, and draws the calibration
// set, before its first test. So a run that passes drew with the browser that
// its summary names. The first run on a machine downloads the browsers. The
// tests run side by side, since each mostly waits for its Vitest.
import { execFile } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { afterAll, describe, it } from 'vitest';

const VITEST = join(dirname(createRequire(import.meta.url).resolve('vitest/package.json')), 'vitest.mjs');
const PACKAGE = join(import.meta.dirname, '..');

/** Where the projects go: a folder that git ignores, inside the package, so that they can import v-snap. */
const PARENT = join(PACKAGE, '.vitest');

/** The environment for the runs, without this run's own settings. */
const ENV = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(VITEST|VSNAP_|GITHUB_)/.test(key) && !['CI', 'TEST', 'NODE_ENV'].includes(key)));

/** The browsers that v-snap supports, oldest first. The oldest is also the one that a project without a file uses. */
const BROWSERS = (JSON.parse(readFileSync(join(PACKAGE, 'supported-browsers.json'), 'utf8')) as { version: string }[]).map((b) => b.version);
const OLDEST = BROWSERS[0];
const NEWEST = BROWSERS[BROWSERS.length - 1];

/** The browser that v-snap's own visual tests draw with, in the run that this one is part of. */
const OWN = (JSON.parse(readFileSync(join(PACKAGE, 'vsnap-browser.json'), 'utf8')) as { chromium: string }).chromium;

/** A visual test of a blue dot, and its reference, which is from before references recorded their browser. */
const DOT = join(import.meta.dirname, 'plugin-project', 'src', 'visual-tests');

/** Runs Vitest, and returns its exit code and what it printed. */
function runVitest(args: readonly string[], env: Readonly<Record<string, string>> = {}): Promise<{ status: number | string | undefined; output: string }> {
    return new Promise((resolve) => {
        const options = { cwd: PACKAGE, encoding: 'utf8', env: { ...ENV, ...env, NO_COLOR: '1', FORCE_COLOR: '0' } } as const;
        execFile(process.execPath, [VITEST, 'run', ...args], options, (error, stdout, stderr) => {
            resolve({ status: error === null ? 0 : error.code ?? undefined, output: `${stdout}${stderr}` });
        });
    });
}

/** The projects that the tests made. */
const roots: string[] = [];
afterAll(() => {
    for (const root of roots) rmSync(root, { recursive: true, force: true });
});

/** Creates a project with one visual test, and returns its root. */
function createProject(): string {
    mkdirSync(PARENT, { recursive: true });
    const root = mkdtempSync(join(PARENT, 'browsers-'));
    roots.push(root);
    // Marks the top of a repository, where the search for the project's file stops.
    mkdirSync(join(root, '.git'));
    mkdirSync(join(root, 'visual-tests'));
    copyFileSync(join(DOT, 'dot.test.ts'), join(root, 'visual-tests', 'dot.test.ts'));
    writeFileSync(join(root, 'vitest.config.mjs'), "import { vsnap } from 'v-snap/vitest';\nexport default { plugins: [vsnap()] };");
    return root;
}

describe.concurrent('a small project', { timeout: 180_000 }, () => {
    it('draws with the oldest browser if it has references but no file, and hears of the newest one', async ({ expect }) => {
        const root = createProject();
        copyFileSync(join(DOT, 'dot.a-dot.png'), join(root, 'visual-tests', 'dot.a-dot.png'));
        const { status, output } = await runVitest(['--root', root]);
        expect(status, output).toBe(0);
        expect(output).toContain(`Chrome ${OLDEST}, since there is no vsnap-browser.json`);
        expect(output).toContain(`a newer browser, Chrome ${NEWEST}`);
        expect(existsSync(join(root, 'vsnap-browser.json'))).toBe(false);
    });

    it('draws with the newest browser if it is new, keeps to it, and stops if its file goes missing', async ({ expect }) => {
        const root = createProject();
        const file = join(root, 'vsnap-browser.json');
        const first = await runVitest(['--root', root]);
        expect(first.status, first.output).toBe(0);
        expect(first.output).toContain('Wrote vsnap-browser.json');
        const second = await runVitest(['--root', root], { CI: '1' });
        expect(second.status, second.output).toBe(0);
        expect(second.output).toContain(`Chrome ${NEWEST}, from vsnap-browser.json`);
        rmSync(file);
        const third = await runVitest(['--root', root]);
        expect(third.status, third.output).toBe(1);
        expect(third.output).toContain('vsnap-browser.json is missing');
        expect(third.output).toContain(`Chrome ${NEWEST} drew some of the reference images`);
        expect(existsSync(file)).toBe(false);
    });

    it('names both browsers if a test fails in another browser than drew its reference', async ({ expect }) => {
        const root = createProject();
        copyFileSync(join(DOT, 'dot.a-dot.png'), join(root, 'visual-tests', 'dot.a-dot.png'));
        const test = join(root, 'visual-tests', 'dot.test.ts');
        writeFileSync(test, readFileSync(test, 'utf8').replace('#5bd1ff', '#ff5b5b'));
        writeFileSync(join(root, 'vsnap-browser.json'), JSON.stringify({ chromium: NEWEST }));
        const { status, output } = await runVitest(['--root', root]);
        expect(status, output).toBe(1);
        expect(output).toContain(`Chrome ${OLDEST} drew the reference, and Chrome ${NEWEST} drew this image`);
    });
});

describe.concurrent("v-snap's own visual tests", { timeout: 180_000 }, () => {
    it.for(BROWSERS.filter((version) => version !== OWN))('pass in Chrome %s too, with the same references', async (version, { expect }) => {
        const major = version.split('.')[0];
        const { status, output } = await runVitest(['-p', `visual-${major}`, '-p', `visual-fixture-${major}`], { CI: '1', VSNAP_BROWSER: version });
        expect(status, output).toBe(0);
        expect(output).toContain(`Chrome ${version}, from VSNAP_BROWSER`);
    });
});
