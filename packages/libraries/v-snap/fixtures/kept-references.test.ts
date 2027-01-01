// Which references a run deletes when some of its test files don't finish, end
// to end. Each test makes a small project in a git repository of its own,
// since a run deletes only the references that git tracks. It runs Vitest on
// the project, then looks at which references are left.
import { copyFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTemporaryProject, type TemporaryProject } from './temporary-project.ts';

/** A reference of another fixture, which carries a hash, as every reference does. No test here draws it, so a test compared with it fails, which doesn't matter. */
const REFERENCE = join(import.meta.dirname, 'plugin-project', 'src', 'visual-tests', 'dot.a-dot.png');

let project: TemporaryProject;

/** Writes references that git tracks, by their names without `.png`. */
function writeReferences(...names: readonly string[]): void {
    for (const name of names) copyFileSync(REFERENCE, join(project.root, 'visual-tests', `${name}.png`));
    project.trackReferences();
}

/** Runs the project's tests, and returns what the run printed, and the names of the references that are left. */
function runTests(): { output: string; left: string[] } {
    const output = project.runTests();
    return { output, left: project.listReferences() };
}

describe('the references of a run that goes wrong', { timeout: 60_000 }, () => {
    beforeEach(() => {
        project = createTemporaryProject('kept-references');
    });
    afterEach(() => project.remove());

    it('are all kept if the page never starts', () => {
        project.writeTests('hud', { score: 'draw' });
        project.writeTests('menu', { title: 'draw' });
        writeReferences('hud.score', 'menu.title');
        // The server refuses the script that starts the page, as Vite does if two runs clash over its cache.
        writeFileSync(join(project.root, 'vitest.config.mjs'), `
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
        project.writeTests('hud', { score: 'draw', lives: "async () => { await cdp().send('Page.crash'); return draw(); }", level: 'draw' }, "import { cdp } from 'vitest/browser';");
        project.writeTests('menu', { title: 'draw' });
        writeReferences('hud.score', 'hud.lives', 'hud.level', 'menu.title');
        const { output, left } = runTests();
        expect(left).toEqual(['hud.level', 'hud.lives', 'hud.score', 'menu.title']);
        expect(output).toContain("2 visual test files didn't finish, so their references were kept");
    });

    it("are kept for a file that fails to load and a test that times out, but not for another file's renamed test", () => {
        project.writeTests('missing', { score: 'draw' }, "import './nowhere.ts';");
        project.writeTests('broken', { score: 'draw' }, 'const = 3;');
        project.writeTests('slow', { score: '() => new Promise(() => {})' });
        project.writeTests('hud', { points: 'draw' });
        writeReferences('missing.score', 'broken.score', 'slow.score', 'hud.score');
        const { output, left } = runTests();
        expect(left).toEqual(['broken.score', 'hud.points', 'missing.score', 'slow.score']);
        expect(output).toContain('missing.test.ts failed to load, so its references were kept');
        expect(output).toContain('broken.test.ts failed to load, so its references were kept');
        expect(output).toMatch(/Deleted references\n +visual-tests\/hud\.score\.png\n/);
    });

    it('are kept and listed if the run had an error outside its tests', () => {
        project.writeTests('hud', { points: "() => { void Promise.reject(new Error('loose')); return draw(); }" });
        writeReferences('hud.score');
        const { output, left } = runTests();
        expect(left).toEqual(['hud.points', 'hud.score']);
        expect(output).toMatch(/Unused references\n.*The run had unhandled errors.*\n +visual-tests\/hud\.score\.png\n/);
    });
});
