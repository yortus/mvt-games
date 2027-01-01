// The upgrade-browser command, end to end. Each test makes a small project in
// a git repository of its own, whose references the oldest browser drew. One
// of its images is a shape that the newest browser draws a little
// differently. Then it runs the command, and looks at which files changed.
// The tests run side by side, since each mostly waits for its Vitest.
import { execFile, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, describe, it } from 'vitest';

const VITEST = join(dirname(createRequire(import.meta.url).resolve('vitest/package.json')), 'vitest.mjs');
const PACKAGE = join(import.meta.dirname, '..');

/** Where the projects go: a folder that git ignores, inside the package, so that they can import v-snap. */
const PARENT = join(PACKAGE, '.vitest');

/** The environment for the runs. This run's own settings stay out of it, and so do those of a git hook that started this run. */
const ENV = {
    ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(VITEST|VSNAP_|GIT_|GITHUB_)/.test(key) && !['CI', 'TEST', 'NODE_ENV'].includes(key))),
    NO_COLOR: '1',
    FORCE_COLOR: '0',
};

const BROWSERS = (JSON.parse(readFileSync(join(PACKAGE, 'supported-browsers.json'), 'utf8')) as { version: string }[]).map((b) => b.version);
const OLDEST = BROWSERS[0];
const NEWEST = BROWSERS[BROWSERS.length - 1];

/** The file that names the project's browser, as v-snap writes it. */
const toBrowserFile = (version: string): string => `{ "chromium": "${version}" }\n`;

/** A visual test file of two images. The newest browser changes the edge, whose shape is the calibration set's, but not the square. */
const VIEWS = `import { canvasTest } from 'v-snap';
const draw = (colour, points) => {
    const canvas = new OffscreenCanvas(60, 60);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#140a38';
    ctx.fillRect(0, 0, 60, 60);
    ctx.fillStyle = colour;
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.fill();
    return canvas;
};
canvasTest('edge', () => draw('#5bd1ff', [[65.54, 38.8], [58.51, 48.11], [50.35, 19.81], [68.48, 19.61]]));
canvasTest('square', () => draw('#ffe45c', [[10, 10], [30, 10], [30, 30], [10, 30]]));
`;

/** The files that can change, by their paths in the project. */
const TESTS = 'visual-tests/views.test.ts';
const EDGE = 'visual-tests/views.edge.png';
const SQUARE = 'visual-tests/views.square.png';
const BROWSER_FILE = 'vsnap-browser.json';

/** The references that the oldest browser drew, by their paths. */
const references = new Map<string, Buffer>();

/** The projects that the tests made. */
const roots: string[] = [];

/** Runs a script with Node in a folder, and returns its exit code and what it printed. */
function runNode(args: readonly string[], cwd: string): Promise<{ status: number | string | undefined; output: string }> {
    return new Promise((resolve) => {
        execFile(process.execPath, args, { cwd, encoding: 'utf8', env: ENV }, (error, stdout, stderr) => {
            resolve({ status: error === null ? 0 : error.code ?? undefined, output: `${stdout}${stderr}` });
        });
    });
}

const upgrade = (root: string) => runNode([join(PACKAGE, 'src', 'node', 'cli.ts'), 'upgrade-browser'], root);

function commit(root: string): void {
    const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'core.autocrlf=false', '-c', 'commit.gpgsign=false', ...args], { cwd: root, env: ENV, stdio: 'ignore' });
    git('add', '.');
    git('commit', '--quiet', '-m', 'A commit');
}

/** Creates a project in a git repository of its own, with some files, and returns its root. */
function createProject(files: Readonly<Record<string, string | Buffer>>): string {
    const root = mkdtempSync(join(PARENT, 'upgrade-'));
    roots.push(root);
    execFileSync('git', ['init', '--quiet'], { cwd: root, env: ENV });
    mkdirSync(join(root, 'visual-tests'));
    writeFileSync(join(root, '.gitignore'), 'node_modules\n.vitest\n');
    writeFileSync(join(root, 'vitest.config.mjs'), "import { vsnap } from 'v-snap/vitest';\nexport default { plugins: [vsnap()] };");
    for (const [path, content] of Object.entries(files)) writeFileSync(join(root, path), content);
    return root;
}

/** Returns the paths of the project's files that differ from its last commit. */
function listChanges(root: string): string[] {
    const status = execFileSync('git', ['status', '--porcelain', '--untracked-files=all'], { cwd: root, env: ENV, encoding: 'utf8' });
    return status.split('\n').filter((line) => line !== '').map((line) => line.slice(3)).sort();
}

const oldReferences = (): Record<string, Buffer> => Object.fromEntries(references);

