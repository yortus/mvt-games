// Which references a run deletes when some of its test files don't finish, end
// to end. Each test makes a small project in a git repository of its own,
// since a run deletes only the references that git tracks. It runs Vitest on
// the project, then looks at which references are left.
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const VITEST = join(dirname(createRequire(import.meta.url).resolve('vitest/package.json')), 'vitest.mjs');

/** Where the projects go: a folder that git ignores, inside the package, so that they can import v-snap. */
const PARENT = join(import.meta.dirname, '..', '.vitest');

/** The environment for the project's commands. This run's own settings stay out of it, and so do those of a git hook that started this run. */
const ENV = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(VITEST|GIT_|GITHUB_)/.test(key) && !['CI', 'TEST', 'NODE_ENV'].includes(key)));

/** A reference of another fixture, which carries a hash, as every reference does. No test here draws it, so a test compared with it fails, which doesn't matter. */
const REFERENCE = join(import.meta.dirname, 'plugin-project', 'src', 'visual-tests', 'dot.a-dot.png');

let root = '';

/** Writes a visual test file, `<stem>.test.ts`, that declares a test for each pose. */
function writeTests(stem: string, poses: Readonly<Record<string, string>>, header = ''): void {
    const tests = Object.entries(poses).map(([name, pose]) => `canvasTest('${name}', { timeout: 1000 }, ${pose});`);
    writeFileSync(join(root, 'visual-tests', `${stem}.test.ts`), ["import { canvasTest } from 'v-snap';", header, DRAW, ...tests].join('\n'));
}

/** Writes references that git tracks, by their names without `.png`. */
function writeReferences(...names: readonly string[]): void {
    for (const name of names) copyFileSync(REFERENCE, join(root, 'visual-tests', `${name}.png`));
    execFileSync('git', ['init', '--quiet'], { cwd: root, env: ENV });
    execFileSync('git', ['add', 'visual-tests'], { cwd: root, env: ENV, stdio: 'ignore' });
}

/** Runs the project's tests, as outside CI, and returns what the run printed, and the names of the references that are left. */
function runTests(): { output: string; left: string[] } {
    const run = spawnSync(process.execPath, [VITEST, 'run', '--root', root], { encoding: 'utf8', env: { ...ENV, NO_COLOR: '1', FORCE_COLOR: '0' } });
    const left = readdirSync(join(root, 'visual-tests')).filter((name) => name.endsWith('.png')).map((name) => name.slice(0, -4));
    return { output: `${run.stdout}${run.stderr}`, left: left.sort() };
}

/** Code for a test file: a function that draws a square on a canvas. */
const DRAW = `const draw = () => {
    const canvas = new OffscreenCanvas(20, 20);
    canvas.getContext('2d').fillRect(5, 5, 10, 10);
    return canvas;
};`;

describe('the references of a run that goes wrong', { timeout: 60_000 }, () => {
    beforeEach(() => {
        mkdirSync(PARENT, { recursive: true });
        root = mkdtempSync(join(PARENT, 'kept-references-'));
        mkdirSync(join(root, 'visual-tests'));
        writeFileSync(join(root, 'vitest.config.mjs'), "import { vsnap } from 'v-snap/vitest';\nexport default { plugins: [vsnap()] };");
    });
    afterEach(() => rmSync(root, { recursive: true, force: true }));

    it('are all kept if the page never starts', () => {
        writeTests('hud', { score: 'draw' });
        writeTests('menu', { title: 'draw' });
        writeReferences('hud.score', 'menu.title');
        // The server refuses the script that starts the page, as Vite does if two runs clash over its cache.
        writeFileSync(join(root, 'vitest.config.mjs'), `
            import { vsnap } from 'v-snap/vitest';
            const refuse = (req, res, next) => {
                if (!/tester.*\\.js/.test(req.url)) return next();
                res.statusCode = 504;
                res.end();
            };
            export default {
                plugins: [{ name: 'refuse', configureServer: (server) => { server.middlewares.use(refuse); } }, vsnap()],
                test: { env: { VITEST_BROWSER_IFRAME_TIMEOUT: '500' } },
            };
        `);
        const { output, left } = runTests();
        expect(left).toEqual(['hud.score', 'menu.title']);
        expect(output).toContain('did not become ready');
        expect(output).toContain("2 visual test files didn't finish, so their references were kept");
    });

    it('are kept for the file whose test crashes the page, and for those after it', () => {
        // Vitest runs a longer file first, if it hasn't run them before.
        writeTests('hud', { score: 'draw', lives: "async () => { await cdp().send('Page.crash'); return draw(); }", level: 'draw' }, "import { cdp } from 'vitest/browser';");
        writeTests('menu', { title: 'draw' });
        writeReferences('hud.score', 'hud.lives', 'hud.level', 'menu.title');
        const { output, left } = runTests();
        expect(left).toEqual(['hud.level', 'hud.lives', 'hud.score', 'menu.title']);
        expect(output).toContain("2 visual test files didn't finish, so their references were kept");
    });

    it("are kept for a file that fails to load and a test that times out, but not for another file's renamed test", () => {
        writeTests('missing', { score: 'draw' }, "import './nowhere.ts';");
        writeTests('broken', { score: 'draw' }, 'const = 3;');
        writeTests('slow', { score: '() => new Promise(() => {})' });
        writeTests('hud', { points: 'draw' });
        writeReferences('missing.score', 'broken.score', 'slow.score', 'hud.score');
        const { output, left } = runTests();
        expect(left).toEqual(['broken.score', 'hud.points', 'missing.score', 'slow.score']);
        expect(output).toContain('missing.test.ts failed to load, so its references were kept');
        expect(output).toContain('broken.test.ts failed to load, so its references were kept');
        expect(output).toMatch(/Deleted references\n +visual-tests\/hud\.score\.png\n/);
    });

    it('are kept and listed if the run had an error outside its tests', () => {
        writeTests('hud', { points: "() => { void Promise.reject(new Error('loose')); return draw(); }" });
        writeReferences('hud.score');
        const { output, left } = runTests();
        expect(left).toEqual(['hud.points', 'hud.score']);
        expect(output).toMatch(/Unused references\n.*The run had unhandled errors.*\n +visual-tests\/hud\.score\.png\n/);
    });
});
