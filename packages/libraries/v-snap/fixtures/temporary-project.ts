// A small project in a git repository of its own, for a test that runs Vitest
// on it and looks at what the run did to its files.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const VITEST = join(dirname(createRequire(import.meta.url).resolve('vitest/package.json')), 'vitest.mjs');

/** Where the projects go: a folder that git ignores, inside the package, so that they can import v-snap. */
const PARENT = join(import.meta.dirname, '..', '.vitest');

/** The environment for the project's commands. This run's own settings stay out of it, and so do those of a git hook that started this run. */
const ENV = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(VITEST|GIT_|GITHUB_)/.test(key) && !['CI', 'TEST', 'NODE_ENV'].includes(key)));

export interface TemporaryProject {
    readonly root: string;
    /** Writes a visual test file, `<stem>.test.ts`, that declares a test for each pose. */
    readonly writeTests: (stem: string, poses: Readonly<Record<string, string>>, header?: string, options?: string) => void;
    /** Creates the git repository, which tracks the references that are there. */
    readonly trackReferences: () => void;
    /** Runs the project's tests, as outside CI unless `env` says, and returns what the run printed. */
    readonly runTests: (args?: readonly string[], env?: Readonly<Record<string, string>>) => string;
    /** Returns the names of the references, without `.png`. */
    readonly listReferences: () => string[];
    readonly remove: () => void;
}

/** Creates a project whose visual tests are in `visual-tests/`, and whose config only calls `vsnap()`. */
export function createTemporaryProject(name: string): TemporaryProject {
    mkdirSync(PARENT, { recursive: true });
    const root = mkdtempSync(join(PARENT, `${name}-`));
    const tests = join(root, 'visual-tests');
    mkdirSync(tests);
    writeFileSync(join(root, 'vitest.config.mjs'), "import { vsnap } from 'v-snap/vitest';\nexport default { plugins: [vsnap()] };");
    return {
        root,
        writeTests(stem, poses, header = '', options = '{ timeout: 1000 }') {
            const declarations = Object.entries(poses).map(([test, pose]) => `canvasTest('${test}', ${options}, ${pose});`);
            writeFileSync(join(tests, `${stem}.test.ts`), ["import { canvasTest } from 'v-snap';", header, DRAW, ...declarations].join('\n'));
        },
        trackReferences() {
            execFileSync('git', ['init', '--quiet'], { cwd: root, env: ENV });
            execFileSync('git', ['add', 'visual-tests'], { cwd: root, env: ENV, stdio: 'ignore' });
        },
        runTests(args = [], env = {}) {
            const run = spawnSync(process.execPath, [VITEST, 'run', '--root', root, ...args], { cwd: root, encoding: 'utf8', env: { ...ENV, NO_COLOR: '1', FORCE_COLOR: '0', ...env } });
            return `${run.stdout}${run.stderr}`;
        },
        listReferences: () => readdirSync(tests).filter((file) => file.endsWith('.png')).map((file) => file.slice(0, -4)).sort(),
        remove: () => rmSync(root, { recursive: true, force: true }),
    };
}

/** Code for a test file: a function that draws a square on a canvas, black unless it's passed another colour. */
const DRAW = `const draw = (colour = 'black', size = 20) => {
    const canvas = new OffscreenCanvas(size, size);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = colour;
    ctx.fillRect(5, 5, 10, 10);
    return canvas;
};`;