beforeAll(async () => {
    mkdirSync(PARENT, { recursive: true });
    const root = createProject({ [TESTS]: VIEWS, [BROWSER_FILE]: toBrowserFile(OLDEST) });
    const { status, output } = await runNode([VITEST, 'run', '--root', root], PACKAGE);
    if (status !== 0) throw new Error(`The references couldn't be drawn:\n${output}`);
    for (const path of [EDGE, SQUARE]) references.set(path, readFileSync(join(root, path)));
}, 180_000);

afterAll(() => {
    for (const root of roots) rmSync(root, { recursive: true, force: true });
});

describe.concurrent('the upgrade-browser command', { timeout: 180_000 }, () => {
    it('updates only the image that the browser changes, and the project passes in the new browser', async ({ expect }) => {
        const root = createProject({ [TESTS]: VIEWS, ...oldReferences() });
        commit(root);
        const { status, output } = await upgrade(root);
        expect(status, output).toBe(0);
        expect(listChanges(root), output).toEqual([EDGE, BROWSER_FILE]);
        expect(readFileSync(join(root, BROWSER_FILE), 'utf8')).toBe(toBrowserFile(NEWEST));
        expect(output).toContain(`Chrome ${OLDEST} -> ${NEWEST}`);
        expect(output).toContain('1 identical');
        expect(output).toContain('1 changed');
        expect(readdirSync(join(root, '.vsnap', 'upgrade'))).toEqual(['sheet.png']);
        const run = await runNode([VITEST, 'run', '--root', root], PACKAGE);
        expect(run.status, run.output).toBe(0);
        expect(run.output).toContain('2 identical');
        commit(root);
        const again = await upgrade(root);
        expect(again.status, again.output).toBe(0);
        expect(again.output).toContain('up to date');
        expect(listChanges(root)).toEqual([]);
        // The upgrade checked the square, though its reference still records the oldest browser. So a change to it must be the code's.
        writeFileSync(join(root, TESTS), VIEWS.replace('#ffe45c', '#ff5b5b'));
        const edited = await runNode([VITEST, 'run', '--root', root], PACKAGE);
        expect(edited.status, edited.output).toBe(1);
        expect(edited.output).toContain("'square' differs from its reference");
        expect(edited.output).not.toContain(OLDEST);
    });

    it('stops at a change that the code made, and leaves the project as it was', async ({ expect }) => {
        const root = createProject({ [TESTS]: VIEWS.replace('#ffe45c', '#ff5b5b'), ...oldReferences() });
        commit(root);
        const { status, output } = await upgrade(root);
        expect(status, output).toBe(1);
        expect(output).toContain(`${TESTS} > square`);
        expect(output).not.toContain(`${TESTS} > edge`);
        expect(listChanges(root)).toEqual([]);
    });

    it('stops at a test that fails only in the new browser, and leaves the project as it was', async ({ expect }) => {
        const check = `if (navigator.userAgent.includes('${NEWEST}')) throw new Error('This view needs an old browser.');`;
        const root = createProject({ [TESTS]: VIEWS.replace("canvasTest('square', () => ", `canvasTest('square', () => { ${check} return `).replace(/\)\);\n$/, '); });\n'), ...oldReferences() });
        commit(root);
        const { status, output } = await upgrade(root);
        expect(status, output).toBe(1);
        expect(output).toContain('This view needs an old browser.');
        expect(output).toContain('fail in the new one');
        expect(listChanges(root)).toEqual([]);
    });

    it("doesn't start if a reference isn't committed", async ({ expect }) => {
        const root = createProject({ [TESTS]: VIEWS, [EDGE]: references.get(EDGE)! });
        commit(root);
        writeFileSync(join(root, SQUARE), references.get(SQUARE)!);
        const { status, output } = await upgrade(root);
        expect(status, output).toBe(1);
        expect(output).toContain('commit them first');
        expect(output).toContain(SQUARE);
        expect(existsSync(join(root, BROWSER_FILE))).toBe(false);
    });

    it('updates a reference from an old branch if the browser changed its image, but not if the code did', async ({ expect }) => {
        const root = createProject({ [TESTS]: VIEWS.replace('#ffe45c', '#ff5b5b'), ...oldReferences(), [BROWSER_FILE]: toBrowserFile(NEWEST) });
        commit(root);
        const { status, output } = await upgrade(root);
        expect(status, output).toBe(1);
        expect(listChanges(root), output).toEqual([EDGE]);
        expect(output).toContain('updated 1 reference');
        expect(output).toContain(`${TESTS} > square`);
        expect(output).not.toContain('npx v-snap upgrade-browser');
    });
});
